# Mural, mapa e iceberg

Os modelos em `modelo/quadro-9x16`, `modelo/quadro-16x9` e `modelo/mapa` abrem pelo servidor da raiz. São demonstrações silenciosas com palavras sintéticas. Para produzir, copie o modelo, coloque a narração real, carregue `palavras.js`, `envelope.js` e `direcoes.js` antes de `cue.js`, substitua as palavras de demonstração e ajuste os caminhos do motor. Não use tempos sintéticos com narração real.

Ordem: `assets/countries.js`, palavras, envelope, direções, `cue.js`, `cenas.js`, `assets/icones/icones.js`, `quadro.js`, `film.js`, `engine.js`. `FILM.formato` aceita `9:16` ou `16:9`; `size` permite dimensão explícita. Tempos de `em`, câmera, duração e camadas são segundos. `window.__filmSeek` e o comando de folhas usam milissegundos.

## Quadro

`QUADRO.montar` devolve `cena`, `camera`, `precarregar`, `cartao`, `VISAO` e `BOX`. Passe `Q.cena` e `Q.precarregar` a `FILM`. Os campos abaixo foram conferidos diretamente no `quadro.js` desta cópia.

| Onde | Opção | Efeito |
| --- | --- | --- |
| Configuração | `tela: [W,H]` | Tela de referência do quadro; deve combinar com `FILM.size` ou formato. Padrão 1080 × 1920. |
| Configuração | `inicio` | ID inicial ou `visao` para visão geral. |
| Configuração | `focoY` | Altura do foco na tela; padrão 620. Ajuste para o formato horizontal. |
| Configuração | `zoomBase` | Multiplicador global do zoom de foco; padrão 1. |
| Configuração | `ritmo` | Multiplica durações automáticas das viagens; valor menor deixa viagens mais rápidas. `dur` explícito tem prioridade. |
| Configuração | `telaCheia` | Preenche a tela na visão geral; elimina a reserva de rodapé dessa visão. |
| Configuração | `parede` | Desenha a parede externa e acrescenta margem ao enquadramento geral. |
| Configuração | `raspadinha` | Revela cartões conforme o primeiro foco; `revela` explícito no cartão tem prioridade. |
| Cartão | `pos: [x,y]` | Posição fixa no mural. Sem ela, o layout usa colunas e espaçamento automático. |
| Cartão | `zoom`, `focoDx`, `focoDy` | Zoom e deslocamentos próprios daquele cartão. |
| Passo | `t`, `foco`, `fio` | Chega ao cartão no tempo `t`; `fio` conecta a partir do foco anterior. |
| Passo | `zoom`, `dx`, `dy` | Multiplicador de zoom e deslocamentos em coordenadas do mural. |
| Passo | `soco` | Pulso de zoom depois da chegada; `true` ou intensidade numérica. |
| Passo | `visao: true`, `dur` | Abre visão geral; duração explícita da transição. |
| Configuração | `encontro` | `{alvo, t, dur, fecho: {t, dur, zoom}}`: liga cartões ao alvo, abre o mural e retorna ao alvo no fecho. Alvo precisa existir e ter pino. |
| Cartão adesivo | `tipo: 'adesivo', forma: 'circulo'` | Disco adesivo; use `icone` Lucide ou `src`, `legenda`, `tamLegenda`, `largLegenda`. |

Tipos existentes: `nota`, `foto`, `documento`, `recorte`, `terminal`, `icone`, `ficha` e `adesivo`. Leia o exemplo Capital One para carimbos, marca-texto, datas, pinos e fios. Mantenha as cartas como evidências visuais, sem repetir toda a fala. Pessoas reais sem foto licenciada usam silhueta, nunca retrato inventado.

O palco do quadro usa papel, cortiça, fios e luz. Preserve contraste e espaço da legenda, especialmente em 16:9. O texto tem de ser legível em celular. As funções de desenho dependem do tempo; não adicione timers, física acumulativa ou transições CSS.

## Mapa

Sem `FILM.cena`, `engine.js` usa `assets/earth.jpg`. `camera` contém chaves `{t, lon, lat, span, rot, hold}`; `span` controla a área geográfica. `layers` aceita, entre outros, `label`, `title`, `arrow`, `ring`, `pulse`, `counter`, `image`, `sticker`, `icone`, `source` e `desenho`. Uma imagem pode informar `credito`, e uma camada `source` exibe atribuição.

O mapa não pede tiles por padrão. Para alta resolução, forneça a Blue Marble de outubro de 2004 com 21600 × 10800 e gere tiles opcionais:

```sh
python formatos/mural/tiles.py --alta caminho/blue-marble.jpg
```

Também aceita `BLUE_MARBLE_HIGH`. Depois defina `FILM.tiles` com o caminho relativo de `formatos/mural/assets/tiles/` a partir do HTML. A saída é ignorada pelo controle de versão. A geração exige NumPy e Pillow e pode usar mais de 1 GB de RAM. Sem tiles, prefira planos amplos; ampliar muito não inventa detalhe no mapa de 4096 × 2048.

## Iceberg e mascote

`exemplos/iceberg/film.js` usa `FILM.cena(g,t,kit)` e os utilitários de `cenas.js`, com zoom entre níveis. Preserve os elementos como funções do tempo. O mascote próprio usa poses locais em `assets/detetive/poses/`, incluindo trocas derivadas das direções. Não depende de outra pasta do motion-kit. O envelope controla movimento pela voz; sem ele, há uma estimativa visual baseada nos intervalos das palavras.

Para a folha, use `node stills.mjs caminho/index.html`. Para MP4 solicitado, use `node render.mjs caminho/index.html`. O wrapper `render.cjs` usa o Playwright instalado na raiz, por meio do capturador comum, sem outro `node_modules` externo.
