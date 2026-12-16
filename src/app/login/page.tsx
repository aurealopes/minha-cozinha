import Link from "next/link";
import { ui } from "@/components/ui";
import { LoginButton } from "./login-button";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/";
  const failed = params.erro === "1";
  const deleted = params.excluida === "1";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div className="flex flex-col gap-4 rounded-3xl bg-primary p-7 text-canvas">
        <span className="self-start rounded-full bg-lime px-3 py-1 text-sm font-medium text-ink">
          Assistente de refeições
        </span>
        <h1 className="text-4xl font-medium tracking-tight">Minha Cozinha</h1>
        <p className="text-canvas/80">
          O que cozinhar hoje com o que você tem em casa, sem o que você não pode comer.
        </p>
      </div>
      <p className={ui.lead}>Entre para salvar suas receitas, sua despensa e suas restrições.</p>
      {deleted && (
        <p role="status" className="text-sm text-muted">
          Sua conta e seus dados foram excluídos.
        </p>
      )}
      {failed && (
        <p role="alert" className={`${ui.alert} text-sm`}>
          O login não foi concluído. Tente de novo.
        </p>
      )}
      <LoginButton next={next} />
      <p className={`${ui.small} text-center`}>
        Ao entrar, você concorda com a{" "}
        <Link href="/privacidade" className="font-medium text-primary underline underline-offset-4">
          política de privacidade
        </Link>
        .
      </p>
    </main>
  );
}
