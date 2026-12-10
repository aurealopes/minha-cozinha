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
3. **Alergia é regra em código, nunca decisão do modelo.** Dicionário próprio de ingredientes; ingrediente desconhecido bloqueia a sugestão. A mesma função filtra antes do agente e valida depois.
4. **Toda tabela com dado de pessoa tem RLS ligado** com política por `auth.uid()`. O cliente admin (`src/lib/supabase/admin.ts`) ignora RLS e é só para tarefas de sistema (cron).
5. **Nada entra na despensa ou no livro sem confirmação da pessoa.**
6. Mudanças no banco vão como migration nova em `supabase/migrations/` (nunca editar uma migration já aplicada).

## Estrutura
- `src/lib/allergy/`: lista de alergias, dicionário e `checkRecipe` (a função única de checagem de alergia), com testes.
- `src/proxy.ts`: renova a sessão do Supabase e manda para `/login` quem não está logado (no Next 16, middleware se chama proxy).
- `src/lib/supabase/`: clientes do navegador, do servidor, do proxy e admin.
- `src/app/diagnostico/`: telas dos testes de risco do setup (login na PWA e Instagram). Descartáveis.
- `src/lib/spikes/`: código de experimento. Não reaproveitar em produção sem revisar.

## Comandos
- `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- `npm run dicionario:doc` regera `docs/07-dicionario-alergenicos.md` depois de mudar o dicionário (o teste falha se estiver desatualizado).
- O CI roda lint, typecheck, testes e build em todo PR.

## Como trabalhar
- Código por PR; docs podem ir direto na `main`.
- Avance passo a passo e espere validação da Aurea antes de mudar de etapa.
