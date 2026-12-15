# Minha Cozinha | PRD do MVP

**Versão 0.6 · Arquitetura do R1 aprovada · 9 de dezembro de 2026**

Base: [01 · Problemas & Oportunidades (v3)](01-problemas-e-oportunidades.md) · [02 · Desk Research](02-desk-research.md) · [04 · Modelagem da solução (v0.6)](04-modelagem-da-solucao.md) · [05 · Arquitetura do R1](05-arquitetura-r1.md)

> **O que mudou em relação à v0.5:** a arquitetura do R1 foi aprovada ([05 · Arquitetura do R1](05-arquitetura-r1.md)). Entram o fallback de legenda colada ou print na importação do Instagram (R03), as fontes da busca em sites (R07), o limite de IA em créditos (R09) e o compartilhamento direto só no Android no R1. Fecham as decisões abertas sobre fontes da busca e limite de IA.
>
> **v0.5 em relação à v0.4:** o R1 volta a ter um **catálogo base** pequeno (30 a 50 receitas de até 40 min), a importação ganha o **compartilhamento direto do Instagram** (como no Recime) e a busca em sites vira só **fallback**. Isso revê a decisão 3 da v0.4 ("sem catálogo próprio"): sem receitas no primeiro acesso, o agente não tem o que sugerir, e depender da busca em sites concentrava custo e risco no caminho principal.
>
> **v0.4 em relação à v0.3:** o produto foi dividido em duas releases. O **R1** entrega o livro de receitas, a despensa e o agente que sugere o que cozinhar com o que tem em casa. O **R2** traz o plano alimentar com as travas, a lista de compras e a assinatura. Os nomes R1 e R2 servem para não confundir as releases com as versões deste documento. A v0.3 está no histórico do Git.

## Resumo

O Minha Cozinha é uma PWA mobile-first. A pessoa começa com um catálogo base de receitas rápidas, reúne num livro de receitas digital o que salvou em sites e no Instagram (por link ou compartilhando direto do app) e informa o que tem em casa com o menor esforço possível (foto ou texto). Na hora de decidir o que cozinhar, um agente cruza o livro e o catálogo com a despensa, sugere até três opções que cabem no tempo dela e explica o porquê. Só quando nada serve ele busca receitas que já existem em sites. A pessoa decide.

No R2, o app passa a calcular um plano alimentar orientativo a partir do perfil e do objetivo da pessoa, e o agente passa a sugerir trocas que mantêm a meta.

## Público

Pessoas adultas (18+) que cozinham em casa, salvam receitas que não usam e querem decidir rápido o que cozinhar sem comprar nada a mais. No R2, o recorte inclui quem tem um objetivo de corpo e quer seguir um plano.

## Objetivos

**Para a pessoa**
- Encontrar rápido as receitas que salvou e usá-las de verdade
- Decidir o que cozinhar com o que tem em casa, em até 40 min
- Nunca receber uma sugestão com um alérgeno que declarou
- Entender por que o app sugeriu cada coisa
- *(R2)* Ter um plano de refeições coerente com o objetivo, que ela consiga editar

**Para o negócio**
- Recorrência: a pessoa volta várias vezes por semana para decidir o que cozinhar
- Freemium *(R2)*: livro de receitas e sugestão do dia grátis; planejamento semanal e lista de compras inteligente na assinatura
- Custo de IA controlado desde o R1, com limite de uso por pessoa

## Releases

Entrega do case: **app funcionando**, construído com Claude Code. Meta: R1 rodando até a última aula ao vivo (16/12), R2 no módulo de fechamento.

| Release | Escopo | Por quê |
|---|---|---|
| **R1** | Login, restrições (alergia como risco real), catálogo base, livro de receitas por link e compartilhamento do Instagram, despensa por foto e texto, agente de sugestão (com busca em sites como fallback) e limite de uso de IA. | É o menor caminho que prova a proposta: o que tenho + o que salvei → o que cozinho hoje. Alergia entra já porque é segurança. |
| **R2** | Onboarding de perfil, cálculo da meta com travas, tipos de dieta, plano de 7 dias editável, estimativa nutricional, importação do plano do nutricionista, lista de compras inteligente e assinatura freemium. | Depende do R1 funcionando e concentra o risco regulatório (plano alimentar) e de cobrança. |
| **Fora** | NFC-e, voz, vídeo (Reels/TikTok), dieta cetogênica, condições clínicas, notificações, WhatsApp. | Custo e risco altos para o prazo; WhatsApp descartado pelo custo das mensagens. |

