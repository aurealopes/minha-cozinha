import type { Metadata } from "next";
import Link from "next/link";
import { ui } from "@/components/ui";

export const metadata: Metadata = { title: "Privacidade · Minha Cozinha" };

// Página pública (fora do login). Atualizar a data quando o texto mudar.
const UPDATED = "15/12/2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={`${ui.card} flex flex-col gap-2 text-sm leading-relaxed`}>
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacidadePage() {
  return (
    <main className={ui.page}>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Privacidade</h1>
        <p className={ui.small}>Atualizada em {UPDATED}</p>
      </div>

      <p className={ui.lead}>
        O Minha Cozinha é um projeto de estudo em fase de teste. Aqui está, sem juridiquês, o que o app guarda, para quê
        e com quem compartilha.
      </p>

      <Section title="O que guardamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Da sua conta Google: nome e e-mail, só para você entrar.</li>
          <li>Suas alergias, intolerâncias e preferências (o que não gosta e tipo de alimentação).</li>
          <li>As receitas do seu livro e os itens da sua despensa.</li>
          <li>
            Registros de uso: créditos de IA gastos, importações, sugestões pedidas e buscas em sites (refeição, tempo,
            consulta feita e opções mostradas). Servem para controlar o limite diário e melhorar o app.
          </li>
        </ul>
      </Section>

      <Section title="O que não guardamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Fotos da despensa e prints de receita: são lidos e descartados na hora.</li>
          <li>Sua senha do Google: o login é feito pelo próprio Google.</li>
        </ul>
      </Section>

      <Section title="Inteligência artificial">
        <p>
          A leitura de receitas e da despensa e a escolha das sugestões usam a API do Claude, da Anthropic. Ela recebe só o
          necessário para cada tarefa: o texto, a legenda, a página ou a imagem que você mandou ler; e, no &quot;O que
          cozinho hoje?&quot;, a lista de receitas candidatas e os nomes dos itens da despensa.
        </p>
        <p>
          Seu nome e seu e-mail nunca vão para a IA. Suas alergias também não: o filtro de alergia é feito por regra,
          dentro do app, antes e depois da IA.
        </p>
      </Section>

      <Section title="Busca de receitas em sites">
        <p>
          Quando nada do seu livro ou do catálogo serve, o app pode buscar receitas em sites brasileiros. A consulta é um
          texto genérico, montado por regra, com a refeição, o tempo, o tipo de alimentação e até 2 restrições (por
          exemplo, &quot;sem glúten sem lactose&quot;).
        </p>
        <p>
          Ela não leva nome, e-mail nem nada que identifique você. As restrições entram só para a busca achar opções que
          sirvam; a checagem de segurança continua sendo feita pelo app em cada receita.
        </p>
      </Section>

      <Section title="Onde os dados ficam">
        <ul className="list-disc space-y-1 pl-5">
          <li>Banco de dados e login: Supabase, em São Paulo.</li>
          <li>Hospedagem do app: Vercel, com o processamento em São Paulo.</li>
          <li>IA: Anthropic, nos Estados Unidos, só durante cada pedido.</li>
        </ul>
        <p>
          Legendas públicas de posts do Instagram ficam em cache pelo código do post, sem ligação com quem importou.
          Nada é vendido nem usado para anúncio.
        </p>
      </Section>

      <Section title="Seus direitos">
        <p>
          Você pode ver e corrigir suas restrições, receitas e despensa a qualquer momento. Em Perfil → Excluir minha
          conta, tudo o que está ligado a você é apagado na hora e de vez. Dúvidas: fale com a pessoa que convidou você
          para o teste.
        </p>
      </Section>

      <Section title="Um aviso sobre alergia">
        <p>
          O app ajuda a evitar ingredientes, mas não substitui a leitura do rótulo nem a orientação de um profissional de
          saúde.
        </p>
      </Section>

      <Link href="/" className={`${ui.secondary} text-center`}>
        Voltar ao app
      </Link>
    </main>
  );
}
