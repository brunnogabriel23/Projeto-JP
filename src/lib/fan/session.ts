import { createClient } from "@/lib/supabase/client";

/** Entra como torcedor anônimo (se preciso) e devolve o perfil. */
export async function ensureFan(nickname?: string) {
  const db = createClient();
  let { data: { session } } = await db.auth.getSession();
  if (!session) {
    const { data, error } = await db.auth.signInAnonymously();
    if (error) {
      throw new Error(error.status === 429
        ? "Muita gente entrando agora. Tente de novo em alguns minutos."
        : "Não foi possível entrar agora. Tente de novo.");
    }
    session = data.session;
  }
  const id = session!.user.id;
  if (nickname) {
    const { error } = await db.from("profiles").update({ nickname }).eq("id", id);
    if (error) throw new Error("O apelido precisa ter de 2 a 30 letras.");
  }
  return { db, id };
}