### Decisões do recorte (v0.4, revistas na v0.5)

| # | Decisão | Motivo |
|---|---|---|
| 1 | No R1, o agente usa como critério o tempo disponível (40 min por padrão), o que tem na despensa e o que falta comprar. A meta calórica só entra no R2. | Sem plano alimentar, não existe meta para manter. |
| 2 | A estimativa nutricional (TACO) passa para o R2. | Sem meta, ela não muda nenhuma decisão no R1 e custa construção. |
| 3 | ~~Sai o catálogo base curado; o agente busca receitas em sites quando nada do livro serve.~~ **Revista na v0.5:** catálogo base de 30 a 50 receitas no R1, e a busca em sites fica só como fallback. | A primeira sugestão precisa funcionar com o livro vazio, e a busca em sites era o ponto mais caro e arriscado do caminho principal. |
| 4 | A foto da despensa entra no R1 como foto de itens ou da compra, não da geladeira aberta, sempre com confirmação da pessoa. | Esforço mínimo para informar o que tem, com um reconhecimento mais confiável que a geladeira cheia. |
| 5 | Login com Google logo no início, antes das restrições. | Salvar receitas exige conta e o R1 gira em torno do livro. Evita guardar alergia no navegador antes da conta. O custo é pedir um passo antes de mostrar valor. |
| 6 | Limite de uso de IA por pessoa já no R1, mesmo sem assinatura. | Controla o custo no teste e prepara o freemium do R2. |
| 7 | *(v0.5)* Catálogo base com 30 a 50 receitas de até 40 min, curadas com ajuda de IA, com ingredientes normalizados, tempo e alergênicos marcados. **Nada de copiar texto ou foto de sites:** as receitas são escritas e licenciadas pelo projeto ou vêm de uma base aberta. | Resolve o livro vazio sem risco de direito autoral. |
| 8 | *(v0.5)* Importação do Instagram também por compartilhamento direto (menu "Compartilhar" do app), como no Recime, além do link colado. | Esforço mínimo: a pessoa salva sem sair do Instagram. |
| 9 | *(v0.6)* No R1, o compartilhamento direto funciona só no Android (PWA instalada). No iPhone, a pessoa cola o link. Atalho do iOS fica como experimento pós-R1; app empacotado (Capacitor) só se o teste mostrar que o iOS trava a ativação. | O iOS não suporta a Web Share Target API, e um app nativo não cabe no prazo. |
| 10 | *(v0.6)* Ler a legenda a partir do link é melhor esforço. Se falhar, a pessoa cola a legenda ou manda um print do post. | O Instagram bloqueia acessos de servidor com frequência e a API oficial exige revisão do app. |

## Histórias de usuário

**R1**
- Como alguém que salva receitas no Instagram, quero compartilhar o post direto para o app (ou colar o link) e ter a receita organizada no meu livro.
- Como alguém que acabou de entrar, quero ter receitas para usar antes de salvar as minhas.
- Como alguém que chega cansada em casa, quero saber o que dá para cozinhar em até 40 min com o que tenho.
- Como alguém que não quer digitar tudo o que comprou, quero tirar uma foto e só confirmar.
- Como alguém com alergia, quero cadastrar uma vez e nunca receber uma sugestão com aquele ingrediente.

**R2**
- Como alguém que quer emagrecer, quero informar meus dados e objetivo e receber um plano de refeições que eu consiga seguir.
- Como alguém que não tem o ingrediente de hoje, quero uma troca que mantenha a meta.
- Como alguém que acompanha um nutricionista, quero usar o plano dele em vez do cálculo do app.
- Como alguém que planeja a semana, quero uma lista de compras com só o que falta.

## Requisitos e critérios de aceite

### R1

