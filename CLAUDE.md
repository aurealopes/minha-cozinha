# Minha Cozinha: regras para o Claude Code

Leia também o `AGENTS.md` (gerado pelo Next.js): a versão do Next aqui é mais nova que o seu treino. Consulte `node_modules/next/dist/docs/` antes de usar uma API do Next.

## Contexto
- Produto e escopo: `docs/03-prd.md` (R1 e R2) e `docs/01-problemas-e-oportunidades.md`.
- Arquitetura aprovada: `docs/05-arquitetura-r1.md` (ADR 001). Não troque stack sem um novo ADR.
- Stack: Next.js (App Router, TypeScript) como PWA na Vercel, Supabase (Postgres, Auth Google, RLS, Storage), API do Claude só no servidor.
- Interface em português do Brasil.

## Regras que não mudam
1. **Segredo nunca no repositório nem no navegador.** Segredos vêm de `src/lib/env.server.ts` (que importa `server-only`). Só variáveis `NEXT_PUBLIC_*` vão para o cliente, e nenhuma delas é segredo.
2. **A chave da Anthropic só é usada em route handlers ou server actions.** Toda saída da IA passa por um schema Zod antes de tocar o banco.
3. **Alergia é regra em código, nunca decisão do modelo.** Dicionário próprio de ingredientes; alérgeno da pessoa ou ingrediente desconhecido bloqueia a sugestão; industrializado que *pode* ter o alérgeno (`mayContain`) só avisa ("confira o rótulo"). A mesma função (`checkRecipe`) filtra antes do agente e valida depois.
4. **Toda tabela com dado de pessoa tem RLS ligado** com política por `auth.uid()`. O cliente admin (`src/lib/supabase/admin.ts`) ignora RLS e é só para tarefas de sistema (cron, cache de legendas do Instagram) e para excluir a conta da própria pessoa (`src/lib/account`, id vindo do JWT).
5. **Nada entra na despensa ou no livro sem confirmação da pessoa.**
6. Mudanças no banco vão como migration nova em `supabase/migrations/` (nunca editar uma migration já aplicada).

## Estrutura
- `src/lib/allergy/`: lista de alergias, dicionário e `checkRecipe` (a função única de checagem de alergia), com testes.
- `src/proxy.ts`: renova a sessão do Supabase e manda para `/login` quem não está logado (no Next 16, middleware se chama proxy).
- `src/lib/supabase/`: clientes do navegador, do servidor, do proxy e admin.
- `src/lib/import/`: importação de receita (link de site com JSON-LD, legenda do Instagram com cache, texto colado, print) e extração com Haiku 5.5. A IA nunca marca alergênico.
- `src/lib/recipes/`: leitura das receitas da pessoa.
- `src/lib/catalog/`: catálogo base (40 receitas de até 40 min, em código). Alergênico não é marcado à mão: sai do dicionário. O teste falha se um ingrediente não estiver no dicionário ou se a receita passar de 40 min. Salvar no livro copia a receita com `origin = 'catalogo'` e `catalog_slug`.
- `src/lib/pantry/`: despensa. Texto (0 crédito) e foto de itens/compra/cupom (1 crédito) lidos pelo Haiku 5.5 viram uma **proposta**; só grava no "Confirmar". Foto não é guardada. `match.ts` casa despensa ↔ ingrediente por regra (mesmo grupo do dicionário + nome contido; grupos largos como "folhas" não confundem alface com espinafre). Sal, açúcar, água, óleo/azeite e pimenta-do-reino contam como básicos.
- `src/lib/filters/`: filtros do catálogo e do livro (refeição, tempo, proteína, dieta, "usa o que tenho"), por regra, com o estado na URL.
- `src/lib/diet/`: vegetariana e vegana por regra, a partir do dicionário. É preferência: tira da sugestão, sem aviso vermelho.
- `src/lib/sites/`: busca em sites (fallback do `/hoje` quando nada seguro sobra). 1 busca web (Sonnet 5.5, `web_search` só nos sites de `config.ts`), links tirados dos resultados da ferramenta, leitura por JSON-LD no servidor e as mesmas regras do agente (`buildCandidates`). Sem JSON-LD, não entra. 2 créditos só se houver opção. Log em `site_search_events` (migration 0009).
- `src/lib/account/`: excluir conta (LGPD). Apaga o usuário em `auth.users` e o resto sai por cascata; toda tabela nova com dado de pessoa precisa de `on delete cascade`.
- `src/lib/agent/`: "O que cozinho hoje?" (`/hoje`). Regra monta candidatos (alergia via `checkRecipe`, dieta, não gosto, tempo, refeição, despensa) → Sonnet 5.5 escolhe até 3 e explica → `validate` reaplica a regra e descarta id fora da lista. "Usa/falta" vêm da regra. Sem crédito ou com erro, cai na sugestão por regra (`fallback`). Log em `suggestion_events` (migration 0008).

## Visual
- Visual v4 (decisão de 15/12/2026): tokens de cor e fonte em `src/app/globals.css`, classes compartilhadas em `src/components/ui.ts`. Use os tokens (`canvas`, `card`, `sage`, `line`, `ink`, `muted`, `primary`, `lime`, `danger`) em vez de cores soltas do Tailwind. Lima marca "tem em casa"; vermelho (`danger`) só para alergia e ações destrutivas. Só tema claro.

## Créditos de IA
- Toda chamada à IA em nome da pessoa confere `credits_left()` antes e chama `consume_credit(acao)` depois que a IA respondeu (migration 0004). Valores por ação ficam na função SQL.

## Comandos
- `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- `npm run dicionario:doc` regera `docs/07-dicionario-alergenicos.md` depois de mudar o dicionário (o teste falha se estiver desatualizado).
- O CI roda lint, typecheck, testes e build em todo PR.

## Como trabalhar
- Código por PR; docs podem ir direto na `main`.
- Avance passo a passo e espere validação da Aurea antes de mudar de etapa.
