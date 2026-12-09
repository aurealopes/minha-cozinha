# Minha Cozinha | Modelagem da solução

**Versão 0.6 · Fallback de legenda e fontes da busca · 9 de dezembro de 2026**

Base: [03 · PRD do MVP (v0.6)](03-prd.md) · [05 · Arquitetura do R1](05-arquitetura-r1.md)

> **O que mudou em relação à v0.5:** a importação do Instagram ganha o fallback de colar a legenda ou mandar um print quando o link não basta, e o compartilhamento direto fica só no Android no R1. As fontes da busca em sites foram definidas na arquitetura.
>
> **v0.5 em relação à v0.4:** entra o **catálogo base** (30 a 50 receitas de até 40 min), que o agente consulta junto com o livro. A importação ganha o **compartilhamento direto do Instagram**. A busca em sites passa a ser só fallback, quando nada do livro nem do catálogo serve. O catálogo base já existia na v0.3 e foi retomado aqui.
>
> **v0.4 em relação à v0.3:** o fluxo foi recortado para o **R1**. Saem o onboarding de perfil, o cálculo da meta e o plano de 7 dias, que passam para o R2. O agente passa a cruzar o livro de receitas com a despensa e, quando nada serve, busca receitas existentes em sites. As restrições vêm logo depois do login, com confirmação explícita para alergia. O fluxo da v0.3 (com plano alimentar) está no histórico do Git e será a base da modelagem do R2.

## Legenda

- **Roxo:** etapas em que a IA atua (leitura da despensa, extração de receitas, agente, busca em sites).
- **Vermelho:** segurança e regras determinísticas (alergias, aviso na receita, filtro, validador).
- **Cinza tracejado:** R2.

## Fluxo do R1

```mermaid
flowchart LR
  start(["Abre a PWA"]) --> hasAccount{"Tem conta?"}
  hasAccount -->|"Sim"| home
  hasAccount -->|"Não"| login["Login com Google"]
  login --> allergy["Alergias e intolerâncias: lista + 'não tenho'"]
  allergy --> allergyConfirm["Confirma a lista: 'nunca vamos sugerir receitas com...'"]
  allergyConfirm --> prefs["Preferências: o que não gosta, tipo de dieta (opcional)"]
  prefs --> home

  home["Home: O que cozinho hoje?"]
  home --> catalog
  home --> book
  home --> pantry
  home --> ask

  subgraph pantryFlow ["Despensa"]
    pantry["Despensa: Tenho / Acabou"]
    pantry --> pIn{"Como informa?"}
    pIn -->|"Foto"| pPhoto["IA reconhece itens da foto"]
    pIn -->|"Texto livre"| pText["IA interpreta: acabou o leite, comprei frango"]
    pPhoto --> pConfirm["Pessoa confirma ou corrige"]
    pText --> pConfirm
  end

  subgraph catalogFlow ["Catálogo base"]
    catalog["Catálogo base: 30 a 50 receitas de até 40 min, alergênicos marcados"]
    catalog --> catalogSave["Salvar no livro"]
  end
  catalogSave --> saved

  subgraph bookFlow ["Livro de receitas"]
    book["Livro"] --> src{"Origem"}
    src -->|"Compartilhar do Instagram (Android)"| extract
    src -->|"Link de site"| extract["IA extrai ingredientes, quantidades, preparo, tempo, porções"]
    src -->|"Link do Instagram: legenda"| extract
    src -->|"Legenda colada ou print do post"| extract
    extract --> ok{"Extraiu?"}
    ok -->|"Não"| manual["Completa à mão com o que veio"]
    ok -->|"Sim"| review["Pessoa revisa e salva; crédito da fonte"]
    manual --> review
    review --> allergen{"Tem alérgeno da pessoa ou ingrediente desconhecido?"}
    allergen -->|"Sim"| warn["Salva com aviso visível na receita; nunca vira sugestão"]
    allergen -->|"Não"| saved["Salva no livro"]
  end

  subgraph suggestFlow ["Sugestão do agente"]
    ask["Pede sugestão: refeição + tempo disponível (padrão 40 min)"]
    ask --> filter["Filtro determinístico: alergias e tempo, sobre livro + catálogo"]
    filter --> agent["Agente cruza livro + catálogo com a despensa, priorizando o livro"]
    agent --> hasMatch{"Algo do livro ou do catálogo serve?"}
    hasMatch -->|"Sim"| opts["Até 3 opções com motivo: o que usa da despensa, o que falta"]
    hasMatch -->|"Não"| web["Fallback: busca receitas existentes em sites"]
    web --> webExtract["Extrai e passa pelo mesmo filtro"]
    webExtract --> opts
    opts --> validator{"Validador: reaplica alergias"}
    validator -->|"Reprova tudo"| none["Avisa que não achou opção segura"]
    validator -->|"Ok"| decide{"Pessoa escolhe?"}
    decide -->|"Sim"| cook["Abre a receita: aviso de alergia se houver"]
    decide -->|"Não"| ask
    cook --> savePrompt["Se veio da web: salvar no livro?"]
    cook --> used["Marcar o que usou da despensa (opcional)"]
  end

  home -.->|"R2"| plan["Plano alimentar com travas"]
  plan -.-> shopping["Lista de compras"]
  shopping -.-> sub["Assinatura"]

  classDef ia fill:#EDE7FB,stroke:#7C5CD6
  classDef rule fill:#FDECEC,stroke:#D64545
  classDef r2 fill:#F2F2F2,stroke:#999999,stroke-dasharray:4
  class pPhoto,pText,extract,agent,web,webExtract,opts ia
  class catalog,allergy,allergyConfirm,allergen,warn,filter,validator,none rule
  class plan,shopping,sub r2
```