| ID | Requisito | Critério de aceite |
|---|---|---|
| R01 | PWA e login | Abre no navegador do celular sem instalação. Login com Google no primeiro acesso. Receitas, despensa, restrições e histórico de sugestões ficam na conta. |
| R02 | Restrições | Logo após o login, pergunta sobre alergias e intolerâncias, com a opção "não tenho". **Alergia exige confirmação explícita** ("nunca vamos sugerir receitas com..."). Preferências (o que não gosta, tipo de dieta) são opcionais e tratadas à parte. Tudo pode ser editado depois. *(10/12)* Lista fechada de 11 itens: leite, lactose, ovo, trigo e glúten, soja, amendoim, castanhas e nozes, peixe, crustáceos, gergelim e mostarda ([dicionário](07-dicionario-alergenicos.md)). Alergia fora da lista entra como texto livre e é checada só pelo nome do ingrediente, o que a interface diz claramente. Preferências no R1: só "não gosto de" e vegetariana ou vegana; os outros tipos de dieta ficam no R2 (R12). |
| R03 | Livro de receitas | Importa por link de site, link do Instagram (legenda) ou **compartilhamento direto do Instagram** para o app (no R1, só no Android; no iPhone, botão "Colar link"). Se a legenda não puder ser lida pelo link, a pessoa **cola a legenda ou manda um print do post**. Em sites, lê primeiro os dados estruturados da receita (schema.org). A IA extrai título, ingredientes, quantidades, modo de preparo, porções e tempo, e a pessoa revisa antes de salvar. Mostra crédito e link da fonte. Se a extração falhar, a pessoa completa à mão com o que já foi extraído. |
| R04 | Alérgeno na receita | Receita com alérgeno declarado ou ingrediente não reconhecido pode ser salva, mas mostra **aviso visível** e nunca entra como sugestão. *(10/12)* Ingrediente industrializado que pode ter o alergênico da pessoa conforme a marca mostra "confira o rótulo" (aviso amarelo) e não bloqueia a sugestão. |
| R05 | Despensa | Lista de ingredientes com estado "Tenho" ou "Acabou". Entrada por foto (itens ou compra) ou texto livre ("acabou o leite, comprei frango"), interpretada pela IA. **Nada entra sem a confirmação da pessoa.** |
| R06 | Agente de sugestão | A pessoa escolhe a refeição e o tempo disponível (padrão 40 min). O agente cruza livro, catálogo base e despensa, priorizando o livro, e mostra até 3 opções, cada uma com o motivo em uma ou duas frases: o que usa da despensa e o que falta. A pessoa escolhe uma ou pede outras. |
| R07 | Catálogo base e busca em sites | **Catálogo base:** 30 a 50 receitas de até 40 min, com ingredientes normalizados, tempo, porções e alergênicos marcados, escritas pelo projeto ou de base aberta, navegáveis e salváveis no livro. **Busca em sites (fallback):** quando nada do livro nem do catálogo serve, o agente busca receitas existentes em sites, extrai com o mesmo processo do R03 e aplica os mesmos filtros. Fontes: lista fechada de sites brasileiros com dados estruturados (TudoGostoso, Panelinha, Receitas Nestlé, Guia da Cozinha, Cybercook), 1 busca por pedido, até 3 opções, sempre com link da receita original. Receita sem dados estruturados não vira sugestão. A receita escolhida pode ser salva no livro. |
| R08 | Restrições como regra | Alergia e intolerância são aplicadas por regra determinística antes do agente, e um validador reaplica a regra antes de mostrar qualquer opção. Se tudo for reprovado, o app avisa que não achou opção segura. |
| R09 | Limite de uso de IA | **20 créditos por pessoa por dia**, zerando à meia-noite (Brasília): importar receita = 1, foto da despensa = 1, pedir sugestão ou "mostrar outras" = 1, fallback de sites = +2, texto da despensa = 0. Mensagem clara quando atingido. Teto mensal de gasto na conta da API como trava global. |

### R2

