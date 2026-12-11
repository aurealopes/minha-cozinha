# Minha Cozinha | Fluxo 1 do R1: restrições → importar → livro

**Status:** ✅ concluído e testado em produção · 10 de dezembro de 2026
**Base:** [03 · PRD (R02, R03, R04, R09)](03-prd.md) · [05 · Arquitetura](05-arquitetura-r1.md) · [07 · Dicionário](07-dicionario-alergenicos.md)

## Entregas

| PR | O que entrou | Migration |
|---|---|---|
| #4 | Alergias com confirmação explícita (lista fechada de 11 + texto livre checado só pelo nome), preferências ("não gosto de", vegetariana ou vegana), edição em Perfil, dicionário próprio e `checkRecipe` com testes | 0003 |
| #5 | Importar por link de site (JSON-LD primeiro), link do Instagram (cache + 1 leitura do og:description), texto colado e print; extração com Haiku 5.5; créditos (20/dia); revisão antes de salvar | 0004 |
| #6 | Livro com busca, editar e excluir; "confira o rótulo" por alergênico, sem bloquear | 0005 |

## Decisões tomadas no caminho

- Lista fechada de alergias: leite, lactose, ovo, trigo e glúten, soja, amendoim, castanhas e nozes, peixe, crustáceos, gergelim, mostarda.
- Alergia fora da lista entra como texto livre, conferida só pelo nome do ingrediente, e a interface diz isso.
- Ingrediente desconhecido só bloqueia a sugestão de quem tem alguma alergia.
- Industrializado que *pode* ter o alergênico da pessoa conforme a marca mostra "confira o rótulo" (amarelo) e não bloqueia a sugestão. Alérgeno certo e desconhecido bloqueiam (vermelho).
- O aviso de alergia é calculado na leitura, nunca gravado: mudar as restrições atualiza todas as receitas.
- Print do post: a imagem vai para a IA e não é guardada.
- Compartilhamento direto do Android ficou fora (sem aparelho para testar).

## Testes em produção (10/12, iPhone)

Onboarding e edição de restrições; importação pelos 4 caminhos (Instagram, TudoGostoso, texto, print); livro, edição e exclusão.

## Pendências conhecidas

- Excluir conta (LGPD) antes do teste com pessoas.
- Rascunho da importação não é salvo: fechar o app na revisão perde a leitura (e o crédito).
- Chave da Anthropic expira em 09/01/2027.
- Manutenção do Supabase em 15/12, 11:15–12:15.
