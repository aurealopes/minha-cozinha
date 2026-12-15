# Minha Cozinha | Arquitetura e stack do R1 (ADR 001)

**Status:** aprovada · 9 de dezembro de 2026
**Base:** [03 · PRD do MVP (v0.6)](03-prd.md) · [04 · Modelagem da solução (v0.6)](04-modelagem-da-solucao.md)

## 1. Stack

| Camada | Escolha | Por quê |
|---|---|---|
| App | **Next.js (App Router) + TypeScript como PWA**, hospedado na Vercel | Um código só para Android, iOS e desktop, deploy em minutos, e o Claude Code é muito fluente nessa stack. |
| Banco e login | **Supabase**: Postgres, Auth com Google, Storage e RLS | O modelo do R1 é relacional (receita ↔ ingrediente ↔ alergênico). RLS isola os dados de saúde por conta sem código extra. |
| IA | **API do Claude** chamada só pelo servidor (route handlers), com saída estruturada validada por Zod | A chave não vai para o navegador, e toda saída da IA vira JSON validado antes de tocar o banco. |
| Regras | **Código determinístico** (TypeScript) para alergia, tempo e limite de uso | O modelo nunca decide se algo é seguro. |

**Alternativas descartadas:** Expo/React Native (resolve o compartilhamento no iOS, mas exige loja e mais tempo do que temos até 16/12) e Firebase (funciona, mas Postgres com RLS encaixa melhor no modelo de dados).

## 2. Instagram no iOS (decisão principal)

Situação real: o iOS **não** implementa a Web Share Target API (bug do WebKit aberto desde 2019, sem previsão). Uma PWA não aparece na folha de compartilhamento do iPhone.

| Opção | Esforço | Experiência | Veredito |
|---|---|---|---|
| A. Aceitar: Android compartilha direto; iOS cola o link (botão "Colar link do Instagram" que lê a área de transferência) | Baixo | Android ótima; iOS 3 toques (Copiar link → abrir app → Colar) | **R1** |
| B. Atalho do iOS (Shortcuts) que aparece no "Compartilhar", manda o link para a API com um token pessoal e a receita cai numa fila "Para revisar" | Médio (1 dia) | Quase igual ao nativo depois de instalado; instalar o atalho e o token é atrito | **Experimento opcional pós-R1** |
| C. Empacotar com Capacitor + Share Extension nativa | Alto (Swift, conta Apple US$ 99/ano, TestFlight, revisão) | Igual ao Recime | **Só se o teste mostrar que o iOS trava a ativação** |

**Furo da opção B:** no iOS a PWA instalada não compartilha cookies com o Safari. Por isso o atalho não pode abrir o app logado; ele tem que chamar a API direto com um token. Isso pede uma tela de "gerar token" e revogação.

**Furo maior, que vale para todas as opções:** o compartilhamento só entrega o **link**. A legenda continua precisando ser buscada no servidor, e o Instagram bloqueia ou pede login para acessos de datacenter com frequência. A API oficial (Meta oEmbed) exige app na Meta com revisão e, desde nov/2025, nem devolve autor nem thumbnail. Ou seja: **ler a legenda a partir do link é "melhor esforço", não garantido.**

**Decisão proposta para a importação do Instagram:**
1. Tenta ler a legenda pelo link (metadados públicos da página).
2. Se falhar, a pessoa **cola a legenda** ou manda **um print do post**, e a IA extrai pela imagem.
3. Um spike de 2 horas, logo no setup, mede a taxa de sucesso com 20 links reais. Se ficar abaixo de ~60%, o print vira o caminho principal no iOS.

## 3. Uso da IA por função

| Função | Modelo | Custo estimado por uso | Observação |
|---|---|---|---|
| Extrair receita (site, legenda, print) | Claude Haiku 5.5 | ~US$ 0,001 | Em sites, ler primeiro o JSON-LD `Recipe` (schema.org) sem IA; IA só normaliza ingredientes. |
| Ler foto da despensa | Haiku 5.5, com teste em 10 fotos; sobe para Sonnet 5.5 se errar demais | US$ 0,001 a 0,01 | Foto comprimida no celular e apagada depois da leitura (LGPD). |
| Interpretar texto da despensa | Haiku 5.5 | < US$ 0,001 | |
| Agente de sugestão | Claude Sonnet 5.5 | ~US$ 0,02 | Recebe só candidatos já filtrados. A qualidade do "porquê" importa aqui. |
| Busca em sites (fallback) | Sonnet 5.5 + ferramenta de busca web | ~US$ 0,05 | US$ 10 por 1.000 buscas + tokens. |
| Validador de alergia | **Sem IA** | 0 | Ver seção 5. |

