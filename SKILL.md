---
name: canal-dark
description: Transforme um assunto em vídeo narrado sem rosto com Fish Audio S3 Pro, cenas sincronizadas por palavra e edição explicativa, quadro de investigação, mapa ou iceberg. Use para criar esses vídeos ou editar os exemplos locais.
---

# Canal dark

A IA usa esta pasta como base, em qualquer agente de código. A voz da Fish conduz a montagem: emoção, várias vozes em uma chamada e tempo de cada palavra. Não depende de comandos privados de um fornecedor de IA. Guarde cada produção em sua própria pasta, sem substituir os exemplos. Consulte [README.md](README.md) para instalação e comandos.

## Pedido curto

Se a pessoa passar só o assunto, não faça perguntas: use os padrões e diga quais escolheu. Padrão: 40 segundos, formato pela tabela abaixo, vozes `narrador` e, se houver conversa, `segunda`. Pare uma vez só, antes de gerar a narração: mostre o roteiro, as vozes e o custo do `--seco`, e espere o ok. Se algo da instalação falhar, rode `npm run checar` e repasse a orientação dele em linguagem simples.

## 1. Escolher o formato

Respeite o formato pedido. Se faltar, escolha pelo assunto e informe a escolha:

| Assunto | Formato | Referência |
| --- | --- | --- |
| Conceito, comparação, número ou demonstração | Explicativo 16:9, serifa e água | [Guia](formatos/explicativo/guia.md), `exemplos/sem-gravar-nada-16x9/` |
| Caso, investigação, pistas e cronologia | Quadro 9:16 para curto ou 16:9 para vídeo horizontal | [Guia](formatos/mural/guia.md), exemplos Capital One e xz |
| Lugar, rota ou acontecimento geográfico | Mapa de satélite | [Modelo](formatos/mural/modelo/mapa/index.html) |
| Camadas de conhecimento ou gravidade crescente | Iceberg | [Exemplo](exemplos/iceberg/index.html) |

## 2. Pesquisar

Pesquise em fontes primárias: documento oficial, publicação original, relatório ou declaração direta. Registre em `fontes.md` cada afirmação, URL, data consultada, trecho sustentado e incerteza. Não coloque URLs na fala. Retire fatos sem sustentação. Distinga acusação, condenação e especulação. As demonstrações existentes não substituem pesquisa nova.

## 3. Escrever o roteiro

Escreva português com acentos, sem emoji nem travessão. Uma fala por linha em `roteiro.txt`, com falantes numerados a partir de zero e direção em colchetes:

```text
<|speaker:0|>[com curiosidade] O que essa pista revela?
<|speaker:1|>[com calma] Observe a data do documento.
```

Números por extenso facilitam o alinhamento. Use falas curtas e naturais. Uma pessoa real não recebe fala inventada. Uma voz sintética não pode passar por declaração autêntica de uma pessoa real. Um rosto real só entra com foto de licença verificada; na ausência dela, use silhueta ou ilustração identificada como tal.

## 4. Narrar com a Fish

As vozes prontas estão em [voz/vozes.json](voz/vozes.json) e entram pelo nome, na ordem dos falantes. Sem `--vozes`, vale `narrador,segunda`; com três ou mais falantes, escolha todas. Um ID da biblioteca da Fish também serve. Comece pela simulação:

```sh
node voz/narrar.mjs projeto/roteiro.txt --vozes narrador,segunda --velocidade 1.1 --saida projeto/voiceover.mp3 --seco
```

`--voz` é apelido de `--vozes`. O padrão é S3 Pro. `--velocidade` usa `prosody.speed`, de 0,5 a 2, documentado pela Fish. Não divida os timestamps novamente: eles pertencem ao áudio retornado. Confirme texto, vozes e custo antes da geração real, respeitando a autorização de gastos da pessoa. Para gerar, retire `--seco`; a chave vem de `FISH_API_KEY` no ambiente ou do `.env` da raiz. Nunca imprima ou copie a chave.

Reaproveite áudio e tempos existentes quando disponíveis. A saída inclui `voiceover.mp3`, `palavras.json` e `palavras.js`, com `{w, p, i, f, speaker}`: `w` e `p` são a mesma palavra, tempos em segundos. `window.FALAS` separa turnos. Confira nomes, números, pontuação e repetições ouvindo o áudio. Os testes locais não validam uma chamada real à Fish.

Opcionalmente, corte pausas com `voz/cortar-silencio.py --palavras`: o script remapeia os tempos e mantém o áudio alinhado sem Whisper. Depois do corte, regenere envelope e direções. Veja [o guia de voz](voz/guia.md). Use `tempos.py` somente como plano B para áudio sem alinhamento.

## 5. Montar cenas presas em palavras

Leia apenas o guia do formato escolhido e o exemplo mais próximo. Copie a estrutura para o projeto e ajuste caminhos relativos. Use `em('palavra', ocorrência, ajuste)` para prender a cena à fala, com ocorrência a partir de 1 e ajuste em segundos. Âncora ausente é erro: corrija o roteiro ou a cena, sem substituir por zero. A primeira cena começa em zero.

Mostre o objeto citado, não uma caixa repetindo a narração. Legendas acessíveis são uma camada separada. Texto grande e horizontal, com foco claro, margens e contraste. Sem emoji, flutuação constante nem rotação gratuita. Entradas terminam em repouso. Animações devem ser função pura do tempo e dos recursos fixos: buscar o mesmo instante para frente ou para trás precisa produzir o mesmo quadro. Registre licença, autor e origem dos recursos e mantenha atribuição visível quando exigida. Não use o print de e-mail do exemplo xz como se tivesse licença livre confirmada.

O mapa funciona com `earth.jpg`; tiles são opcionais, não são baixados automaticamente. Para estilos adicionais, leia [forks/README.md](forks/README.md). Só clone uma ferramenta quando esse caminho for escolhido e autorizado; nenhum fork é necessário para os exemplos ou os motores locais.

## 6. Tirar e conferir a folha

```sh
node stills.mjs projeto/index.html
node stills.mjs projeto/index.html 600 1980 4200
```

O comando detecta os dois motores, respeita a proporção e recebe milissegundos. Sem tempos, captura doze instantes. Abra `projeto/folha.jpg` e amplie `projeto/quadros/*.png`. Confira começo, mudanças, fecho, margens, letras, imagens e sincronização. Não aceite quadro preto inesperado, imagem quebrada ou texto ausente. Corrija e capture novamente.

Abra também a página por servidor local (`npm run servir`), toque, pause e navegue no áudio. Confira a prévia em janela estreita. Entregue a pasta, a folha e as fontes. Se o ambiente disponibilizar uma trava de RAM para navegadores, passe as capturas por ela; no máximo dois navegadores simultâneos.

## 7. MP4 somente a pedido

```sh
node render.mjs projeto/index.html
```

Requer FFmpeg no PATH ou `FFMPEG`. O mesmo comando exporta os dois motores, preserva a proporção e não sobrescreve MP4 existente. Abra o arquivo final e confira som e sincronização. Áudio do plano grátis da Fish é só para uso não comercial. Veja os [termos de uso comercial](https://fish.audio/plan/) antes de monetizar.
