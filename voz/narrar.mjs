import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const URL_TTS = 'https://api.fish.audio/v1/tts/stream/with-timestamp';
const MODELO = 's3-pro';
const MODELOS = ['s3-pro', 's3-pro-free', 's2.1-pro', 's2.1-pro-free', 's2-pro', 'drama-3'];
const VOZES = JSON.parse(readFileSync(new URL('./vozes.json', import.meta.url), 'utf8'));
const VOZES_PADRAO = 'narrador,segunda';
const PRECO_POR_MILHAO = 15;
const MILHAO = 1_000_000;
const VELOCIDADE_MIN = 0.5;
const VELOCIDADE_MAX = 2;

export function lerChave(conteudo) {
  const linha = conteudo.match(/^[ \t]*FISH_API_KEY[ \t]*=[ \t]*(.*)$/m);
  return linha?.[1].replace(/\s*#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
}

export function chaveLocal() {
  try {
    return lerChave(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
}

export function resolverVozes(vozes) {
  return vozes.split(',').map(v => VOZES[v.trim().toLowerCase()]?.id ?? v.trim()).join(',');
}

export function vozesPadrao(texto) {
  const falantes = [...texto.matchAll(/<\|speaker:(\d+)\|>/g)].map(m => Number(m[1]));
  const total = Math.max(0, ...falantes) + 1;
  const padrao = VOZES_PADRAO.split(',');
  if (total > padrao.length) throw new Error('O roteiro tem ' + total + ' falantes. Escolha as vozes em --vozes, por exemplo: ' + Object.keys(VOZES).join(',') + '.');
  return padrao.slice(0, total).join(',');
}

export function montarCorpo(text, vozes, velocidade) {
  const ids = vozes?.split(',').map(id => id.trim());
  if (!ids?.length || ids.some(id => !id)) throw new Error('Informe cada voz em --vozes id0,id1.');
  for (const [, n] of text.matchAll(/<\|speaker:(\d+)\|>/g)) {
    if (!ids[Number(n)]) throw new Error('Falta a voz do falante ' + n + '.');
  }
  if (velocidade !== undefined && (!Number.isFinite(velocidade) || velocidade < VELOCIDADE_MIN || velocidade > VELOCIDADE_MAX))
    throw new Error('A velocidade deve ficar entre 0,5 e 2.');
  return { text, format: 'mp3', reference_id: ids.length === 1 ? ids[0] : ids,
    ...(velocidade === undefined ? {} : { prosody: { speed: velocidade } }) };
}

export function unificarPalavras(segmentos) {
  return segmentos.map(s => {
    const palavra = s.w ?? s.p;
    if (typeof palavra !== 'string' || !palavra.trim()) throw new Error('Palavra vazia ou inválida.');
    if (![s.i, s.f].every(Number.isFinite) || s.i < 0 || s.f < s.i) throw new Error('Tempo inválido na palavra ' + palavra);
    return { ...s, w: palavra, p: palavra };
  });
}

export function marcarFalas(texto, palavras) {
  const partes = texto.split(/(<\|speaker:\d+\|>)/);
  let speaker = 0;
  const escritas = [];
  for (const parte of partes) {
    const marca = parte.match(/^<\|speaker:(\d+)\|>$/);
    if (marca) { speaker = Number(marca[1]); continue; }
    const limpa = parte.replace(/\[[^\]]*\]|<\/?[a-z][^>]*>/gi, ' ');
    for (const w of limpa.split(/\s+/).filter(normalizar)) escritas.push({ w, speaker });
  }
  if (escritas.length !== palavras.length || escritas.some((s, i) => normalizar(s.w) !== normalizar(palavras[i].w))) {
    if (new Set(escritas.map(s => s.speaker)).size > 1)
      throw new Error('Não foi possível separar as vozes: revise o alinhamento antes de montar as cenas.');
    return palavras.map(s => ({ ...s, speaker }));
  }
  return palavras.map((s, i) => ({ ...s, speaker: escritas[i].speaker }));
}

export function falasDasPalavras(palavras) {
  const falas = {};
  let anterior;
  for (const p of palavras) {
    const chave = String(p.speaker);
    if (anterior !== p.speaker) (falas[chave] ||= []).push([p.i, p.f]);
    else falas[chave].at(-1)[1] = p.f;
    anterior = p.speaker;
  }
  return falas;
}

export function lerEventos(sse) {
  if (/^event:\s*error\s*$/m.test(sse)) throw new Error('A Fish interrompeu o fluxo com um erro.');
  const dados = sse.split(/\r?\n/).filter(l => l.startsWith('data:'))
    .map(l => l.slice(5).trim()).filter(l => l && l !== '[DONE]');
  const eventos = dados.map(l => JSON.parse(l));
  const audio = Buffer.concat(eventos.map(e => {
    if (typeof e.audio_base64 !== 'string') throw new Error('Evento da Fish sem áudio codificado.');
    return Buffer.from(e.audio_base64, 'base64');
  }));
  if (!audio.length) throw new Error('A Fish não enviou áudio.');
  // A Fish pode revisar o alinhamento do mesmo trecho em eventos seguintes.
  const ultimos = new Map(eventos.filter(e => e.alignment).map(e => [e.chunk_seq, e]));
  const segmentos = [...ultimos.values()].sort((a, b) => a.chunk_seq - b.chunk_seq)
    .flatMap(({ chunk_audio_offset_sec: offset, alignment }) => alignment.segments.map(s => {
      if (![offset, s.start, s.end].every(Number.isFinite) || s.end < s.start || s.start < 0 || offset < 0)
        throw new Error('Tempo inválido no alinhamento.');
      return { w: s.text, i: offset + s.start, f: offset + s.end };
    })).filter(s => normalizar(s.w));
  if (!segmentos.length) throw new Error('A Fish não enviou alinhamento por palavra.');
  return { audio, segmentos };
}

const normalizar = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function alinhar(texto, segmentos) {
  const palavras = texto.replace(/<\|speaker:\d+\|>|\[[^\]]*\]/g, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '').split(/\s+/).filter(normalizar);
  if (palavras.length !== segmentos.length ||
      palavras.some((w, k) => normalizar(w) !== normalizar(segmentos[k].w))) {
    console.warn('Aviso: o alinhamento diverge do roteiro. Confira as palavras retornadas pela Fish.');
    return segmentos;
  }
  return segmentos.map((s, k) => ({ ...s, w: palavras[k] }));
}

async function narrar() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    vozes: { type: 'string' }, voz: { type: 'string' }, velocidade: { type: 'string' },
    modelo: { type: 'string', default: MODELO },
    saida: { type: 'string', default: 'voiceover.mp3' }, seco: { type: 'boolean' },
  } });
  if (positionals.length !== 1) throw new Error('Uso: node voz/narrar.mjs roteiro.txt [--vozes narrador,segunda] [--velocidade 1.1] [--seco]');
  if (values.vozes && values.voz) throw new Error('Use apenas --vozes ou --voz.');
  const texto = readFileSync(positionals[0], 'utf8').trim();
  if (!texto) throw new Error('O roteiro está vazio.');
  const saida = resolve(values.saida);
  if (!/\.mp3$/i.test(saida)) throw new Error('A saída deve terminar em .mp3.');
  const escolhidas = values.vozes ?? values.voz ?? vozesPadrao(texto);
  const corpo = montarCorpo(texto, resolverVozes(escolhidas), values.velocidade === undefined ? undefined : Number(values.velocidade));
  const headers = { 'Content-Type': 'application/json', model: values.modelo };
  if (!MODELOS.includes(values.modelo))
    console.warn('Aviso: não conheço o modelo "' + values.modelo + '". A Fish não reclama de nome errado, então confira antes de gerar.');
  console.log('Vozes: ' + escolhidas + '. Modelo: ' + values.modelo + '.');
  const bytes = Buffer.byteLength(texto);
  const custo = (bytes * PRECO_POR_MILHAO / MILHAO).toFixed(6).replace('.', ',');
  console.log(bytes + ' bytes UTF-8. Custo estimado: US$ ' + custo + ' (preço de tabela do s3-pro segundo a Fish).');
  if (values.seco) {
    console.log('POST ' + URL_TTS);
    console.log(JSON.stringify({ headers, body: corpo }, null, 2));
    return;
  }
  const chave = process.env.FISH_API_KEY || chaveLocal();
  if (!chave) throw new Error('Defina FISH_API_KEY no ambiente ou no .env da skill.');
  const resposta = await fetch(URL_TTS, {
    method: 'POST', headers: { ...headers, Authorization: 'Bearer ' + chave }, body: JSON.stringify(corpo),
  });
  if (!resposta.ok) throw new Error('A Fish Audio respondeu com HTTP ' + resposta.status + '.');
  const { audio, segmentos } = lerEventos(await resposta.text());
  const palavras = marcarFalas(texto, unificarPalavras(alinhar(texto, segmentos)));
  const json = JSON.stringify(palavras, null, 2);
  mkdirSync(dirname(saida), { recursive: true });
  writeFileSync(saida, audio);
  writeFileSync(join(dirname(saida), 'palavras.js'), 'window.PALAVRAS=' + json + ';\nwindow.FALAS=' + JSON.stringify(falasDasPalavras(palavras)) + ';\n');
  writeFileSync(join(dirname(saida), 'palavras.json'), json + '\n');
  console.log('Narração salva em ' + saida + ' com ' + segmentos.length + ' palavras.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  narrar().catch(erro => {
    console.error('Erro: ' + erro.message);
    process.exitCode = 1;
  });
}
