import { EmptyState } from "@/components/ui";

export function NotConfigured() {
  return <EmptyState title="Falta conectar o Supabase" text="Preencha o arquivo .env.local e reinicie o app." />;
}
