import type { AllergenId } from "./allergens";

// Dicionário próprio de ingredientes (ADR 001, seção 5).
// Quem marca o alergênico é este arquivo, nunca a IA.
//
// Regras de manutenção:
// - `names` em português, minúsculas; acento e hífen são ignorados na comparação.
// - Plural simples já é reconhecido ("ovos" casa com "ovo"); plural irregular entra como sinônimo.
// - Nome mais longo vence o mais curto que está dentro dele: "leite de coco" não marca "leite",
//   "noz-moscada" não marca "noz". Por isso compostos ambíguos precisam de entrada própria.
// - `mayContain`: produto industrializado cuja composição varia por marca. Lista os
//   alergênicos que PODEM aparecer conforme a marca. Quem tem um deles vê "confira o
//   rótulo" (aviso amarelo); a receita pode ser sugerida, com o aviso junto (decisão
//   de 10/12). Quem tem alergia digitada fora da lista vê o aviso em todo industrializado.
// - `allergens` é o que o ingrediente tem de fato: bloqueia a sugestão.
// - Na dúvida, marque o alergênico. Falso positivo só esconde uma receita;
//   falso negativo pode machucar alguém.

export type DictionaryEntry = {
  id: string;
  names: string[];
  allergens: AllergenId[];
  /** Industrializado: alergênicos que podem aparecer conforme a marca. */
  mayContain?: AllergenId[];
};

const L: AllergenId[] = ["leite", "lactose"];

