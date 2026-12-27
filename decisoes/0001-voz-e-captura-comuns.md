# ADR 0001: voz e captura comuns

Data: 20/12/2026. Estado: adotado.

## Contexto

A skill reúne dois motores com narração existente. O explicativo aceita palavras `w` ou `p`, enquanto o mural e o extrator de direções usam `p`. Manter narradores independentes criaria diferenças de custo, chave, alinhamento e velocidade. Os capturadores originais também tinham pressupostos distintos de proporção e caminhos locais.

## Decisão

Um único narrador deriva de edicao-dinamica. `montarCorpo` em [voz/narrar.mjs:26](../voz/narrar.mjs#L26) valida vozes e velocidade; `unificarPalavras` em [voz/narrar.mjs:38](../voz/narrar.mjs#L38) salva os aliases `w` e `p` com tempos idênticos; `marcarFalas` em [voz/narrar.mjs:47](../voz/narrar.mjs#L47) associa falantes quando o texto é alinhável. São símbolos abertos e conferidos nesta alteração.

O capturador comum usa os hooks de tempo já expostos pelos dois motores. `servidor` em [captura.mjs:28](../captura.mjs#L28) entrega recursos locais com restrição de caminhos; `comFilme` em [captura.mjs:60](../captura.mjs#L60) identifica tamanho e motor. O comando de folhas recebe milissegundos e conserva a proporção. A documentação da Fish confirma `prosody.speed`, portanto não aplicamos uma segunda aceleração nem dividimos os tempos retornados.

O mapa usa earth.jpg por padrão. Tiles só são carregados quando configurados. Forks ficam fora do pacote e são adaptados apenas sob demanda, preservando suas licenças.

## Alternativas rejeitadas

- Dois narradores: duplicariam credenciais, estimativa e tratamento do protocolo.
- Reescrever ambos os motores para um campo novo: ampliaria o escopo e quebraria exemplos existentes.
- Whisper obrigatório depois de cada corte: desperdiçaria alinhamento já disponível; o corte remapeia os tempos.
- FFmpeg atempo como velocidade padrão: a API já oferece o controle documentado.
- Incluir tiles e forks: aumentaria o pacote sem ser necessário para os exemplos.

## Consequências

O JSON repete o texto em dois campos, em troca de compatibilidade direta. É necessário regenerar direções e envelope depois de cortar áudio. O plano B com Whisper permanece opcional e suas palavras estimadas exigem revisão. O mapa compacto perde nitidez em grandes ampliações. A validação local de Fish é seca; qualidade, latência e resposta de uma chamada paga não foram verificadas.
