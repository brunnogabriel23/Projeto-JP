import { notFound } from "next/navigation";
import { Gallery } from "@/components/match/Extras";
import { Photo } from "@/components/ui/Photo";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/dates";
import { categoryLabel } from "@/lib/utils/labels";

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await createClient();
  const { data: news, error } = await db.from("news").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (error) throw error;
  if (!news) notFound();
  const { data: photos } = await db.from("media").select("*").eq("news_id", news.id).order("sort_order");

  return (
    <article className="space-y-4">
      <p className="text-xs font-black uppercase text-accent">{categoryLabel[news.category]} · {formatDate(news.published_at ?? news.created_at)}</p>
      <h1 className="text-3xl font-black leading-tight">{news.title}</h1>
      {news.cover_url && <Photo src={news.cover_url} alt="" width={640} height={800} sizes="page" eager className="w-full rounded-2xl" />}
      {/* texto puro: nada de HTML vindo do banco */}
      <div className="whitespace-pre-line text-lg leading-relaxed">{news.content}</div>
      <Gallery items={photos ?? []} />
    </article>
  );
}