export const DICTIONARY: DictionaryEntry[] = [
  // Laticínios
  { id: "leite", names: ["leite", "leite integral", "leite desnatado", "leite semidesnatado", "leite em po"], allergens: L },
  { id: "leite-sem-lactose", names: ["leite sem lactose", "leite zero lactose"], allergens: ["leite"] },
  { id: "creme-de-leite", names: ["creme de leite", "creme de leite fresco", "nata", "chantilly", "chantili"], allergens: L },
  { id: "leite-condensado", names: ["leite condensado"], allergens: L },
  { id: "doce-de-leite", names: ["doce de leite"], allergens: L },
  { id: "manteiga", names: ["manteiga", "manteiga sem sal", "manteiga com sal", "manteiga de garrafa", "ghee", "manteiga ghee"], allergens: L },
  { id: "margarina", names: ["margarina", "creme vegetal"], allergens: [...L, "soja"], mayContain: [] },
  { id: "queijo", names: ["queijo", "queijo ralado", "queijo minas", "queijo prato", "queijo coalho", "queijo branco", "queijo canastra", "queijo cottage", "cottage", "mussarela", "muçarela", "mozarela", "mozzarella", "parmesao", "parmesão", "provolone", "gorgonzola", "brie", "camembert", "gouda", "emmental", "gruyere", "pecorino", "grana padano", "burrata", "mascarpone", "ricota", "catupiry", "requeijao", "cream cheese", "queijo cremoso"], allergens: L },
  { id: "queijo-sem-lactose", names: ["queijo sem lactose", "mussarela sem lactose"], allergens: ["leite"] },
  { id: "iogurte", names: ["iogurte", "iogurte natural", "iogurte grego", "coalhada", "kefir", "leitelho", "buttermilk"], allergens: L },
  // Whey é proteína do leite (bloqueia alergia a leite); há versões sem lactose e sem glúten (decisão de 11/12).
  { id: "soro-de-leite", names: ["soro de leite", "whey", "whey protein"], allergens: ["leite"], mayContain: ["lactose", "gluten", "soja"] },
  { id: "chocolate", names: ["chocolate", "chocolate ao leite", "chocolate meio amargo", "chocolate amargo", "chocolate branco", "gotas de chocolate", "chocolate em barra", "granulado", "achocolatado", "chocolate em po", "nutella", "creme de avela"], allergens: [...L, "soja"], mayContain: ["castanhas", "amendoim", "gluten"] },

  // Ovos
  { id: "ovo", names: ["ovo", "gema", "clara", "claras em neve", "ovo caipira", "ovo de codorna"], allergens: ["ovo"] },
  { id: "maionese", names: ["maionese"], allergens: ["ovo"], mayContain: ["mostarda"] },
  { id: "suspiro", names: ["suspiro", "merengue"], allergens: ["ovo"] },

  // Trigo e glúten
  { id: "farinha-de-trigo", names: ["farinha", "farinha de trigo", "farinha de trigo integral", "trigo", "farinha de trigo com fermento", "semolina", "trigo para quibe", "trigo sarraceno", "bulgur", "triguilho", "gérmen de trigo", "farelo de trigo", "seitan"], allergens: ["gluten"] },
  { id: "aveia", names: ["aveia", "aveia em flocos", "farelo de aveia", "farinha de aveia", "leite de aveia"], allergens: ["gluten"] },
  { id: "cevada-centeio", names: ["cevada", "centeio", "malte", "farinha de centeio", "cerveja"], allergens: ["gluten"] },
  { id: "pao", names: ["pao", "pao frances", "pao de forma", "pao integral", "pao sirio", "pao italiano", "baguete", "bisnaguinha", "torrada", "croutons", "brioche", "pao de hamburguer", "pao de hot dog"], allergens: ["gluten"], mayContain: [...L, "ovo", "soja", "gergelim"] },
  { id: "pao-de-queijo", names: ["pao de queijo", "massa de pao de queijo"], allergens: [...L, "ovo"] },
  { id: "pao-de-lo", names: ["pao de lo"], allergens: ["gluten", "ovo", ...L] },
  { id: "molho-branco", names: ["molho branco", "molho bechamel", "bechamel"], allergens: ["gluten", ...L] },
  { id: "farinha-de-rosca", names: ["farinha de rosca", "farinha panko", "panko"], allergens: ["gluten"], mayContain: [...L, "ovo", "soja", "gergelim"] },
  { id: "massa", names: ["massa", "macarrao", "espaguete", "talharim", "fettuccine", "penne", "fusilli", "parafuso", "lasanha", "massa de lasanha", "nhoque", "gnocchi", "miojo", "macarrao instantaneo", "cuscuz marroquino", "cuscuz de trigo", "orzo", "padre nosso", "ave maria", "conchinha", "lamen", "udon"], allergens: ["gluten"], mayContain: ["ovo", "soja"] },
  { id: "massa-fresca", names: ["massa fresca", "capeletti", "ravioli", "tortellini", "massa de pastel fresca"], allergens: ["gluten", "ovo"], mayContain: [...L] },
  { id: "massa-pronta", names: ["massa folhada", "massa de pastel", "massa de pizza", "massa podre", "massa filo", "tortilha", "tortilla", "wrap", "rap10", "massa de wonton"], allergens: ["gluten"], mayContain: ["ovo", ...L, "soja"] },
  { id: "biscoito", names: ["biscoito", "bolacha", "biscoito maisena", "biscoito de maizena", "cream cracker", "biscoito champagne", "wafer", "cookie"], allergens: ["gluten"], mayContain: [...L, "ovo", "soja", "castanhas", "amendoim"] },
  { id: "granola", names: ["granola"], allergens: ["gluten"], mayContain: ["castanhas", "amendoim", "gergelim", "soja", ...L] },
  { id: "fermento-quimico", names: ["fermento quimico", "fermento em po", "fermento"], allergens: [], mayContain: ["gluten"] },
  { id: "fermento-biologico", names: ["fermento biologico", "fermento biologico seco", "fermento fresco"], allergens: [] },

  // Soja
  { id: "soja", names: ["soja", "grao de soja", "proteina de soja", "proteina texturizada de soja", "pts", "carne de soja", "edamame", "leite de soja", "farinha de soja", "lecitina de soja"], allergens: ["soja"] },
  { id: "tofu", names: ["tofu"], allergens: ["soja"] },
  { id: "shoyu", names: ["shoyu", "molho shoyu", "molho de soja", "tare", "molho teriyaki", "teriyaki"], allergens: ["soja", "gluten"], mayContain: [] },
  { id: "misso", names: ["misso", "missô", "miso"], allergens: ["soja"], mayContain: ["gluten"] },
  { id: "oleo-de-soja", names: ["oleo de soja"], allergens: ["soja"] },

  // Amendoim
  { id: "amendoim", names: ["amendoim", "amendoins", "pasta de amendoim", "manteiga de amendoim", "creme de amendoim", "farinha de amendoim", "pacoca"], allergens: ["amendoim"] },

  // Castanhas e nozes
  { id: "castanhas", names: ["castanha", "castanhas", "mix de castanhas", "castanha de caju", "castanha do para", "castanha do brasil", "castanha portuguesa", "noz", "nozes", "noz peca", "nozes peca", "pecan", "amendoa", "amendoas", "amendoa laminada", "farinha de amendoa", "farinha de amendoas", "farinha de castanha", "farinha de castanhas", "leite de amendoas", "leite de amendoa", "leite de castanha", "leite de castanhas", "avela", "avelas", "pistache", "macadamia", "pinoli", "pinole", "praline", "marzipan", "queijo de castanha"], allergens: ["castanhas"] },
  { id: "pesto", names: ["pesto", "molho pesto"], allergens: ["castanhas", ...L], mayContain: [] },

  // Peixes
  { id: "peixe", names: ["peixe", "file de peixe", "tilapia", "salmao", "atum", "atum em lata", "sardinha", "sardinha em lata", "bacalhau", "merluza", "pescada", "anchova", "aliche", "anchovas", "truta", "robalo", "dourado", "pintado", "tambaqui", "pirarucu", "linguado", "cacao", "badejo", "namorado", "caldo de peixe", "molho de peixe", "fish sauce", "nam pla", "bonito", "hondashi", "katsuobushi"], allergens: ["peixe"] },
  { id: "molho-ingles", names: ["molho ingles", "worcestershire"], allergens: ["peixe"], mayContain: ["gluten"] },

  // Crustáceos
  { id: "crustaceos", names: ["camarao", "camaroes", "camarao seco", "camarao rosa", "lagosta", "lagostim", "caranguejo", "siri", "carne de siri", "kani", "kani kama", "kanikama"], allergens: ["crustaceos"] },

  // Gergelim
  { id: "gergelim", names: ["gergelim", "gergelim branco", "gergelim preto", "tahine", "tahini", "pasta de gergelim", "oleo de gergelim", "zaatar", "za atar"], allergens: ["gergelim"] },
  { id: "homus", names: ["homus", "hummus", "homus tahine"], allergens: ["gergelim"] },

  // Mostarda
  { id: "mostarda", names: ["mostarda", "mostarda dijon", "mostarda amarela", "mostarda em grao", "semente de mostarda", "mostarda em po", "molho de mostarda", "mostarda e mel", "folha de mostarda", "mostarda folha", "folhas de mostarda"], allergens: ["mostarda"] },
  { id: "curry", names: ["curry", "curry em po", "garam masala"], allergens: [], mayContain: ["mostarda", "gluten"] },

  // Molhos e prontos (variam por marca)
  { id: "molho-de-tomate", names: ["molho de tomate", "molho de tomate pronto", "passata", "polpa de tomate", "extrato de tomate", "massa de tomate", "tomate pelado", "tomate pelado em lata"], allergens: [], mayContain: ["gluten", "soja"] },
  { id: "ketchup", names: ["ketchup", "catchup"], allergens: [], mayContain: ["mostarda", "gluten"] },
  { id: "barbecue", names: ["molho barbecue", "barbecue"], allergens: [], mayContain: ["mostarda", "soja", "gluten"] },
  { id: "caldo-pronto", names: ["caldo", "caldo em cubo", "caldo em po", "caldo de galinha", "caldo de carne", "caldo de legumes", "tablete de caldo", "sazon", "tempero pronto", "caldo knorr"], allergens: [], mayContain: ["gluten", "soja", ...L] },
  { id: "molho-pimenta", names: ["molho de pimenta", "sriracha", "tabasco", "pimenta biquinho em conserva"], allergens: [], mayContain: [] },
  { id: "creme-de-cebola", names: ["creme de cebola", "sopa de cebola em po"], allergens: L, mayContain: ["gluten", "soja"] },
  { id: "gelatina", names: ["gelatina", "gelatina em po", "gelatina incolor"], allergens: [], mayContain: [] },
  { id: "embutidos", names: ["linguica", "linguica calabresa", "calabresa", "linguica toscana", "bacon", "presunto", "salsicha", "salame", "mortadela", "peito de peru", "blanquet de peru", "copa", "lombo defumado", "paio", "pepperoni", "hamburguer"], allergens: [], mayContain: ["soja", ...L, "gluten", "mostarda"] },
  { id: "farofa-pronta", names: ["farofa pronta", "farofa temperada"], allergens: [], mayContain: ["gluten", "soja", ...L] },
  { id: "lemon-pepper", names: ["lemon pepper", "chimichurri", "tempero baiano", "ervas finas"], allergens: [], mayContain: ["gluten", "soja", "mostarda"] },
  { id: "wasabi", names: ["wasabi"], allergens: [], mayContain: ["mostarda", "soja"] },
  { id: "gordura-vegetal", names: ["gordura vegetal", "gordura vegetal hidrogenada"], allergens: [], mayContain: ["soja"] },

  // Sem alergênico da lista: coco, bebidas vegetais sem castanha e falsos amigos
  { id: "coco", names: ["coco", "coco ralado", "coco seco", "coco fresco", "leite de coco", "creme de coco", "agua de coco", "oleo de coco", "farinha de coco", "acucar de coco"], allergens: [] },
  { id: "noz-moscada", names: ["noz moscada"], allergens: [] },
  { id: "manteiga-de-cacau", names: ["manteiga de cacau", "cacau", "cacau em po", "nibs de cacau"], allergens: [] },
  { id: "pinhao", names: ["pinhao", "pinhoes"], allergens: [] },
  { id: "leite-de-arroz", names: ["leite de arroz"], allergens: [] },

  // Temperos e básicos
  { id: "sal", names: ["sal", "sal grosso", "sal marinho", "sal rosa", "flor de sal"], allergens: [] },
  { id: "acucar", names: ["acucar", "acucar refinado", "acucar cristal", "acucar mascavo", "acucar demerara", "acucar de confeiteiro", "adocante", "xilitol", "eritritol"], allergens: [] },
  { id: "mel", names: ["mel", "melado", "melaco", "xarope de bordo", "maple", "glucose de milho", "xarope de agave"], allergens: [] },
  { id: "agua", names: ["agua", "agua quente", "agua fria", "agua morna", "agua fervente", "gelo", "agua com gas"], allergens: [] },
  { id: "oleo", names: ["oleo", "oleo vegetal", "oleo de girassol", "oleo de canola", "oleo de milho", "azeite", "azeite de oliva", "azeite extravirgem", "azeite de dende", "dende", "banha", "banha de porco"], allergens: [] },
  { id: "vinagre", names: ["vinagre", "vinagre de vinho", "vinagre de maca", "vinagre de arroz", "vinagre balsamico", "aceto balsamico"], allergens: [] },
  { id: "alho", names: ["alho", "dente de alho", "alho picado", "alho em po", "alho poro"], allergens: [] },
  { id: "cebola", names: ["cebola", "cebola roxa", "cebola em po", "cebolinha", "cebolinha verde", "cheiro verde", "echalota", "chalota"], allergens: [] },
  { id: "ervas", names: ["salsinha", "salsa", "coentro", "manjericao", "oregano", "alecrim", "tomilho", "louro", "folha de louro", "hortela", "menta", "salvia", "estragao", "endro", "dill", "manjerona", "capim santo", "capim limao", "erva doce", "funcho"], allergens: [] },
  { id: "especiarias", names: ["pimenta", "pimenta do reino", "pimenta preta", "pimenta branca", "pimenta calabresa", "pimenta caiena", "pimenta dedo de moca", "pimenta malagueta", "pimenta de cheiro", "pimenta biquinho", "pimenta jalapeno", "paprica", "paprica doce", "paprica picante", "paprica defumada", "cominho", "acafrao", "acafrao da terra", "curcuma", "canela", "canela em pau", "canela em po", "cravo", "cravo da india", "gengibre", "colorau", "urucum", "cardamomo", "anis estrelado", "erva doce em grao", "semente de coentro", "zimbro", "pimenta jamaica", "pimenta rosa", "sumac", "baunilha", "essencia de baunilha", "extrato de baunilha", "fava de baunilha", "raspas de limao", "raspas de laranja"], allergens: [] },
  { id: "fermentos-e-espessantes", names: ["bicarbonato", "bicarbonato de sodio", "amido de milho", "maizena", "maisena", "fecula de batata", "fecula de mandioca", "polvilho", "polvilho doce", "polvilho azedo", "goma de tapioca", "tapioca", "agar agar", "cremor tartaro"], allergens: [] },

  // Grãos, cereais sem glúten e leguminosas
  { id: "arroz", names: ["arroz", "arroz branco", "arroz integral", "arroz parboilizado", "arroz arboreo", "arroz carnaroli", "arroz japones", "arroz para sushi", "arroz negro", "arroz vermelho", "farinha de arroz", "arroz cozido"], allergens: [] },
  { id: "milho", names: ["milho", "milho verde", "milho em lata", "espiga de milho", "fuba", "farinha de milho", "flocao", "cuscuz de milho", "canjica", "cuscuz nordestino", "cuscuz paulista", "pipoca", "milho de pipoca", "creme de milho", "polenta"], allergens: [] },
  { id: "mandioca", names: ["mandioca", "aipim", "macaxeira", "farinha de mandioca", "farinha de mandioca torrada", "farinha d agua", "tucupi"], allergens: [] },
  { id: "graos-sem-gluten", names: ["quinoa", "quinua", "amaranto", "chia", "semente de chia", "linhaca", "farinha de linhaca", "semente de abobora", "semente de girassol", "painço", "sorgo", "trigo mourisco"], allergens: [] },
  { id: "feijao", names: ["feijao", "feijao preto", "feijao carioca", "feijao branco", "feijao fradinho", "feijao vermelho", "feijao jalo", "feijao de corda", "grao de bico", "farinha de grao de bico", "lentilha", "lentilha vermelha", "ervilha seca", "fava"], allergens: [] },

  // Hortaliças
  { id: "tomate", names: ["tomate", "tomate cereja", "tomate italiano", "tomate seco"], allergens: [] },
  { id: "tuberculos", names: ["batata", "batata inglesa", "batata doce", "batata baroa", "mandioquinha", "inhame", "cara", "beterraba", "cenoura", "rabanete", "nabo", "yacon"], allergens: [] },
  { id: "legumes", names: ["abobrinha", "abobora", "abobora cabotia", "abobora moranga", "abobora de pescoco", "berinjela", "chuchu", "pepino", "pimentao", "pimentao vermelho", "pimentao verde", "pimentao amarelo", "quiabo", "maxixe", "jilo", "vagem", "ervilha", "ervilha fresca", "ervilha em lata", "aspargo", "palmito", "alcachofra", "milho baby"], allergens: [] },
  { id: "folhas", names: ["alface", "rucula", "agriao", "espinafre", "couve", "couve manteiga", "acelga", "repolho", "repolho roxo", "couve flor", "brocolis", "brocolis ninja", "couve de bruxelas", "escarola", "chicoria", "almeirao", "ora pro nobis", "taioba", "bertalha", "endivia", "radicchio", "kale", "mix de folhas", "broto de feijao", "moyashi"], allergens: [] },
  { id: "cogumelos", names: ["cogumelo", "champignon", "shitake", "shimeji", "cogumelo paris", "portobello", "funghi"], allergens: [] },
  { id: "conservas", names: ["azeitona", "azeitona preta", "azeitona verde", "alcaparra", "picles", "pepino em conserva"], allergens: [] },

  // Frutas
  { id: "frutas", names: ["banana", "banana prata", "banana nanica", "banana da terra", "maca", "pera", "laranja", "suco de laranja", "limao", "limao siciliano", "limao taiti", "suco de limao", "lima", "maracuja", "morango", "abacaxi", "manga", "mamao", "papaia", "uva", "uva passa", "passas", "melancia", "melao", "abacate", "avocado", "acai", "goiaba", "kiwi", "ameixa", "ameixa seca", "damasco", "damasco seco", "tamara", "mirtilo", "blueberry", "framboesa", "amora", "cereja", "pessego", "figo", "caju", "acerola", "tangerina", "mexerica", "bergamota", "carambola", "pitaya", "jabuticaba", "cupuacu", "graviola", "caqui", "romã", "roma", "frutas vermelhas", "polpa de fruta"], allergens: [] },

  // Carnes e aves
  { id: "frango", names: ["frango", "peito de frango", "file de frango", "coxa de frango", "sobrecoxa", "coxa", "asa de frango", "coxinha da asa", "frango desfiado", "frango inteiro", "galinha", "peru", "chester", "pato"], allergens: [] },
  { id: "carne-bovina", names: ["carne", "carne bovina", "carne moida", "patinho", "alcatra", "contrafile", "file mignon", "picanha", "musculo", "acem", "costela", "fraldinha", "maminha", "cupim", "coxao mole", "coxao duro", "lagarto", "paleta", "cha de dentro", "cha de fora", "bife", "carne seca", "charque", "carne de sol", "figado", "rabada", "bucho", "ossobuco"], allergens: [] },
  { id: "carne-suina", names: ["carne de porco", "carne suina", "lombo", "lombo suino", "bisteca", "pernil", "costelinha", "costelinha suina", "panceta", "barriga de porco", "file suino", "copa lombo", "pe de porco", "orelha de porco"], allergens: [] },
  { id: "outras-carnes", names: ["cordeiro", "carneiro", "cabrito", "coelho"], allergens: [] },
  { id: "moluscos", names: ["lula", "polvo", "mexilhao", "marisco", "ostra", "vieira", "sururu", "berbigao"], allergens: [] },

  // Bebidas e líquidos de cozinha
  { id: "bebidas", names: ["vinho", "vinho branco", "vinho tinto", "cachaca", "rum", "vodka", "conhaque", "saque", "mirin", "cafe", "cafe coado", "cafe soluvel", "cha", "suco", "refrigerante", "agua tonica"], allergens: [] },
];