Teto realista por pessoa num dia de uso intenso: ~US$ 0,25. Teste com 5 pessoas por 2 semanas: menos de US$ 20.

## 4. Busca em sites (fallback): fontes

- **Fontes:** lista fechada de sites brasileiros com dados estruturados de receita, via `allowed_domains` da busca: TudoGostoso, Panelinha, Receitas Nestlé, Guia da Cozinha e Cybercook. A lista fica numa configuração, não no código.
- **Quantidade:** 1 busca por pedido, até 5 resultados lidos, até 3 que passam nos filtros (alergia e tempo) viram opção.
- **Exibição:** título, tempo, ingredientes, o que falta e o **link para a receita original**. O modo de preparo completo só é extraído se a pessoa escolher salvar no livro.
- **Consulta (decidido em 15/12):** montada por regra (refeição, tempo, dieta) e com até 2 restrições em texto (ex.: "sem glúten sem lactose"), sem nome, e-mail ou id. Sem isso, quem tem restrição quase nunca acha opção. A segurança continua na `checkRecipe`, não na busca. A política de privacidade deve mencionar isso.
- **Furo:** sites mudam o HTML e podem bloquear. Se o JSON-LD não vier, a receita não aparece como sugestão (não tentamos adivinhar alergênico em texto solto).

## 5. Validador de alergias

- Cada ingrediente é normalizado para um item de um **dicionário próprio** (ex.: "requeijão" → laticínio/lactose). A IA sugere o mapeamento na importação, mas quem marca o alergênico é o dicionário.
- **Ingrediente fora do dicionário = desconhecido = receita bloqueada para sugestão** (já previsto no R04).
- O filtro roda antes do agente, e o validador reaplica a mesma função na saída do agente. Mesma função, dois pontos.
- Cobertura do dicionário no R1: os alergênicos da lista da Anvisa (RDC 26/2015), mais lactose e glúten.
- *(10/12)* **Industrializado ("confira o rótulo")**: produtos cuja composição varia por marca (fermento, caldo, molho pronto, embutidos) têm no dicionário a lista do que *podem* conter. Quem tem um desses alergênicos vê um aviso amarelo "confira o rótulo", mas a receita **pode ser sugerida**, com o aviso junto. Quem tem alergia digitada fora da lista vê o aviso em todo industrializado. Alérgeno certo e ingrediente desconhecido continuam bloqueando.

## 6. Limite diário de IA

Um saldo de **créditos por pessoa por dia**, zerando à meia-noite (horário de Brasília):

| Ação | Créditos |
|---|---|
| Importar receita (link, legenda, print) | 1 |
| Ler foto da despensa | 1 |
| Texto da despensa | 0 (barato demais para cobrar) |
| Pedir sugestão / "mostrar outras" | 1 |
| Sugestão que cai no fallback de sites | +2 |

**Limite: 20 créditos por dia no R1.** Mais um teto global de gasto mensal configurado no Console da Anthropic, como trava contra abuso. No R2, o crédito vira a régua do freemium.

## 7. Riscos para testar no primeiro dia de setup

1. Login com Google dentro da PWA **instalada** no iOS (o redirecionamento do OAuth pode abrir no Safari e perder a sessão).
2. Taxa de leitura da legenda do Instagram (spike da seção 2).
3. Plano gratuito do Supabase pausa o projeto após 1 semana sem uso, o que importa durante o teste.

## Consequências

- O iPhone fica com uma experiência pior que o Android no R1, e isso é assumido.
- O produto depende de dois fornecedores (Supabase e Anthropic), ambos trocáveis sem reescrever o front.
- O PRD v0.6 incorpora esta decisão em R03 (fallback de legenda colada ou print), R07 (fontes da busca) e R09 (créditos).
