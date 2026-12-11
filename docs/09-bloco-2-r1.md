# Minha Cozinha | Bloco 2 do R1: catálogo, despensa, agente e excluir conta

**Status:** ✅ código mergeado · 11 de dezembro de 2026 · demo em 16/12
**Base:** [03 · PRD](03-prd.md) · [05 · Arquitetura](05-arquitetura-r1.md) · [08 · Fluxo 1](08-fluxo-1-r1.md)

## Entregas

| PR | O que entrou | Migration |
|---|---|---|
| #7 | Catálogo base: 40 receitas de até 40 min, escritas em código. O alergênico sai do dicionário, nunca é marcado à mão. Vegetariana e vegana são definidas por regra. "Salvar no livro" copia a receita. | 0006 |
| #8 | Filtros no catálogo e no livro: refeição, tempo (15/20/30/40/+40), proteína (frango, carne, peixe, ovo, whey, só vegetal) e dieta. O catálogo esconde o que tem alérgeno ("Mostrar mesmo assim"). Whey: leite bloqueia; lactose, glúten e soja dão "confira o rótulo". | — |
| #9 | Despensa: texto (0 crédito) e foto de itens, compra ou cupom (1 crédito). A leitura vira uma proposta e só grava no "Confirmar". A foto não é guardada. O casamento despensa ↔ ingrediente é por regra. Novo filtro "Usa o que tenho". | 0007 |
| #10 | O prompt do cupom passou a entender abreviações (MAC, FEIJ, QJ…). | — |
| #11 | "O que cozinho hoje?" (/hoje): a regra filtra os candidatos (alergia, dieta, não gosto, tempo, refeição, despensa). O Sonnet 5.5 escolhe 3 e explica. Um validador reaplica a regra. Sem crédito, ou se a IA falhar, a sugestão sai pela regra. | 0008 |
| #12 | Excluir conta (LGPD): tela explicando o que é apagado, confirmação por EXCLUIR, e os dados apagados em cascata. | — |

## Decisões tomadas no caminho

- **Busca em sites (fallback):** fica para depois da demo. O agente usa só o livro e o catálogo. Quando não há opção segura, mostra um aviso.
- **Filtros:**
  - não há filtro doce/salgado;
  - o livro não filtra por refeição, porque a receita importada não tem esse dado.
- **Agente:**
  - "Usa" e "Falta" vêm da regra, não do modelo;
  - a IA não recebe dado de saúde, só os candidatos já filtrados;
  - cobra 1 crédito só quando a IA responde.
- **Excluir conta:**
  - a permissão no Google e os registros técnicos dos serviços ficam fora, e a tela diz isso;
  - quem voltar com o mesmo Google começa do zero.

## Testes em produção (11/12, iPhone)

Testado e OK:
- filtros;
- despensa por texto e cupom, com abreviações;
- agente: opções, alergia, "Mostrar outras" e "Quero esta".

Ainda falta testar:
- excluir conta, com uma conta Google de teste;
- fotos reais de despensa.

## Backlog

Ideias registradas na seção "Backlog de evolução" do [PRD](03-prd.md):
- tempo por utensílio;
- substituição de ingredientes;
- conversor de medidas;
- calorias por receita;
- importar receita de caderno;
- comprar o que falta.
