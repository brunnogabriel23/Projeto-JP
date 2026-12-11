import { connection } from "next/server";
import { NewsList } from "@/components/content/NewsList";
import { PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { categoryLabel } from "@/lib/utils/labels";

export const metadata = { title: "Notícias" };

export default async function NoticiasPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const { data, error } = await (await createClient()).from("news").select("*").eq("published", true).order("published_at", { ascending: false }).limit(60);
  if (error) throw error;

  return (
    <>
      <PageTitle>Notícias</PageTitle>
      <Tabs
        tabs={[
          { id: "todas", label: "Todas", content: <NewsList items={data} /> },
          ...Object.entries(categoryLabel).map(([id, label]) => ({ id, label, content: <NewsList items={data.filter((n) => n.category === id)} /> })),
        ]}
      />
    </>
  );
}
