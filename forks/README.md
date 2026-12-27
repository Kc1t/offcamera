# Ferramentas opcionais

Consulta aos repositórios reais em 20/12/2026. Nenhum fork foi clonado ou incorporado nesta skill. A IA só clona sob demanda, quando a pessoa escolhe e autoriza esse caminho, em `forks/<nome>/`. Esses diretórios ficam no `.gitignore`; este README permanece no pacote.

| Projeto e dono confirmado | Licença | Uso |
| --- | --- | --- |
| [harry0703/MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo) | [MIT](https://github.com/harry0703/MoneyPrinterTurbo/blob/main/LICENSE) | Gera vídeos curtos de um assunto, com roteiro, materiais, voz e legendas. |
| [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | [AGPL-3.0](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE) | Produção e edição de vídeo guiada por agentes, com múltiplos provedores e composição. O endereço solicitado `calesthio/OpenMontage` redireciona para esse dono atual. |
| [ManimCommunity/manim-voiceover](https://github.com/ManimCommunity/manim-voiceover) | [MIT](https://github.com/ManimCommunity/manim-voiceover/blob/main/LICENSE) | Sincroniza narração, bookmarks e animações Manim. |

Com autorização, execute apenas o clone escolhido, a partir da raiz:

```sh
git clone https://github.com/harry0703/MoneyPrinterTurbo.git forks/MoneyPrinterTurbo
git clone https://github.com/OpenMontageInc/OpenMontage.git forks/OpenMontage
git clone https://github.com/ManimCommunity/manim-voiceover.git forks/manim-voiceover
```

Registre a revisão obtida antes de adaptar. Preserve a licença do projeto. Não copie código AGPL para os motores MIT. O isolamento de pastas evita inclusão acidental, mas `.gitignore` não altera nem cancela a AGPL; modificações, distribuição e serviços derivados continuam sujeitos à licença aplicável.

## Integração com S3 Pro

As adaptações abaixo são propostas, não implementadas nem testadas nesta entrega.

**MoneyPrinterTurbo:** já possui um [provedor Fish](https://github.com/harry0703/MoneyPrinterTurbo/blob/main/app/providers/tts/fish_audio.py), com `fish_audio_tts` a partir da linha 59, `prosody.speed` e modelo configurável. Selecione `s3-pro`; para a experiência desta skill, troque o endpoint simples pelo fluxo com timestamps, leia os snapshots cumulativos e converta palavras em legendas. Amplie `reference_id` para lista e preserve as marcações de falante. Não mantenha uma segunda alteração local de velocidade sobre o áudio já acelerado pela API. Reuse o áudio existente antes de testar geração paga.

**OpenMontage:** o [guia de provedores](https://github.com/OpenMontageInc/OpenMontage/blob/main/docs/PROVIDERS.md) usa `model_id` na seleção de fala, descrito na linha 13. Importe primeiro MP3 e tempos gerados por `voz/narrar.mjs` como recursos externos. Se quiser integração direta, inspecione a revisão clonada, registre um adaptador Fish que use S3 Pro, referência de vozes, prosódia e timestamps, e converta esses tempos para os blocos da timeline. Os símbolos e arquivos de implementação desse adaptador ainda não foram verificados; não presuma nomes de APIs internas. Faça as alterações apenas dentro do fork AGPL.

**manim-voiceover:** a [base de serviços](https://github.com/ManimCommunity/manim-voiceover/blob/main/src/manim_voiceover/services/base.py) contém `SpeechService` e o conversor `timestamps_to_word_boundaries` a partir da linha 91. Implemente um serviço Fish compatível com o contrato da revisão clonada: áudio em cache, palavras transformadas em `word_boundaries` e offsets na unidade esperada pelo tracker. Preserve bookmarks fora do texto falado. Use os tempos da Fish para dispensar nova transcrição e mantenha a velocidade global em 1 quando `prosody.speed` já tiver sido aplicado. Nunca estime a unidade dos offsets sem abrir o tracker.

Nenhum desses projetos é dependência para abrir os exemplos ou renderizar os motores locais.
