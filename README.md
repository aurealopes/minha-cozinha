# 🥗 Minha Cozinha

Planejamento alimentar com o que você tem em casa: um plano de refeições editável, um livro de receitas digital e um agente com IA que conecta os dois à sua despensa.

Case de ponta a ponta, do discovery ao produto, construído com IA. Parte da ideia base e de parte da pesquisa de um [projeto original de 2021](https://aurealopes.notion.site/Minha-Cozinha-4355b686b1fc47ed833cb706725863bc) (curso de UX Design da Awari), refeito do zero em funcionalidades e visual.

## O problema

Quem segue um plano alimentar recebe um cardápio que não conversa com o que tem na geladeira, e as receitas que quer fazer ficam espalhadas entre Instagram, sites e anotações. O resultado é compra extra, desperdício ou abandono do plano.

## A oportunidade

Um agente de planejamento de refeições que consulta o plano, o livro de receitas e a despensa, e recomenda uma receita salva, uma troca que respeita as restrições ou outra refeição com o que tem em casa, sempre explicando o porquê.

## Documentação

| Etapa | Documento | Status |
|---|---|---|
| 01 | [Problemas & Oportunidades](docs/01-problemas-e-oportunidades.md) | ✅ v3.1 |
| 02 | [Desk Research e Benchmarking](docs/02-desk-research.md) | ✅ + complemento v2 |
| 03 | [PRD do MVP](docs/03-prd.md) | 🟡 v0.6 em validação (R1/R2) |
| 04 | [Modelagem da solução](docs/04-modelagem-da-solucao.md) | 🟡 v0.6 em validação (fluxo do R1) |
| 05 | [Arquitetura do R1 (ADR 001)](docs/05-arquitetura-r1.md) | ✅ aprovada |
| 06 | [Setup do R1 e testes de risco](docs/06-setup-r1.md) | 🟡 em andamento |

## Rodando localmente

Precisa de Node 22 e de um projeto no Supabase (passo a passo em [docs/06](docs/06-setup-r1.md)).

```bash
npm install
cp .env.example .env.local   # preencha com as chaves do seu Supabase
npm run dev                  # http://localhost:3000
```

Stack: Next.js (App Router) como PWA, Supabase e API do Claude. Regras de código em [CLAUDE.md](CLAUDE.md).

## Autora

Aurea Lopes · Product Designer
