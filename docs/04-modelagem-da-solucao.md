# Minha Cozinha | Modelagem da solução

**Versão 0.3 · Fluxo do MVP para a nova direção · 7 de dezembro de 2026**

Base: [03 · PRD do MVP (v0.3)](03-prd.md)

> **O que mudou em relação à v0.2:** o fluxo deixou de partir da captura da despensa e da busca em sites. Agora ele parte do onboarding com perfil e meta, gera um plano de 7 dias e conecta plano, livro de receitas e despensa por meio do agente de planejamento. A v0.2 está no histórico do Git.

## Legenda

- **Roxo:** etapas em que a IA atua (extração de receitas, estimativa nutricional, agente, interpretação da despensa).
- **Vermelho:** travas de segurança e regras determinísticas (idade, condição clínica, restrições, cálculo da meta, validador).
- **Cinza tracejado:** P1, fora do recorte P0 do MVP.

## Fluxo

```mermaid
flowchart LR
  start(["Abre o link da PWA"]) --> hasAccount{"Já tem conta?"}
  hasAccount -->|"Sim"| today
  hasAccount -->|"Não"| age

  subgraph onboarding ["1. Onboarding e plano"]
    age{"Tem 18 anos ou mais?"}
    age -->|"Não"| minorBlock["Sem plano; orienta procurar profissional"]
    age -->|"Sim"| clinical{"Condição clínica, gestação ou lactação?"}
    clinical -->|"Sim"| clinicalBlock["Sem plano calculado; orienta procurar profissional"]
    clinical -.->|"P1"| nutriImport
    clinical -->|"Não"| bodyData["Dados: sexo, peso, altura, nível de atividade"]
    bodyData --> goal["Objetivo: emagrecer, manter, ganhar massa"]
    goal --> diet["Tipo de dieta"]
    diet --> restrictions["Restrições: preferência, intolerância, alergia"]
    restrictions --> calc["Calcula meta: Mifflin-St Jeor, déficit até 500 ou superávit até 300, piso mínimo"]
    calc --> goalScreen["Mostra meta como estimativa orientativa, com aviso"]
    goalScreen --> planGen["Gera plano de 7 dias: livro + catálogo base, filtrado por restrições, total do dia em ±10%"]
    goalScreen -.->|"P1: usar plano do nutricionista"| nutriImport["Importa plano do nutricionista; IA estrutura"]
    nutriImport -.-> login
    planGen --> login["Login com Google para salvar; preserva os dados do onboarding"]
  end

  login --> today

  subgraph todayFlow ["2. Hoje e agente"]
    today["Hoje: refeições do dia com kcal e tempo"]
    today --> missing{"Falta ingrediente ou quer trocar?"}
    missing -->|"Não"| recipeView["Abre a receita e cozinha"]
    recipeView -.->|"P1"| markDone["Marca como feita"]
    missing -->|"Sim"| ruleFilter["Filtra candidatos pelas restrições: regra determinística"]
    ruleFilter --> agent["Agente consulta plano, livro e despensa"]
    agent --> action["Recomenda: a) receita salva, b) troca, c) outra refeição com o que tem; com motivo"]
    action --> validator{"Validador: restrições ok e meta em ±10%?"}
    validator -->|"Não"| noOption["Descarta; mantém a refeição original e avisa"]
    validator -->|"Sim"| decide{"Pessoa aceita?"}
    decide -->|"Sim"| planUpdate["Plano atualizado"]
    decide -->|"Não"| keep["Mantém a refeição original"]
  end

  today --> planView
  today --> book
  today --> pantry

  subgraph planEdit ["3. Plano da semana"]
    planView["Plano de 7 dias"]
    planView --> planAction{"Ação na refeição"}
    planAction -->|"Fixar"| pinned["Refeição fixada"]
    planAction -->|"Remover"| removed["Refeição removida; total do dia recalculado"]
    planAction -->|"Trocar"| ruleFilter
    planView -.->|"P1"| shopping["Lista de compras: plano menos despensa"]
  end

  subgraph bookFlow ["4. Livro de receitas"]
    book["Livro de receitas"]
    book --> source{"Origem"}
    source -->|"Link de site"| extract["IA extrai título, ingredientes, quantidades, preparo, porções e tempo"]
    source -->|"Link do Instagram: legenda"| extract
    source -->|"Digitação manual"| review
    extract --> extractOk{"Extração ok?"}
    extractOk -->|"Falhou"| manualPrefill["Digitação manual com o que já foi extraído"]
    manualPrefill --> review
    extractOk -->|"Sim"| review["Pessoa revisa e salva; crédito e link da fonte"]
    review --> nutrition["Estimativa nutricional por porção, Tabela TACO; parcial se houver ingrediente desconhecido"]
    nutrition --> conflict{"Conflita com restrição?"}
    conflict -->|"Sim"| saveOnly["Salva, mas nunca entra como sugestão"]
    conflict -->|"Não"| fitPlan{"Agente oferece encaixar no plano; aceita?"}
    fitPlan -->|"Sim"| validator
    fitPlan -->|"Não"| savedBook["Fica no livro"]
    book -.->|"P1"| favorites["Favoritos"]
  end

  subgraph pantryFlow ["5. Despensa"]
    pantry["Despensa: Tenho ou Acabou"]
    pantry --> pantryText["Texto livre: acabou o leite, comprei frango"]
    pantry -.->|"P1"| pantryVoice["Ditado por voz"]
    pantryVoice -.-> pantryParse
    pantryText --> pantryParse["IA interpreta os itens"]
    pantryParse --> pantryConfirm["Pessoa confirma; despensa atualizada"]
  end

  classDef ia fill:#EDE7FB,stroke:#7C5CD6
  classDef rule fill:#FDECEC,stroke:#D64545
  classDef p1 fill:#F2F2F2,stroke:#999999,stroke-dasharray:4
  class extract,nutrition,agent,action,pantryParse ia
  class age,clinical,minorBlock,clinicalBlock,restrictions,calc,goalScreen,ruleFilter,validator,conflict,saveOnly rule
  class nutriImport,markDone,shopping,favorites,pantryVoice p1
```

