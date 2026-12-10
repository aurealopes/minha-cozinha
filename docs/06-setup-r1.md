# Minha Cozinha | Setup do R1 e testes de risco

**Status:** ✅ concluído · 10 de dezembro de 2026
**Base:** [05 · Arquitetura do R1 (ADR 001)](05-arquitetura-r1.md), seção 7

Este guia é o passo a passo das contas e dos três testes de risco. Nenhuma chave vai para o repositório: elas ficam só no Supabase, no Google Cloud e nas variáveis da Vercel.

## 1. Contas (cerca de 20 minutos, nesta ordem)

### 1.1 Supabase
1. Em [supabase.com](https://supabase.com), crie o projeto `minha-cozinha` na região **South America (São Paulo)**. Guarde a senha do banco no seu gerenciador de senhas.
2. Em **SQL Editor**, cole e rode o conteúdo de `supabase/migrations/0001_heartbeat.sql`.
3. Em **Project Settings > API Keys**, anote a **Project URL**, a **publishable key** e a **secret key**. A secret key não vai para lugar nenhum além da Vercel.

### 1.2 Vercel
1. Em [vercel.com](https://vercel.com), importe o repositório `aurealopes/minha-cozinha` (o framework é detectado sozinho).
2. Antes do primeiro deploy, em **Environment Variables**, cadastre:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = publishable key
   - `SUPABASE_SECRET_KEY` = secret key
   - `CRON_SECRET` = um texto aleatório com 32 caracteres ou mais (dá para gerar em qualquer gerador de senha)
3. Faça o deploy e anote o domínio (ex.: `minha-cozinha-xxx.vercel.app`).

### 1.3 Google Cloud (login com Google)
1. Em [console.cloud.google.com](https://console.cloud.google.com), crie um projeto `Minha Cozinha`.
2. Em **Google Auth Platform**, configure a tela de consentimento: tipo **External**, nome do app e seu e-mail de suporte. Em **Audience**, adicione seu e-mail como **test user** (no modo teste, só quem está na lista consegue entrar).
3. Em **Clients > Create client**, escolha **Web application**:
   - **Authorized JavaScript origins:** `https://SEU-DOMINIO.vercel.app`
   - **Authorized redirect URIs:** `https://SEU-PROJETO.supabase.co/auth/v1/callback` (a URL exata aparece no Supabase, no passo seguinte)
4. Copie o **Client ID** e o **Client secret**.

### 1.5 Anthropic (chave da API, a partir do PR de importação)
1. Em [platform.claude.com](https://platform.claude.com), entre ou crie a conta e, em **Billing**, coloque créditos (US$ 5 a 10 bastam para o teste).
2. Em **Limits** (ou **Spend limits**), defina um teto mensal (sugestão: US$ 20). É a trava global do R09.
3. Em **API Keys > Create Key**, crie `minha-cozinha-vercel` e copie a chave (ela só aparece uma vez).
4. Na Vercel: **Settings > Environment Variables > Add**, nome `ANTHROPIC_API_KEY`, ambiente **Production**, marcada como **Sensitive**. Não é `NEXT_PUBLIC_`.
5. **Deployments**, no último deploy de produção: **⋯ > Redeploy**. Sem redeploy a variável não vale.

### 1.4 Ligar o Google no Supabase
1. **Authentication > Sign In / Providers > Google:** ative e cole o Client ID e o Client secret.
2. **Authentication > URL Configuration:**
   - **Site URL:** `https://SEU-DOMINIO.vercel.app`
   - **Redirect URLs:** `https://SEU-DOMINIO.vercel.app/**` e `http://localhost:3000/**`

Pronto: abra o domínio no computador e entre com Google para conferir.

## 2. Testes de risco

### Teste 1: login Google na PWA instalada no iPhone
1. No iPhone, abra o domínio no **Safari**, toque em Compartilhar > **Adicionar à Tela de Início**.
2. Abra o app **pelo ícone** (não pelo Safari) e entre com Google.
3. Depois do login, vá em **Diagnóstico de login e PWA** e confira "Logada: sim" e "Aberto como app instalado: sim".
4. Feche o app de verdade (arraste para cima no seletor de apps), espere um minuto e abra de novo pelo ícone.
5. Mande um print do Diagnóstico nos dois momentos e conte o que aconteceu no meio (se abriu o Safari, se voltou para o app, se pediu login de novo).

**Passa se:** loga sem sair do app (ou sai e volta sozinho) e continua logada depois de reabrir.
**Reteste 1b (o caso que falta):** dentro do app aberto pelo ícone, toque em **Sair** e depois em **Entrar com Google**, sem passar pelo Safari. Anote se o Google abre dentro do app ou no Safari, se volta sozinho para o app e se o Diagnóstico mostra "Logada: sim" e "app instalado: sim". Esse é o caminho de quem instala antes de logar ou quando a sessão expira.

**Se falhar:** plano B é login por código de 6 dígitos no e-mail, que não sai do app. Muda o R01, então depende da sua aprovação.

### Teste 2: legenda do Instagram
1. Separe uns 20 links de receitas no Instagram: posts e reels, de perfis diferentes (grandes e pequenos).
2. Entre no app (pode ser no computador), abra **Teste de leitura do Instagram**, cole os links e rode.
3. Mande o resultado (o percentual e o JSON do fim da página).

**Critério do ADR:** abaixo de ~60% de leitura, o print do post vira o caminho principal no iOS.
O teste roda no servidor da Vercel de propósito: é o IP de produção que o Instagram vai bloquear ou não.

### Teste 3: pausa do Supabase
Não dá para testar sem esperar 7 dias parada, e a regra é [documentada](https://supabase.com/docs/guides/platform/free-project-pausing). Por isso a mitigação já vai pronta: um **Schedule** da Vercel chama `/api/cron/keepalive` uma vez por dia (`vercel.json`), e a rota grava na tabela `heartbeat`. (Os Cron Jobs da Vercel viraram legado; Schedules têm botão de rodar e histórico.)

**Conferir uma vez:**
1. No Supabase, **SQL Editor**: rode `supabase/migrations/0002_heartbeat_grants.sql`.
2. Na Vercel, **Schedules > supabase-keepalive > Run Schedule**.
3. No Supabase, **Table Editor > heartbeat** deve ter uma linha com a hora atual.
4. Se não aparecer: na Vercel, **Logs**, filtre por `keepalive` e veja a linha `[keepalive] ...`, que diz em qual etapa falhou (variável, autorização ou banco).

## Resultados

| Teste | Data | Resultado | Decisão |
|---|---|---|---|
| 1. Login na PWA do iPhone | 09/12 | **Passou.** iPhone com iOS 18.7. (a) Logou no Safari e instalou: o app já veio logado (o iOS copia a sessão na instalação) e continuou logado depois de fechar e reabrir. (b) Reteste: Sair e Entrar com Google de dentro do app instalado; o login concluiu e o app voltou com "Logada: sim" e "app instalado: sim". | Google segue como login do R01. Plano B (código por e-mail) não é necessário. |
| 2. Legenda do Instagram | 10/12 | **Passou: 20 de 20 (100%).** Rodado no servidor da Vercel. `og:description` leu todas as 20 (com UA de navegador e de crawler, 150 a 600 ms). O `embed` leu só as 3 primeiras e depois passou a redirecionar para login. Legendas de 117 a 2.143 caracteres, sem sinal de corte (nas 3 em que o embed funcionou, o tamanho bate). | A leitura pelo link continua como caminho principal, também no iOS. Colar a legenda ou mandar print continua como plano B. Ver ressalvas abaixo. |
| 3. Keep-alive do Supabase | 10/12 | **Passou.** Migrado de Cron Jobs (legado) para Vercel Schedules (PR 3), com grant para `service_role` na `heartbeat`. A primeira execução falhou com `Invalid API key` porque a `SUPABASE_SECRET_KEY` estava errada na Vercel. Depois de corrigir a chave e fazer redeploy, a rota devolveu 200 às 23:23 (horário de Brasília). | Schedule diário às 12:00 UTC mantém o projeto ativo. |

### Ressalvas do teste 2
- **Amostra pequena e de uma vez só.** O embed começou a pedir login depois de 3 acessos, o que indica limite por IP. O `og:description` pode sofrer o mesmo com mais volume, e os IPs da Vercel mudam. Por isso: uma requisição por importação, cache por código do post e registro da taxa de falha para acompanhar.
- **Legenda não é receita completa.** Algumas legendas trazem só a chamada ("Virou minha sobremesa favorita!") ou mandam ver a receita nos comentários. A importação tem que detectar quando faltam ingredientes ou o modo de preparo e cair na revisão manual ou no print, como o R03 já prevê.
- **Uso de dados públicos do Instagram.** Ler os metadados públicos de um post que a própria pessoa escolheu salvar é baixo risco no volume de um teste, mas não é uma API oficial e pode parar de funcionar sem aviso. Por isso o plano B fica no produto, não só no documento.

## Lições do setup
- Variável de ambiente errada na Vercel só aparece em tempo de execução: depois de mudar uma, sempre faça redeploy e teste a rota.
- As variáveis estão só em **Production**, por isso o deploy de preview dos PRs falha. Não bloqueia; para ter preview, marque também **Preview** e inclua o domínio de preview nas Redirect URLs do Supabase.
- O código dos testes (`src/app/diagnostico/` e `src/lib/spikes/`) saiu no PR de importação; a leitura do Instagram agora vive em `src/lib/import/`.

