import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils/dates";
import { categoryLabel } from "@/lib/utils/labels";
import type { Tables } from "@/types/database";

export function NewsList({ items }: { items: Tables<"news">[] }) {
  if (!items.length) return <EmptyState title="Nenhuma notícia" text="As matérias do clube aparecem aqui." />;
  return (
    <>
      {items.map((n) => (
        <article key={n.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
          <Link href={`/noticias/${n.slug}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {n.cover_url && <img src={n.cover_url} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
            <div className="p-4">
              <p className="text-xs font-black uppercase text-accent">{categoryLabel[n.category]} · {formatDate(n.published_at ?? n.created_at)}</p>
              <h2 className="mt-1 text-lg font-black leading-tight">{n.title}</h2>
              {n.summary && <p className="mt-1 text-sm text-muted">{n.summary}</p>}
            </div>
          </Link>
        </article>
      ))}
    </>
  );
}
