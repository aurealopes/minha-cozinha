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
      <h1 className="text-2xl font-semibold">Minha Cozinha</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Entre para salvar suas receitas, sua despensa e suas restrições.
      </p>
      {deleted && (
        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
          Sua conta e seus dados foram excluídos.
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          O login não foi concluído. Tente de novo.
        </p>
      )}
      <LoginButton next={next} />
    </main>
  );
}
