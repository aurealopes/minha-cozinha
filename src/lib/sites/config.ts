// Sites da busca de fallback (ADR 001, seção 4). Só sites brasileiros que
// publicam a receita em JSON-LD. Para trocar a lista, mude só aqui.

export const SITES: { domain: string; name: string }[] = [
  { domain: "tudogostoso.com.br", name: "TudoGostoso" },
  { domain: "panelinha.com.br", name: "Panelinha" },
  { domain: "receitasnestle.com.br", name: "Receitas Nestlé" },
  { domain: "guiadacozinha.com.br", name: "Guia da Cozinha" },
  { domain: "cybercook.com.br", name: "Cybercook" },
];

/** Links lidos por busca (o resto é descartado). */
export const MAX_LINKS = 5;