## Decisões desta versão

| # | Decisão | Motivo |
|---|---|---|
| 1 | Login com Google logo no início, seguido das alergias com confirmação explícita. | Salvar receitas exige conta e o R1 gira em torno do livro. Evita guardar dado de saúde no navegador antes da conta. |
| 2 | Alergia é regra: filtro determinístico antes do agente, validador depois e aviso visível na receita salva. Preferência é opcional e só orienta a sugestão. | Alergia é risco real; preferência não. |
| 3 | Receita com alérgeno ou ingrediente desconhecido pode ser salva, mas nunca vira sugestão. | A pessoa pode cozinhar para outras pessoas. Mantida da v0.3. |
| 4 | O critério do agente é tempo disponível (40 min por padrão), o que tem na despensa e o que falta. | Sem plano, não há meta calórica para manter. |
| 5 | ~~Quando nada do livro serve, o agente busca receitas em sites; sem catálogo base.~~ **Revista na v0.5:** o agente consulta livro e catálogo base; a busca em sites (mesma extração e filtros) é só fallback. | Com o livro vazio no primeiro acesso, o agente não teria o que sugerir, e a busca em sites era cara e arriscada demais para o caminho principal. |
| 6 | Foto da despensa é de itens ou da compra, sempre com confirmação. Texto livre segue igual. | Esforço mínimo com reconhecimento mais confiável. |
| 7 | Se o validador reprovar tudo, o app avisa que não achou opção segura. | Nunca mostrar opção duvidosa. |
| 8 | Limite diário de uso de IA por pessoa. | Custo controlado no teste. |
| 9 | *(v0.5)* Catálogo base escrito pelo projeto ou de base aberta, sem copiar texto ou foto de sites, com alergênicos marcados na curadoria. | Direito autoral e segurança: o alergênico do catálogo não depende de extração por IA. |
| 10 | *(v0.5)* Instagram entra por compartilhamento direto ou link colado, os dois pelo mesmo caminho de extração. | No iOS, a PWA não recebe compartilhamento; o link colado é o caminho garantido. |
| 11 | *(v0.6)* Se a legenda não puder ser lida pelo link, a pessoa cola a legenda ou manda um print, que segue para a mesma extração. | Ler a legenda pelo link não é garantido. |

## Decisões abertas

- O catálogo base vem de uma base aberta ou é escrito do zero com IA?
- Marcar o que usou da despensa depois de cozinhar fica no R1 como opcional ou sai?

## Histórico de versões

- **v0.1:** primeiro fluxo do caminho P0 (PRD v0.2).
- **v0.2:** inclusão dos ramos P1 e revisão de sobras reclassificada como P1.
- **v0.3:** fluxo refeito para a nova direção (PRD v0.3): onboarding com meta, plano de 7 dias, livro de receitas, despensa por texto e agente.
- **v0.4:** recorte para o R1 (PRD v0.4): login, alergias, livro, despensa por foto e texto e agente com busca em sites. Plano alimentar, lista de compras e assinatura ficam para o R2.
- **v0.5:** catálogo base retomado no R1, compartilhamento direto do Instagram e busca em sites só como fallback.
- **v0.6:** fallback de legenda colada ou print na importação e fontes da busca definidas (ADR 001).
