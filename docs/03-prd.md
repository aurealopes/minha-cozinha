# Minha Cozinha | PRD do MVP

**Versão 0.3 · Nova direção: plano alimentar + livro de receitas + agente · 7 de dezembro de 2026**

Base: [01 · Problemas & Oportunidades (v2)](01-problemas-e-oportunidades.md) · [02 · Desk Research](02-desk-research.md)

> **O que mudou em relação à v0.2:** o produto deixou de ser só "o que cozinho hoje com o que tenho" e passou a conectar três coisas (plano alimentar, livro de receitas e despensa) por meio de um agente de planejamento. A busca em sites deu lugar ao livro de receitas da própria pessoa. A v0.2 está no histórico do Git.

## Resumo

O Minha Cozinha é uma PWA mobile-first que calcula um plano de refeições orientativo a partir do perfil e do objetivo da pessoa (emagrecer, manter ou ganhar massa) e do tipo de dieta escolhido. A pessoa reúne num livro de receitas digital o que salvou em sites e no Instagram. Na hora de decidir o que cozinhar, um agente consulta o plano, o livro e a despensa e recomenda uma receita salva, uma troca que respeita as restrições ou outra refeição com o que tem em casa. Ele sempre explica o porquê, e a pessoa decide se inclui a sugestão no plano.

## Público

Pessoas adultas (18+) com objetivo de corpo que cozinham em casa e querem seguir um plano sem depender de compras extras e sem um cardápio rígido.

## Objetivos

**Para a pessoa**
- Ter um plano de refeições coerente com o objetivo, que ela consiga editar
- Encontrar rápido as receitas que salvou e usá-las no plano
- Trocar uma refeição sem sair da meta e sem comprar nada
- Entender por que o app sugeriu cada coisa

**Para o negócio**
- Recorrência semanal: a pessoa volta para planejar e decidir
- Freemium: livro de receitas e sugestão do dia grátis; plano completo, lista de compras e agente ilimitado na assinatura (cobrança fora do MVP)
- Custo de IA controlado por sessão

## Recorte do MVP do case

Entrega: **app funcionando**, construído com Claude Code. Meta: ter o caminho principal rodando até a última aula ao vivo (16/12), com o restante no módulo de fechamento.

| # | Decisão | Motivo |
|---|---|---|
| 1 | **P0:** login, onboarding com perfil, cálculo do plano, plano de 7 dias editável, livro de receitas (link de site, legenda do Instagram, digitação manual), despensa por texto e agente de planejamento. | É o caminho que demonstra a proposta de ponta a ponta. |
| 2 | **P1:** despensa por voz, importação do plano do nutricionista, lista de compras, favoritos, histórico de preparo. | Agregam valor, mas não são necessários para provar a proposta. |
| 3 | **Fora do MVP:** foto da geladeira, NFC-e, vídeo (Reels/TikTok), dieta cetogênica, condições clínicas, cobrança, notificações. | Aumentam muito o custo e o risco para o prazo do case. |
| 4 | Plano de **7 dias** em vez de 28. | Mais fácil de validar e de editar. |
| 5 | Um **catálogo base curado** (50 a 80 receitas com macros estimados) completa o plano quando o livro da pessoa ainda está vazio. | Sem isso, o primeiro plano não teria de onde tirar receitas. |

## Histórias de usuário

- Como alguém que quer emagrecer, quero informar meus dados e objetivo e receber um plano de refeições que eu consiga seguir.
- Como alguém que salva receitas no Instagram, quero colar o link e ter a receita organizada no meu livro.
- Como alguém que não tem o ingrediente de hoje, quero que o app me sugira uma troca que mantenha a meta.
- Como alguém com alergia, quero cadastrar uma vez e nunca receber uma sugestão com aquele ingrediente.
- Como alguém que acompanha um nutricionista, quero usar o plano dele em vez do cálculo do app. *(P1)*

## Requisitos e critérios de aceite

