# Canal dark

Você passa um assunto e a sua IA entrega um vídeo narrado, sem rosto e sem gravar nada. A voz é o S3 Pro da [Fish Audio](https://fish.audio/), e cada cena entra na palavra certa da fala.

Funciona no Claude Code, no Codex, no Gemini CLI, no Cursor e em qualquer IA de código que leia arquivos.

## Comece aqui

Você precisa do [Node.js 22 ou mais novo](https://nodejs.org) e do [Git](https://git-scm.com/downloads).

**1. Baixe a skill**

Windows (PowerShell):

```powershell
git clone https://github.com/Kc1t/canal-dark.git "$HOME\.claude\skills\canal-dark"
cd "$HOME\.claude\skills\canal-dark"
```

Mac e Linux:

```sh
git clone https://github.com/Kc1t/canal-dark.git ~/.claude/skills/canal-dark
cd ~/.claude/skills/canal-dark
```

**2. Instale**

```sh
npm install
npx playwright install chromium
```

**3. Veja os exemplos, ainda sem chave**

```sh
npm run exemplo
```

O navegador abre com cinco vídeos prontos. Espaço toca e pausa. Para fechar, use Ctrl+C no terminal.

**4. Coloque a sua chave da Fish**

Crie a chave em [fish.audio/app/developers/api-keys](https://fish.audio/app/developers/api-keys), com o tipo **Scoped** e a permissão **Standard Inference**. Depois renomeie `.env.exemplo` para `.env` e cole:

```text
FISH_API_KEY=sua_chave
```

**5. Confira se está tudo certo**

```sh
npm run checar
```

Se faltar alguma coisa, ele diz o que é e qual comando resolve.

**6. Peça o vídeo**

Abra o Claude Code e escreva:

```text
/canal-dark a história do vírus que parou hospitais em 2017
```

Só o assunto basta. A IA escolhe o formato e as vozes, mostra o custo da narração e pede o seu ok antes de gastar.

## Se você usa outra IA

| IA | Como usar |
| --- | --- |
| Codex | Clone em `~/.codex/skills/canal-dark`, ou abra a pasta e peça para seguir o `AGENTS.md`. |
| Gemini CLI e Cursor | Abra a pasta e peça: “Leia AGENTS.md e crie um vídeo sobre este assunto”. |

## Formatos

| Formato | Bom para |
| --- | --- |
| Explicativo 16:9 | conceito, número, comparação |
| Quadro de investigação 9:16 ou 16:9 | caso, crime, pistas |
| Mapa de satélite | lugar, rota, desastre |
| Iceberg | lista do conhecido ao obscuro |

Quer um formato específico? Diga no pedido: “estilo quadro, em 16:9”.

## Vozes

Quatro vozes brasileiras já vêm com nome: `narrador`, `segunda`, `calmo` e `mulher`. Sem escolher nada, a skill usa `narrador` e, quando há conversa, `segunda`.

Para usar outra, copie o ID na biblioteca da Fish e passe no lugar do nome, ou acrescente em [voz/vozes.json](voz/vozes.json). Antes, confira os direitos da voz: há clones de personagens e de pessoas reais na biblioteca.

No roteiro, a direção vai entre colchetes:

```text
<|speaker:0|>[com curiosidade] O que essa pista revela?
<|speaker:1|>[com calma] Observe a data do documento.
```

```sh
npm run narrar -- projeto/roteiro.txt --saida projeto/voiceover.mp3 --seco
```

Com `--seco` ele só mostra as vozes e o custo. Tire o `--seco` para gerar de verdade. Velocidade, corte de silêncio e o resto estão no [guia de voz](voz/guia.md).

## Quanto custa

No S3 Pro, a Fish cobra US$ 15 por milhão de bytes de texto. Uma narração de 40 segundos tem uns 800 bytes, pouco mais de um centavo de dólar. [Preço oficial](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

O áudio do plano grátis do site é só para uso não comercial. Se for monetizar, confira as [condições da Fish](https://fish.audio/plan/).

## Deu problema?

| O que apareceu | O que fazer |
| --- | --- |
| Qualquer erro na instalação | `npm run checar` |
| A skill não aparece no Claude Code | Feche e abra o Claude Code. Confira se a pasta é `.claude/skills/canal-dark`. |
| HTTP 401 ao narrar | Chave errada: crie outra e cole de novo no `.env`. |
| HTTP 402 ao narrar | Sem saldo de API na Fish. |
| A voz saiu diferente do esperado | Confira o nome do modelo: a Fish não avisa quando ele está errado. |

## Conferência e exportação

```sh
node stills.mjs projeto/index.html
node stills.mjs projeto/index.html 600 1980 4200
```

Um comando atende aos dois motores. Sem tempos, são doze amostras; argumentos de tempo são milissegundos. O resultado é `folha.jpg` e `quadros/*.png` na pasta do HTML, com proporção preservada. Abra os arquivos e confira imagens, legibilidade, cortes e sincronização. A trava portável limita duas instâncias:

```sh
node trava.mjs "node stills.mjs projeto/index.html"
```

Somente se quiser MP4, com FFmpeg no PATH ou `FFMPEG` apontando para ele:

```sh
node render.mjs projeto/index.html
```

Gera `projeto/filme.mp4` a 30 fps, com áudio e proporção do filme. Não sobrescreve MP4 existente. O wrapper `node formatos/mural/render.cjs projeto --stills 1,5,12` continua disponível, com seus tempos em segundos; prefira o comando único da raiz.

## Conteúdo e licenças

`SKILL.md` contém o fluxo; `formatos/` contém os dois motores e modelos; `voz/` reúne narração e auxiliares; `exemplos/` contém cinco vídeos navegáveis; `test/` e `decisoes/` registram verificações e decisões novas. [Forks opcionais](forks/README.md) só são clonados quando escolhidos, em subpastas ignoradas.

Código próprio de Kauã Miguel sob [MIT](LICENSE). Recursos têm licenças próprias em [CREDITOS.md](CREDITOS.md), incluindo a licença não confirmada do print de e-mail e a origem das ilustrações. O `.gitignore` não elimina obrigações de terceiros. Leia os créditos antes de redistribuir ou monetizar.
