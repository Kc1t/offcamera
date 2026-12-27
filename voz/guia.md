# Voz e sincronização

O único narrador é `voz/narrar.mjs`, derivado de `edicao-dinamica/narrar.mjs`. Execute os comandos da raiz da skill. Node.js 22 ou superior basta para Fish; os auxiliares Python são opcionais.

```sh
node voz/narrar.mjs projeto/roteiro.txt --vozes id0,id1 --velocidade 1.1 --saida projeto/voiceover.mp3 --seco
```

`--seco` não lê a chave, não faz requisição e não grava áudio. Retire-o apenas para geração autorizada. `--voz` aceita a mesma lista que `--vozes`. Não use ambos juntos. O `.env` fica na raiz da skill. `--modelo` é opcional, com padrão `s3-pro`; o custo exibido sempre usa a tabela S3 Pro.

A API usa `POST /v1/tts/stream/with-timestamp`, cabeçalho `model: s3-pro` e `reference_id` como texto para uma voz ou lista para várias. As marcações `<|speaker:N|>` ficam no texto enviado. `prosody.speed` aceita de 0,5 a 2. Os eventos SSE concatenam áudio na ordem recebida, substituem snapshots de alinhamento do mesmo `chunk_seq` e somam `chunk_audio_offset_sec` aos tempos locais. Consulte a [documentação de timestamps](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech-stream-with-timestamps) e [prosódia](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech).

O contrato salvo é uma lista JSON de `{w, p, i, f, speaker}`, com palavra duplicada nos aliases `w` e `p`, início e fim em segundos. O JavaScript define `window.PALAVRAS` e `window.FALAS`, agrupado por falante. Os exemplos também incluem JSON, útil para remapear cortes. Não misture áudio novo com tempos antigos.

## Cortar silêncio sem retranscrever

Requer Python 3.10+, NumPy e FFmpeg. Instale os auxiliares com `python -m pip install -r voz/requirements.txt`. O comando escreve em outra pasta para preservar a fonte:

```sh
python voz/cortar-silencio.py projeto/voiceover.mp3 --palavras projeto/palavras.json --saida projeto/cortado/voiceover.mp3
python voz/envelope.py projeto/cortado/voiceover.mp3 --saida projeto/cortado/envelope.js
```

O corte padrão comprime pausas acima de 0,30 s para 0,12 s, conserva folgas nas pontas e aplica fade. Grava `cortes.json`, `palavras.json` e `palavras.js`. Para várias entradas, passe um JSON por áudio, na mesma ordem, depois de `--palavras`; os deslocamentos incluem a junção de 0,12 s. Palavras que atravessam uma região removida têm os extremos remapeados; confira palavras de duração zero e reduza o limiar se houver corte de fala. Sem `--palavras`, só áudio e relatório de cortes são gerados.

Copie o roteiro e o filme para a pasta cortada, ajustando a duração do filme e regenerando direções. Não reutilize direções ou envelope calculados antes do corte:

```sh
node voz/direcoes.cjs projeto/cortado
```

`direcoes.cjs` lê o roteiro e as palavras, casa o texto e gera o tempo da primeira palavra após cada colchete. Divergências aparecem no terminal e precisam de revisão.

## Plano B com Whisper

Instale separadamente `python -m pip install faster-whisper num2words`. Nenhuma instalação ou download de modelo acontece enquanto você usa os exemplos, `--seco`, envelope ou corte.

```sh
python voz/tempos.py projeto/voiceover.mp3 --roteiro projeto/roteiro.txt --device auto
```

`WHISPER_MODEL` ou `--modelo` define um nome de modelo ou pasta local; padrão `large-v3`, que pode precisar de download. `WHISPER_DEVICE` ou `--device` aceita `auto`, `cuda` e `cpu`. `auto` tenta CUDA quando disponível e volta para CPU em falha de inicialização ou transcrição. `CUDA_DLL_DIRS` é uma lista de pastas separadas pelo separador do sistema (`;` no Windows, `:` em Unix). `FFMPEG` define o executável de áudio. Não há caminhos desta máquina nos scripts.

O plano B informa palavras retranscritas e estimadas. Essas estimativas exigem escuta; não têm a mesma evidência dos tempos retornados pela Fish.
