# Fontes: orquestração de agentes

Verificado em 30/12/2026.

- Anthropic, "How we built our multi-agent research system", 13/06/2025: https://www.anthropic.com/engineering/multi-agent-research-system

| Frase | Trecho da fonte |
| --- | --- |
| 90% melhor que um agente sozinho | "a multi-agent system with Claude Opus 4 as the lead agent and Claude Sonnet 4 subagents outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval" |
| Orquestrador recebe a tarefa e quebra em partes | "orchestrator-worker pattern"; "the lead agent decomposes queries into subtasks and describes them to subagents" |
| Subagentes ao mesmo tempo, cada um com o seu contexto | "Subagents facilitate compression by operating in parallel with their own context windows"; "spins up 3-5 subagents in parallel" |
| Devolvem um resumo e o orquestrador junta | "condensing the most important tokens for the lead research agent"; "The LeadResearcher synthesizes these results" |
| Opus 4 como chefe, Sonnet 4 como subagentes (só na tela) | "Claude Opus 4 as the lead agent and Claude Sonnet 4 subagents" |
| Monta um plano e quebra a pesquisa | "the lead agent analyzes it, develops a strategy, and spawns subagents to explore different aspects simultaneously" |
| Cria 3 subagentes que buscam na web ao mesmo tempo | "spins up 3-5 subagents in parallel"; "Each Subagent independently performs web searches" |
| Janela de contexto própria, sem lotar a memória do chefe | "operating in parallel with their own context windows ... condensing the most important tokens for the lead research agent" |
| Umas 15 vezes mais tokens que um chat | "multi-agent systems use about 15× more tokens than chats" |
| Vale a pena em tarefas grandes e divisíveis | "multi-agent systems excel at valuable tasks that involve heavy parallelization, information that exceeds single context windows" |

## Cuidados

- O 90% vale para a avaliação interna de pesquisa da Anthropic, não para qualquer tarefa.
- A frase final sobre a hora é uma brincadeira didática, não um dado.
- Personagens inventados; nenhuma fala atribuída a pessoa real.
