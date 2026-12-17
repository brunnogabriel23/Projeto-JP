import { connection } from "next/server";
import { NewsList } from "@/components/content/NewsList";
import { Signings } from "@/components/content/Signings";
import { PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { listSignings } from "@/lib/data/signings";
import { createClient } from "@/lib/supabase/server";
import { categoryLabel } from "@/lib/utils/labels";

// voltar a esta aba em até 30 s abre na hora, sem buscar tudo de novo
export const unstable_dynamicStaleTime = 30;

export const metadata = { title: "Notícias" };

export default async function NoticiasPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const db = await createClient();
  const [{ data, error }, signings] = await Promise.all([
    db.from("news").select("*").eq("published", true).order("published_at", { ascending: false }).limit(60),
    listSignings(),
  ]);
  if (error) throw error;

  return (
    <>
      <PageTitle>Notícias</PageTitle>
      <Signings items={signings} />
      <Tabs
        tabs={[
          { id: "todas", label: "Todas", content: <NewsList items={data} /> },
          ...Object.entries(categoryLabel).map(([id, label]) => ({ id, label, content: <NewsList items={data.filter((n) => n.category === id)} /> })),
        ]}
      />
    </>
  );
}
