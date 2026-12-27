# Canal dark

Transforme um assunto em vídeo sem rosto narrado pelo S3 Pro da [Fish Audio](https://fish.audio/). A voz é o centro da edição: várias vozes em uma chamada, direção emocional, velocidade e cenas presas ao tempo de cada palavra.

Inclui explicativo 16:9 com serifa e água, quadro de investigação 9:16 e 16:9, mapa de satélite e iceberg. Funciona com qualquer IA de código que leia arquivos e execute Node.js, incluindo Claude Code, Codex, Gemini CLI e Cursor. Não exige um plugin específico do agente.

## Instalação

Copie a pasta inteira, mantendo motores, fontes e exemplos juntos. Tenha Node.js 22+ e npm. Na pasta copiada:

```sh
npm install
npx playwright install chromium
```

Se já tiver navegadores Playwright, configure `PLAYWRIGHT_BROWSERS_PATH` para sua cache. Opcionalmente, `CHROMIUM` ou `CHROMIUM_EXECUTABLE_PATH` aponta para um executável compatível. FFmpeg só é necessário para cortar áudio, calcular envelope, usar Whisper ou exportar MP4. Python 3.10+ é opcional, com dependências em `voz/requirements.txt`.

| Agente | Como usar |
| --- | --- |
| Claude Code | Copie para `~/.claude/skills/canal-dark` e invoque `/canal-dark assunto`. |
| Codex | Copie para `~/.codex/skills/canal-dark`. Se a sua versão não carregar skills dessa pasta, abra a pasta da skill e peça para seguir o `AGENTS.md`. |
| Gemini CLI e Cursor | Abra a pasta e peça: “Leia AGENTS.md e siga SKILL.md para criar um vídeo sobre este assunto”. A leitura explícita funciona mesmo quando o agente não carrega AGENTS.md automaticamente. |

No Windows, `~` significa a pasta do usuário. Instale as dependências na cópia usada pelo agente. Não é preciso clonar nem publicar nenhum repositório.

## Experimente sem chave

Os cinco exemplos já incluem áudio, palavras e cenas. Na raiz:

```sh
npm run servir
```

Abra [a lista de exemplos](http://127.0.0.1:8000/exemplos/). Escolha Capital One vertical, Capital One horizontal, xz noir, iceberg ou o explicativo “Sem gravar nada” (`sem-gravar-nada-16x9`), que mostra a linguagem do explicativo com duas vozes.

Use espaço para tocar ou pausar. No mural, use também o botão e a barra inferior; no explicativo, use os controles do áudio. Nenhuma chave é necessária para assistir, capturar folhas ou rodar testes.

```sh
npm run stills -- exemplos/capital-one-9x16/index.html
npm test
```

## Criar um vídeo

Peça à IA: “Siga SKILL.md e monte um vídeo de 40 segundos sobre o assunto. Use os áudios existentes ou --seco até eu autorizar a narração”. O fluxo escolhe o formato, pesquisa fontes primárias, escreve `fontes.md` e `roteiro.txt`, prepara a voz, monta cenas, gera a folha e confere a prévia. MP4 só é produzido quando pedido.

Para voz nova, copie `.env.exemplo` para `.env` na raiz e preencha `FISH_API_KEY=`. O ambiente tem prioridade sobre o arquivo. Não inclua a chave em commits, capturas ou logs.

```text
<|speaker:0|>[com curiosidade] O que essa pista revela?
<|speaker:1|>[com calma] Observe a data do documento.
```

```sh
npm run narrar -- projeto/roteiro.txt --vozes id0,id1 --velocidade 1.1 --saida projeto/voiceover.mp3 --seco
```

Substitua os IDs pelos escolhidos na biblioteca da Fish. `--voz` é apelido de `--vozes`. O modo seco mostra a requisição e a estimativa sem rede, sem chave e sem gerar áudio. Para a chamada real autorizada, retire `--seco`. O padrão é `s3-pro`; `--modelo` permite escolha explícita de outro modelo. A velocidade usa `prosody.speed` da API. A saída inclui MP3, JSON e JavaScript com palavras e turnos para os dois motores. Veja [voz/guia.md](voz/guia.md) para cortar silêncio com remapeamento e usar Whisper como plano B.

**Custo:** bytes UTF-8 do texto enviado, incluindo marcações, × 15 ÷ 1.000.000 dólares no S3 Pro. Exemplo: 1.000 bytes custam US$ 0,015. A estimativa usa essa tabela mesmo quando outro modelo é escolhido. [Preço oficial](https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits).

**Uso comercial:** áudio do plano grátis da Fish é só para uso não comercial. Para monetização, confira o plano e os direitos da voz; a assinatura criativa e o saldo da API são produtos distintos. [Condições da Fish](https://fish.audio/plan/).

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