| ID | Requisito | Critério de aceite |
|---|---|---|
| R10 | Onboarding de perfil | Coleta idade, sexo, peso, altura, nível de atividade e objetivo. **Menores de 18 anos não recebem plano.** Condição clínica, gestação ou lactação: sem plano calculado, com orientação para procurar um profissional. A finalidade de cada dado é explicada antes da coleta. |
| R11 | Cálculo da meta | Mifflin-St Jeor × fator de atividade. Déficit de até 500 kcal, superávit de até 300 kcal. **Nunca abaixo de 1.200 kcal (mulheres) / 1.500 kcal (homens) nem da TMB estimada.** Mostrada como "estimativa orientativa", com aviso de que não substitui nutricionista. |
| R12 | Tipos de dieta | Tradicional, Vegetariana, Vegana, Low carb, Sem glúten, Sem lactose, cada uma com descrição curta. Trocar o tipo recalcula o plano. |
| R13 | Estimativa nutricional | kcal e macros por porção com base na Tabela TACO, marcados como "estimado" ou "estimativa parcial". |
| R14 | Plano de 7 dias | Quatro refeições por dia com kcal e tempo, total a até ±10% da meta. Trocar, remover ou fixar uma refeição. A troca passa pelo agente e pelo validador. |
| R15 | Plano do nutricionista | A pessoa digita ou fotografa o plano, a IA estrutura e ele substitui o cálculo do app. |
| R16 | Lista de compras inteligente | Gerada a partir do plano da semana menos a despensa. |
| R17 | Assinatura freemium | Grátis: livro e sugestão do dia. Assinatura: planejamento semanal e lista de compras. |

## Experiência (caminho principal do R1)

1. **Entrada:** login com Google, alergias com confirmação e preferências opcionais.
2. **Livro:** a pessoa navega pelo catálogo base ou salva uma receita própria, compartilhando do Instagram ou colando um link, e revisa o que foi extraído.
3. **Despensa:** tira foto da compra ou escreve o que tem ou o que acabou, e confirma.
4. **O que cozinho hoje:** escolhe a refeição e o tempo. O agente mostra até 3 opções com o motivo. Ela escolhe e abre a receita.

**Exemplo:** na quarta à noite, a pessoa tem 30 min. O agente sugere a omelete de espinafre que ela salvou do Instagram, porque ela tem ovos e espinafre e a receita leva 15 min. Como segunda opção, traz um macarrão de um site que só pede o tomate que falta.

## Segurança e conformidade

- **Alergia (R1):** regra determinística, confirmação na declaração, aviso na receita e validador antes de qualquer sugestão. Meta: zero sugestões com conflito.
- **Caráter orientativo (R2):** a meta é uma estimativa. O app não faz prescrição dietética, que é atividade privativa do nutricionista (Lei 8.234/1991). Antes de um lançamento real, os planos-base precisam de revisão por nutricionista.
- **Travas (R2):** sem plano para menores de 18, piso mínimo de calorias, sem metas agressivas e comunicação sem foco em peso.
- **LGPD:** alergias (R1) e peso e objetivo (R2) são dados de saúde. Coletar o mínimo, explicar a finalidade, permitir edição e exclusão da conta, e não enviar o perfil bruto para a IA quando não for necessário.
- **Fontes e direitos:** sempre mostrar crédito e link da receita original. O catálogo base não copia texto nem foto de terceiros.

## Métricas

| Métrica | Como medir | Release |
|---|---|---|
| Ativação | Pessoas que salvam a primeira receita e pedem a primeira sugestão ÷ pessoas que fazem login | R1 |
| Uso do livro | Receitas importadas por pessoa na primeira semana; taxa de sucesso da extração | R1 |
| Aceitação do agente | Sugestões escolhidas ÷ sugestões exibidas, separando livro, catálogo e busca em sites | R1 |
| Uso do fallback | Sugestões que precisaram de busca em sites ÷ total (indica se o catálogo é suficiente) | R1 |
| Despensa | Itens confirmados sem correção ÷ itens reconhecidos (foto e texto) | R1 |
| Segurança | Zero sugestões com conflito de alergia ou intolerância | R1 |
| Custo de IA | Custo por importação, por leitura de foto e por sugestão | R1 |
| Aderência ao plano | Refeições mantidas ou trocadas pelo agente ÷ refeições do plano | R2 |
| Conversão | Assinantes ÷ pessoas ativas | R2 |

No case, as métricas do R1 são observadas no teste com 3 a 5 pessoas.

## Considerações técnicas

Arquitetura aprovada em [05 · Arquitetura do R1](05-arquitetura-r1.md): PWA em Next.js na Vercel, Supabase (Postgres, login com Google, Storage, RLS) e API do Claude chamada só pelo servidor, com saída estruturada validada.

