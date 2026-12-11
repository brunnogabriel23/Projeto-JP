import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOut } from "@/components/admin/SignOut";
import { getStaffRole, type Role } from "@/lib/data/staff";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const links: { href: string; label: string; roles: Role[] }[] = [
  { href: "/admin/mesa", label: "Mesa", roles: ["admin", "mesario"] },
  { href: "/admin/cadastros", label: "Cadastros", roles: ["admin"] },
  { href: "/admin/redacao", label: "Redação", roles: ["admin", "redator"] },
  { href: "/admin/favoritos", label: "Favoritos", roles: ["admin"] },
  { href: "/admin/equipe", label: "Equipe", roles: ["admin"] },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) redirect("/admin/login");
  const role = await getStaffRole();
  if (!role) redirect("/admin/login");

  return (
    <div className="mx-auto max-w-xl px-3 pb-10 pt-[env(safe-area-inset-top)]">
      <nav className="mb-3 flex items-center gap-1 overflow-x-auto border-b border-line py-2">
        {links.filter((l) => l.roles.includes(role)).map((l) => (
          <Link key={l.href} href={l.href} className="min-h-11 content-center rounded-lg px-3 text-sm font-bold">{l.label}</Link>
        ))}
        <span className="ml-auto"><SignOut /></span>
      </nav>
      {children}
    </div>
  );
}
