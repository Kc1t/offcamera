<p align="center"><img src="media/cover.pt-BR.webp" alt="offcamera: digite um assunto e um estilo e receba um vídeo narrado. Cinco estilos: explicativo, quadro, desenho, iceberg e mapa"></p>

<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

Passe um assunto para a sua IA de código. Ela pesquisa, escreve o roteiro, narra, acha as fotos e edita o vídeo. Você não grava nada.

A voz é o S3 Pro da [Fish Audio](https://fish.audio/), e cada cena entra na palavra certa da fala. Funciona no Claude Code, no Codex, no Gemini CLI, no Cursor e em qualquer IA de código que leia arquivos.

## Instalação

Não precisa instalar nada antes. Copie o texto no seu idioma e cole no Claude Code, no Codex ou em outra IA que rode comandos no seu computador:

<details open>
<summary><b>Português (Brasil)</b></summary>

```text
Instale a skill offcamera para mim: https://github.com/Kc1t/offcamera

1. Veja qual IA você é e qual é o meu sistema. Coloque a skill na sua pasta de skills, com o nome offcamera. Se eu não tiver o Git, baixe o ZIP.
2. Leia a parte "Setup" do SKILL.md dela e instale o que faltar no meu computador, como o Node.js e o FFmpeg. Avise-me antes de instalar cada programa.
3. Instale também o plugin da Fish Audio, que faz a voz pelo MCP: https://github.com/fishaudio/fish-audio-plugin
4. Peça para eu recarregar as skills e os plugins e diga exatamente o que digitar.
5. Mande-me o link para criar a conta na Fish Audio, caso eu não tenha, e abra a página de login para mim. No fim, teste e diga se funcionou.

Eu não sou programador: use palavras simples e explique um passo por vez. Nunca peça a minha senha no chat.
```

</details>

<details>
<summary><b>English</b></summary>

```text
Install the offcamera skill for me: https://github.com/Kc1t/offcamera

1. Check which AI you are and which system I use. Put the skill in your own skills folder, named offcamera. If I don't have Git, download the ZIP.
2. Read the "Setup" part of its SKILL.md and install whatever is missing on my computer, like Node.js and FFmpeg. Tell me before each program.
3. Also install the Fish Audio plugin, which makes the voice through MCP: https://github.com/fishaudio/fish-audio-plugin
4. Ask me to reload the skills and the plugins, and tell me exactly what to type.
5. Send me the link to create a Fish Audio account, in case I don't have one, and open the sign-in page for me. At the end, test it and tell me if it worked.

I'm not a programmer: use simple words, one step at a time. Never ask for my password in the chat.
```

</details>

Quando ela falar da Fish Audio:

1. Ainda não tem conta? [Crie por aqui](https://fish.audio/?fpr=wl1ol9) (link de afiliado).
2. No Claude Code, digite `/reload-skills` e depois `/reload-plugins --force` quando ela pedir. Não precisa fechar nada. Nas outras IAs, abra uma conversa nova.
3. A página da Fish abre no navegador: entre na conta e clique em **Allow**. Ela pode pedir um código que chega no seu e-mail. Não tem chave para copiar.

## Estilos

<table>
  <tr>
    <td width="50%"><img src="media/wannacry.gif" alt="Explicativo sobre o WannaCry"><br><b>Explicativo</b>: conceito, número, comparação<br><code>/offcamera o vírus que parou hospitais em 2017</code></td>
    <td width="50%"><img src="media/just-a-prompt.gif" alt="Quadro com vídeos e logos"><br><b>Quadro de investigação</b>: caso, crime, pistas<br><code>/offcamera vídeos feitos só com prompt, estilo quadro</code></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/cartoon.webp" alt="Um homem boceja e o cachorro boceja em seguida"><br><b>Desenho animado</b>: comportamento, dia a dia, curiosidade<br><code>/offcamera por que o bocejo pega, estilo desenho</code></td>
    <td width="50%"><img src="media/two-voices.webp" alt="Dois personagens conversam sobre o WannaCry"><br><b>Desenho com duas vozes</b>: conversa, cada boca com a sua voz<br><code>/offcamera dois amigos falando do WannaCry, estilo desenho</code></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/map.webp" alt="Mapa de satélite do Krakatoa até Rodrigues"><br><b>Mapa de satélite</b>: lugar, rota, desastre<br><code>/offcamera o vulcão ouvido a 4.800 km, estilo mapa</code></td>
    <td width="50%"><img src="media/iceberg.webp" alt="Iceberg dos bugs mais caros"><br><b>Iceberg</b>: lista do conhecido ao obscuro<br><code>/offcamera os bugs mais caros, estilo iceberg</code></td>
  </tr>
</table>

Todo estilo funciona em português, inglês ou outro idioma. Explicativo, desenho e duas vozes saem em 16:9. Quadro e mapa saem em 16:9 ou na vertical. O iceberg é vertical.

As prévias não têm som. Para ouvir a narração, rode `npm run examples` depois de instalar. Não precisa de chave.

## Instalar na mão

Você precisa do [Node.js 22 ou mais novo](https://nodejs.org) e do [FFmpeg](https://ffmpeg.org/download.html). O [Git](https://git-scm.com/downloads) é opcional: sem ele, baixe o [ZIP](https://github.com/Kc1t/offcamera/archive/refs/heads/main.zip), extraia, renomeie a pasta para `offcamera` e mova para a pasta de skills.

Mac e Linux:

```sh
git clone https://github.com/Kc1t/offcamera.git ~/.claude/skills/offcamera
cd ~/.claude/skills/offcamera
npm install
```

Windows (PowerShell):

```powershell
git clone https://github.com/Kc1t/offcamera.git "$HOME\.claude\skills\offcamera"
cd "$HOME\.claude\skills\offcamera"
npm install
```

Depois, instale o plugin oficial da Fish Audio, abra o Claude Code e peça `/offcamera setup` para entrar na conta:

```sh
claude plugin marketplace add fishaudio/fish-audio-plugin
claude plugin install fish-audio@fish-audio
```

Sem o Git, use `claude mcp add --scope user --transport http fish-audio https://api.fish.audio/mcp` no lugar. No Codex é um comando só: `codex mcp add fish-audio --url https://api.fish.audio/mcp`. Para outras IAs, veja o [guia da Fish](https://docs.fish.audio/overview/mcp).

O `npm run check` diz o que falta no seu computador e qual comando resolve. Se você não tem Chrome nem Edge, rode também `npx playwright install chromium`.

**Prefere uma chave da API?** O `npm run setup` abre o `.env` para você colar. [Crie a chave aqui](https://fish.audio/app/developers/api-keys/), do tipo **Scoped**, com a permissão **Standard Inference**. A chave gasta só o saldo da API, não os créditos do site.

### Outras IAs

| IA | Como usar |
| --- | --- |
| Codex e Gemini CLI | Coloque a pasta em `~/.agents/skills/offcamera`. |
| Antigravity | Coloque a pasta em `~/.gemini/config/skills/offcamera`. |
| Cursor e outras | Abra a pasta e peça: "Leia AGENTS.md e faça um vídeo sobre este assunto". |

## Peça um vídeo

```text
/offcamera a história do vírus que parou hospitais em 2017
```

Só o assunto basta. A IA escolhe o estilo e a voz, mostra o roteiro e o preço da narração e espera o seu ok antes de gastar. Depois abre o vídeo no navegador e só exporta o MP4 quando você aprovar. Quer algo específico? Diga no pedido: "estilo quadro, vertical, 60 segundos". O vídeo sai no idioma do pedido.

## Vozes

| Português | Inglês | Boa para |
| --- | --- | --- |
| `narrador` | `narrator` | a maioria dos vídeos |
| `segunda` | `second` | segunda voz, que pergunta e reage |
| `detetive` | `detective` | investigação e suspense |
| `calmo` | `calm` | tom lento e sério |
| `mulher` | `woman` | narração feminina |

Para usar outra, abra a voz na [biblioteca da Fish](https://fish.audio/discovery/), copie o link e diga para a sua IA: "use esta voz". Antes, confira os direitos: há clones de personagens e de pessoas reais na biblioteca.

No roteiro, a direção vai entre colchetes:

```text
<|speaker:0|>[com curiosidade] O que essa pista revela?
<|speaker:1|>[com calma] Observe a data do documento.
```

## Quanto custa

A offcamera é grátis. No S3 Pro, a Fish cobra US$ 15 por milhão de bytes de texto. Uma narração de 40 segundos tem entre 750 e 950 bytes: pouco mais de um centavo de dólar. Com a conexão da Fish, os créditos da sua conta pagam primeiro, um por byte, e o saldo da API cobre o resto. No plano grátis, mudar a velocidade da voz exige saldo da API. [Preço oficial](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

O áudio do plano grátis do site é só para uso não comercial. Confira as [condições da Fish](https://fish.audio/plan/) antes de monetizar.

## Deu problema?

| O que apareceu | O que fazer |
| --- | --- |
| Qualquer erro na instalação | `npm run check` |
| `/offcamera` não aparece | Feche e abra o Claude Code. A pasta tem que ser `.claude/skills/offcamera`. |
| A IA não acha a Fish Audio | Feche e abra a IA e peça `/offcamera setup`. |
| HTTP 401 com chave | Chave errada: crie outra e rode `npm run setup`. |
| HTTP 402 com chave, ou créditos insuficientes | Falta saldo de API na Fish. Ele é separado dos créditos do site. Conta nova pode ganhar um pouco em [Get Started](https://fish.audio/app/developers/get-started/); se não, coloque em [Billing](https://fish.audio/app/developers/billing/). |
| A voz lê um nome errado | Escreva como se fala, só no `script.txt`. Exemplo: "Clód" para Claude. |

## Fazendo na mão

A sua IA roda tudo isso sozinha. Passo a passo, é assim:

```sh
node new.mjs meu-video --format explainer --lang pt
node voice/narrate.mjs projects/meu-video/script.txt --out projects/meu-video/voiceover.mp3 --dry-run
node photos.mjs search "volcano eruption" --project projects/meu-video
node stills.mjs projects/meu-video/index.html
node serve.mjs projects/meu-video --open
node render.mjs projects/meu-video/index.html
```

| Comando | O que faz |
| --- | --- |
| `new.mjs` | Cria o projeto já ligado ao motor. |
| `narrate.mjs` | Gera a voz e o tempo de cada palavra. Com `--dry-run`, só mostra o custo. |
| `photos.mjs` | Busca fotos de licença livre no Wikimedia Commons e no Openverse e guarda o crédito de cada uma. |
| `stills.mjs` | Tira um quadro por cena e monta a `sheet.jpg`. |
| `render.mjs` | Exporta o MP4. Precisa do [FFmpeg](https://ffmpeg.org/download.html), assim como o quadro, o mapa e o iceberg. |

Seus vídeos ficam em `projects/`, fora do Git.

## O que tem no repositório

| Pasta | O que tem |
| --- | --- |
| `SKILL.md` | O passo a passo que a IA segue |
| `formats/` | Os motores, os modelos e os guias |
| `voice/` | A narração e os auxiliares |
| `examples/` | Catorze vídeos que tocam no navegador: doze em português e dois em inglês |
| `forks/` | Ferramentas opcionais, clonadas só se você escolher |

O código e os guias estão em inglês.

## Licença

O código é [MIT](LICENSE), de Kauã Miguel ([@Kc1t](https://github.com/Kc1t)). Fotos, vozes, logos e ilustrações têm licenças próprias, listadas em [CREDITS.md](CREDITS.md). Leia antes de redistribuir ou monetizar os exemplos.