| ID | Prioridade · Requisito | Critério de aceite |
|---|---|---|
| R01 | P0 · PWA e login | Abre no navegador do celular sem instalação. Login com Google, pedido antes de salvar o plano. Os dados do onboarding são preservados na conta criada. |
| R02 | P0 · Onboarding e perfil | Coleta idade, sexo, peso, altura, nível de atividade, objetivo (emagrecer, manter, ganhar massa), tipo de dieta e restrições (preferência, intolerância, alergia). **Menores de 18 anos não recebem plano.** A finalidade de cada dado é explicada antes da coleta. Tudo pode ser editado depois. |
| R03 | P0 · Cálculo da meta | Usa Mifflin-St Jeor × fator de atividade. Emagrecer: déficit de até 500 kcal. Ganhar massa: superávit de até 300 kcal. **A meta nunca fica abaixo de 1.200 kcal (mulheres) / 1.500 kcal (homens) nem abaixo da TMB estimada.** A tela mostra a meta como "estimativa orientativa", com o aviso de que não substitui nutricionista e um link para as fontes. |
| R04 | P0 · Tipos de dieta | Tradicional, Vegetariana, Vegana, Low carb, Sem glúten, Sem lactose. Cada tipo tem uma descrição curta e uma observação, como na referência de UX. É possível trocar o tipo depois, o que recalcula o plano. |
| R05 | P0 · Plano de 7 dias | Café da manhã, almoço, jantar e lanche, com kcal e tempo de cada refeição. O total do dia fica a até ±10% da meta. A pessoa pode trocar, remover ou fixar uma refeição. Prioriza receitas do livro dela e completa com o catálogo base. |
| R06 | P0 · Livro de receitas | Importa por link de site, link do Instagram (legenda) ou digitação manual. A IA extrai título, ingredientes, quantidades, modo de preparo, porções e tempo, e a pessoa revisa antes de salvar. Mostra crédito e link da fonte. Se a extração falhar, oferece a digitação manual com o que já foi extraído. |
| R07 | P0 · Estimativa nutricional | Cada receita importada recebe kcal e macros estimados por porção, com base na Tabela TACO. A interface indica "estimado". Se houver ingrediente não reconhecido, a receita fica marcada como "estimativa parcial". |
| R08 | P0 · Despensa por texto | Lista simples de ingredientes com estado "Tenho" ou "Acabou". Aceita frases em linguagem natural ("acabou o leite, comprei frango"), interpretadas pela IA com confirmação. |
| R09 | P0 · Agente de planejamento | Na refeição do dia, o agente consulta o plano, o livro e a despensa e recomenda uma de três ações: **(a)** uma receita salva compatível, **(b)** uma troca de ingrediente ou refeição que respeite as restrições e mantenha a meta em ±10%, ou **(c)** outra refeição possível com o que tem em casa. Mostra o **motivo** em uma ou duas frases. A pessoa aceita (o plano é atualizado) ou recusa. |
| R10 | P0 · Restrições como regra | Alergia e intolerância são aplicadas por regra determinística antes de qualquer sugestão do agente, do plano ou de uma troca. Uma receita com ingrediente conflitante ou desconhecido não aparece como sugestão. |
| R11 | P1 · Plano do nutricionista | A pessoa digita ou fotografa o plano do nutricionista, a IA estrutura e esse plano substitui o cálculo do app. |
| R12 | P1 · Despensa por voz | Ditado pelo microfone do navegador, com o mesmo fluxo de confirmação do R08. |
| R13 | P1 · Lista de compras | Gerada a partir do plano da semana menos a despensa. |
| R14 | P1 · Favoritos e histórico | Favoritar receitas e marcar refeições como "feitas". |

## Experiência (caminho principal)

