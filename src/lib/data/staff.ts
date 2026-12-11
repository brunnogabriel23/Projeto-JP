import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

export type Role = Enums<"user_role">;

export async function getStaffRole(): Promise<Role | null> {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data && data.role !== "torcedor" ? data.role : null;
}

/** Atalho de navegação; quem protege os dados de verdade é o RLS no banco. */
export async function requireRole(...allowed: Role[]) {
  const role = await getStaffRole();
  if (!role) redirect("/admin/login");
  if (!allowed.includes(role)) redirect("/admin");
  return role;
}