- **Agente:** recebe só candidatos já filtrados pelas restrições, com livro e despensa em formato estruturado, e devolve uma ação estruturada (receita, o que usa, o que falta, motivo). Um validador reaplica as regras antes de mostrar.
- **Regras de restrição e cálculo da meta:** código determinístico, fora do modelo. Alergia usa um dicionário próprio de ingredientes; ingrediente fora do dicionário bloqueia a receita para sugestão.
- **Modelos:** Haiku para extração e leitura da despensa, Sonnet para o agente e o fallback. Custo estimado do teste com 5 pessoas: menos de US$ 20.
- **Modelo de dados mínimo do R1:** conta, restrições, receita (ingredientes normalizados, alergênicos, fonte, origem: catálogo ou pessoa), despensa (ingrediente, estado), sugestões (opções, motivo, escolhida ou não) e uso de créditos.

## Fases

| Fase | Entrega | Release | Até |
|---|---|---|---|
| 1 | Login, restrições, catálogo base e livro de receitas | R1 | 16/12 |
| 2 | Despensa por foto e texto | R1 | 16/12 |
| 3 | Agente de sugestão, validador e busca em sites (fallback) | R1 | 16/12 |
| 4 | Teste do R1 com 3 a 5 pessoas | R1 | Módulo de fechamento |
| 5 | Perfil, meta, plano de 7 dias, lista de compras e assinatura | R2 | Módulo de fechamento |

## Backlog de evolução (depois do R1)

Ideias do case original (2021) registradas em 11/12/2026. Ainda não estão priorizadas e não entram na demo de 16/12.

| Ideia | O que seria | Observação |
|---|---|---|
| Tempo por utensílio | Tempo de cozimento da receita em panela de pressão, airfryer, forno ou fogão. | Conversa com a premissa dos 40 min: a panela de pressão e a airfryer abrem receitas que hoje passam do tempo. O agente pode considerar os utensílios que a pessoa tem. |
| Substituição de ingredientes | Sugere troca quando falta um ingrediente ou quando há restrição (ex.: ovo por linhaça hidratada). | A troca precisa passar pela `checkRecipe` antes de aparecer, para nunca sugerir outro alérgeno. Ajuda quem tem alergia e reduz o "falta comprar". |
| Conversor de medidas | Converte xícara, colher, g e ml, e ajusta as porções. | Pode ser determinístico, sem IA. As quantidades já são guardadas separadas (`quantity` e `unit`). |
| Calorias por receita | Estimativa de calorias (e macros) por porção, como no ReciMe. | Ideia de 11/12. Liga com o plano alimentar do R2 e a estimativa TACO. Cálculo por tabela (TACO), não pela IA, e com aviso de que é estimativa. |
| Importar receita de caderno | Foto de receita manuscrita vira receita no livro, como no ReciMe. | Ideia de 11/12. Estende a importação por print. Letra à mão erra mais, então a revisão antes de salvar é obrigatória. |
| Login por e-mail | Entrar com código de 6 dígitos enviado por e-mail, para quem não quer usar o Google. | Decidido em 11/12: entra depois da demo. Tem que ser código, não link: o link abre no Safari e não chega à PWA no iPhone. Precisa de provedor de e-mail próprio (SMTP), porque o do Supabase manda poucos e-mails por hora. |
| Comprar o que falta (etapa final, audaciosa) | Manda os itens que faltam na despensa para um mercado ou app de delivery. | Ideia de 11/12. Depende de parceria ou API de varejo, e conversa com a lista de compras do R2. Fica por último. |
| Onboarding antes do cadastro | Telas curtas que mostram o que o app faz (despensa, livro, "O que cozinho hoje?") antes de pedir a conta Google. | Pedido da Aurea em 15/12. Hoje a primeira tela já é o login, e quem chega não sabe o que ganha ao entrar. Pular deve ser fácil, e o onboarding de restrições (/comecar) continua depois do login. |

## Decisões abertas

- O catálogo base vem de uma base aberta ou é escrito do zero com IA? Quem revisa tempo e alergênicos?
- Até onde a legenda do Instagram é suficiente? O spike do setup mede a leitura com 20 links reais; abaixo de ~60%, o print vira o caminho principal no iOS.
- *(R2)* Quais fatores de atividade e qual déficit exato usar, e como explicar isso de forma simples?
- *(R2)* Quem é bloqueado por condição clínica continua usando livro, despensa e agente? (Pelo R1, a resposta natural é sim.)
