import { BackLink } from "@/components/back-link";
import { ui } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { deleteAccountAction } from "@/lib/account/actions";
import { CONFIRM_WORD } from "@/lib/account/confirm";

const ERRORS: Record<string, string> = {
  confirmacao: `Digite ${CONFIRM_WORD} para confirmar.`,
  falha: "Não deu para excluir agora. Tente de novo em alguns minutos.",
};

export default async function ExcluirContaPage({
  searchParams,
}: PageProps<"/perfil/excluir-conta">) {
  const params = await searchParams;
  const error = typeof params.erro === "string" ? ERRORS[params.erro] : undefined;

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <BackLink href="/perfil" label="Voltar ao perfil" />
        <h1 className={ui.h1}>Excluir minha conta</h1>
      </div>

      <div className={ui.alert}>
        <p className="font-medium">Isso não pode ser desfeito.</p>
        <p className="mt-2 text-sm">Apagamos agora, de vez:</p>
        <ul className="mt-1 list-disc pl-5 text-sm">
          <li>suas alergias e preferências;</li>
          <li>as receitas do seu livro;</li>
          <li>sua despensa;</li>
          <li>o histórico de sugestões, importações e créditos.</li>
        </ul>
      </div>

      <div className={`${ui.card} text-sm text-muted`}>
        <p className="font-medium text-ink">O que fica fora do app</p>
        <ul className="mt-1 list-disc pl-5">
          <li>
            A permissão de login no Google. Para tirar, vá na sua Conta Google → Segurança → Apps
            e serviços de terceiros → Minha Cozinha.
          </li>
          <li>
            Registros técnicos dos serviços que usamos (hospedagem, banco e IA), que somem no
            prazo de cada um. Fotos de despensa e prints nunca foram guardados.
          </li>
        </ul>
        <p className="mt-2">Se entrar de novo com o mesmo Google, a conta começa do zero.</p>
      </div>

      <form action={deleteAccountAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="text-sm">
            Para confirmar, digite <strong>{CONFIRM_WORD}</strong>
          </span>
          <input
            name="confirmacao"
            className={ui.input}
            autoComplete="off"
            autoCapitalize="characters"
            required
          />
        </label>
        {error && (
          <p role="alert" className={`${ui.alert} text-sm`}>
            {error}
          </p>
        )}
        <SubmitButton
          pendingText="Excluindo…"
          className="rounded-full bg-danger px-6 py-3.5 text-center font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          Excluir minha conta
        </SubmitButton>
      </form>
    </main>
  );
}