1. **Onboarding:** perfil, objetivo, tipo de dieta e restrições, com uma explicação curta de por que cada dado é pedido.
2. **Meta e plano:** mostra a meta estimada com o aviso orientativo e gera o plano de 7 dias. A pessoa faz login para salvar.
3. **Livro de receitas:** a pessoa cola um link, revisa a receita extraída e salva. O agente oferece encaixar a receita no plano.
4. **Despensa:** a pessoa escreve o que tem ou o que acabou.
5. **Hoje:** o app mostra as refeições do dia. Se faltar ingrediente, o agente sugere uma alternativa com o motivo. A pessoa aceita ou recusa.

**Exemplo:** na quarta, o plano tem frango grelhado no almoço, mas a pessoa marcou que o frango acabou. O agente sugere a omelete de espinafre que ela salvou do Instagram, porque tem ovos e espinafre na despensa e a omelete fica 40 kcal abaixo da refeição original. Ela aceita, e o plano do dia é atualizado.

## Segurança e conformidade

- **Caráter orientativo:** a meta é uma estimativa. O app não faz prescrição dietética, que é atividade privativa do nutricionista (Lei 8.234/1991), e recomenda acompanhamento profissional. Antes de um lançamento real, os planos-base precisam de revisão por nutricionista.
- **Travas:** sem plano para menores de 18 anos, piso mínimo de calorias, sem metas agressivas e comunicação sem foco em peso (sem rankings, contagem regressiva ou mensagens de culpa).
- **Fora do escopo:** condições clínicas, gestação e lactação. Nesses casos, o app orienta procurar um profissional.
- **LGPD:** peso, objetivo e restrições são dados de saúde. Coletar o mínimo, explicar a finalidade, permitir edição e exclusão da conta, e não enviar o perfil bruto para a IA quando não for necessário.

## Métricas

| Métrica | Como medir |
|---|---|
| Ativação | Pessoas que concluem o onboarding e salvam um plano ÷ pessoas que iniciam |
| Uso do livro | Receitas importadas por pessoa na primeira semana; taxa de sucesso da extração |
| Aceitação do agente | Sugestões aceitas ÷ sugestões exibidas, por tipo (a, b, c) |
| Aderência ao plano | Refeições mantidas ou trocadas pelo agente ÷ refeições do plano |
| Segurança | Zero sugestões com conflito de alergia ou intolerância |
| Custo de IA | Custo por importação e por sugestão do agente |

No case, essas métricas são observadas no teste do protótipo com 3 a 5 pessoas.

## Considerações técnicas (proposta)

- **Stack sugerida para o Claude Code:** Next.js como PWA, Supabase (autenticação Google e banco) e API do Claude para extração de receitas e para o agente.
- **Agente:** recebe só candidatos já filtrados pelas restrições, com plano, despensa e receitas em formato estruturado, e devolve uma ação estruturada (tipo, receita, troca e motivo). Um validador reaplica as regras antes de mostrar a sugestão.
- **Cálculo da meta e regras de restrição:** código determinístico, fora do modelo.
- **Importação:** priorizar dados estruturados de receita quando o site oferecer. No Instagram, usar a legenda do post.
- **Modelo de dados mínimo:** perfil, meta, plano (dias → refeições → receita), receita (ingredientes normalizados, macros estimados, fonte), despensa (ingrediente, estado) e sugestões do agente (ação, motivo, aceita/recusada).

## Fases

| Fase | Entrega | Até |
|---|---|---|
| 1 | Onboarding, cálculo da meta, tipos de dieta e plano de 7 dias com o catálogo base | 16/12 |
| 2 | Livro de receitas (importação e estimativa) e despensa por texto | 16/12 |
| 3 | Agente de planejamento e restrições como regra | Módulo de fechamento |
| 4 | Teste com 3 a 5 pessoas e ajustes | Módulo de fechamento |

## Decisões abertas

- Quais fatores de atividade e qual déficit exato usar, e como explicar isso de forma simples?
- O catálogo base vem de onde (curadoria própria a partir de fontes abertas)? Quem revisa os macros?
- Até onde a legenda do Instagram é suficiente na prática? Qual a taxa de sucesso aceitável na extração?
- O plano do nutricionista (R11) entra antes do teste com usuários?