## Decisões desta versão

| # | Decisão | Motivo |
|---|---|---|
| 1 | Menores de 18 anos e pessoas com condição clínica, gestação ou lactação não recebem plano calculado e são orientadas a procurar um profissional. Na P1, podem importar o plano do nutricionista. | Travas de segurança do PRD (R02 e seção de segurança). |
| 2 | Receita do livro que conflita com uma restrição pode ser salva, mas nunca entra como sugestão no plano nem no agente. | A pessoa pode cozinhar para outras pessoas; a regra (R10) vale para sugestões. |
| 3 | Se o validador reprovar todas as opções do agente, a refeição original é mantida e a pessoa é avisada. | O PRD não cobre esse caso; manter o plano é o caminho mais seguro. |
| 4 | Login logo depois do plano gerado. Os dados do onboarding ficam guardados localmente até a pessoa entrar e são preservados na conta. | Segue o R01. Como são dados de saúde, o armazenamento local precisa de atenção na construção (LGPD). |
| 5 | A troca de refeição no plano da semana e o encaixe de uma receita nova reaproveitam o mesmo caminho do agente e do validador. | Um único ponto de validação para qualquer sugestão, como pede o PRD. |

## Decisões abertas

- Pessoas bloqueadas por condição clínica ainda podem usar o livro de receitas e a despensa?

## Histórico de versões

- **v0.1:** primeiro fluxo do caminho P0 (PRD v0.2).
- **v0.2:** inclusão dos ramos P1 (aproveitamento e conversa na receita) e revisão de sobras reclassificada como P1.
- **v0.3:** fluxo refeito para a nova direção (PRD v0.3): onboarding com meta, plano de 7 dias, livro de receitas, despensa por texto e agente de planejamento.
