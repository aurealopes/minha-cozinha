"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, getUser } from "@/lib/supabase/server";
import { isDeleteConfirmed } from "./confirm";

/**
 * Exclui a conta da pessoa logada (LGPD). Apagar o usuário em auth.users
 * leva junto, por cascata, todas as tabelas com dado dela (restrições,
 * receitas, ingredientes, créditos, despensa, eventos). Só o cliente admin
 * pode apagar um usuário; o id vem do JWT verificado, nunca do formulário.
 */
export async function deleteAccountAction(formData: FormData) {
  const user = await getUser();
  if (!user?.sub) redirect("/login");

  if (!isDeleteConfirmed(formData.get("confirmacao"))) {
    redirect("/perfil/excluir-conta?erro=confirmacao");
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(user.sub);
  if (error) {
    console.error("deleteAccountAction", error.message);
    redirect("/perfil/excluir-conta?erro=falha");
  }

  // A sessão já não vale; só limpa os cookies deste aparelho.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?excluida=1");
}
