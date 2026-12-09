# Minha Cozinha: Problemas & Oportunidades

**Versão 3.1 · 9 de dezembro de 2026**

> **Mudança de direção (v2).** A v1 focava em sugerir receitas com o que a pessoa tem em casa. A v2 conecta a despensa a um **plano alimentar** e a um **livro de receitas digital**, coordenados por um **agente de planejamento de refeições**. A v1 está no histórico do Git.

> **Divisão em releases (v3).** A entrega foi dividida em duas releases. O **R1** traz login, alergias como risco real, livro de receitas, despensa por foto e texto e o agente que sugere o que cozinhar com o que tem em casa. O **R2** traz o plano alimentar com as travas, a lista de compras inteligente e a assinatura. Detalhes no [PRD v0.5](03-prd.md).

> **Catálogo base (v3.1).** A ideia de depender só de receitas existentes em sites foi revista. O R1 tem um catálogo base pequeno (30 a 50 receitas de até 40 min, sem copiar texto ou foto de terceiros) para a pessoa ter o que usar desde o primeiro acesso. A busca em sites fica como fallback.

## Nome da iniciativa
Minha Cozinha: planejamento alimentar com o que tenho em casa

## Descrição
Um app que transforma o objetivo alimentar da pessoa em um plano de refeições editável, que ela consegue cumprir com as receitas que já salvou e os ingredientes que já tem em casa.

## Público
Pessoas adultas que têm um objetivo de corpo (emagrecer, manter ou ganhar massa), cozinham em casa e precisam seguir um plano alimentar sem gastar tempo e dinheiro à toa.

## Problema
- Quem segue um plano alimentar recebe um cardápio que não conversa com o que tem na geladeira. O resultado é compra extra, desperdício ou abandono do plano.
- As receitas que a pessoa quer fazer ficam espalhadas entre Instagram, sites e anotações. Na hora de cozinhar, ela não encontra.
- Planos rígidos quebram no primeiro imprevisto. A pessoa não sabe como trocar uma refeição sem sair da meta.

## Objetivo do negócio/produto
- Ajude a pessoa a seguir o plano alimentar cozinhando em casa
- Reúna em um só lugar as receitas que ela já salvou
- Reduza o desperdício e as compras desnecessárias
- Crie um hábito de uso recorrente, com várias refeições por semana
- Gere receita com um modelo freemium *(R2)*: livro de receitas e sugestão do dia grátis; planejamento semanal e lista de compras inteligente na assinatura

## Premissas e princípios
- **Premissa:** A pessoa quer um plano pronto, mas precisa poder editar
- **Premissa:** Durante a semana, ela tem no máximo uns 40 min para cozinhar
- **Premissa:** Ela já salva receitas no Instagram e em sites, mas não volta a elas
- **Premissa:** Ela não vai cadastrar a despensa manualmente nem manter isso atualizado *(confirmada no desk research)*
- **Princípio:** O plano se adapta à rotina, não o contrário
- **Princípio:** Viável agora > receita perfeita
- **Princípio:** A IA sugere e explica, a pessoa decide
- **Princípio:** Segurança antes de resultado: nada de metas agressivas

## Restrições e pontos de atenção
- **Regulação:** a prescrição dietética é atividade privativa do nutricionista (Lei 8.234/1991). O app calcula uma estimativa orientativa, deixa isso claro e permite importar o plano de um nutricionista
- **Segurança:** sem planos para menores de 18 anos, piso mínimo de calorias e sem metas agressivas de déficit
- **Restrições alimentares:** alergia e intolerância como regra fixa, não como sugestão para a IA
- **LGPD:** peso, objetivo e restrições são dados de saúde
- **Concorrência:** apps de dieta e contagem de calorias (MyFitnessPal, FatSecret, Lifesum, Alimente-se, Vitamenu), apps de receitas e IAs genéricas
- **Importação de receitas:** os sites mudam de formato, receita só em vídeo exige transcrição, e o compartilhamento direto do Instagram para uma PWA não funciona no iOS
- **Direito autoral:** o catálogo base não pode copiar texto nem foto de sites
- **Custo de IA** por uso, que pesa num modelo freemium

## Como a IA pode ajudar?
- **Agente de planejamento de refeições:** consulta despensa, livro de receitas e plano, e recomenda uma receita salva, uma troca que respeita as restrições ou outra refeição com o que tem em casa, explicando o porquê
- **Importação de receitas:** a IA extrai ingredientes, modo de preparo e porções de links de sites e legendas do Instagram
- **Estimativa nutricional** das receitas importadas, para encaixá-las no plano *(R2)*
- **Ajuste do plano** *(R2)*: troca uma refeição por outra equivalente quando a pessoa não tem um ingrediente ou não quer aquele prato
- **Despensa por foto ou texto:** foto dos itens ou da compra, ou frases como "acabou o leite, comprei frango", sempre com confirmação *(voz fica fora por enquanto)*
- **Curadoria do catálogo base:** a IA ajuda a escrever e normalizar receitas rápidas, com tempo e alergênicos marcados e revisão humana
- **Busca de receitas existentes** em sites como fallback, quando nada do livro nem do catálogo serve

---
Base: [case original de 2021](https://aurealopes.notion.site/Minha-Cozinha-4355b686b1fc47ed833cb706725863bc) (curso de UX da Awari)
