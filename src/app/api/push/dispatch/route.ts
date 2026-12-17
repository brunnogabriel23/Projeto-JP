import { createClient as createAdmin } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails } from "web-push";
import { getStaffRole } from "@/lib/data/staff";
import { supabaseUrl } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

// Só serviços de push conhecidos: o endereço vem do navegador do torcedor.
const allowed = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

function isPushService(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && allowed.some((r) => r.test(url.hostname));
  } catch {
    return false;
  }
}

export async function POST() {
  const role = await getStaffRole();
  if (role !== "admin" && role !== "mesario" && role !== "redator") return Response.json({ error: "Sem permissão" }, { status: 403 });

  const secret = process.env.SUPABASE_SECRET_KEY;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!secret || !publicKey || !privateKey) return Response.json({ sent: 0, configured: false });

  setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contato@example.com", publicKey, privateKey);
  const db = createAdmin<Database>(supabaseUrl, secret, { auth: { persistSession: false } });

  // Marca como enviado ao pegar, para duas chamadas não dispararem o mesmo alerta.
  // Alertas com mais de 15 minutos são descartados: gol atrasado só confunde.
  const { data: pending, error } = await db
    .from("notification_outbox")
    .update({ sent_at: new Date().toISOString() })
    .is("sent_at", null)
    .select();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const fresh = pending.filter((n) => Date.now() - Date.parse(n.created_at) < 15 * 60000);
  if (!fresh.length) return Response.json({ sent: 0 });

  const subscriptions: Database["public"]["Tables"]["push_subscriptions"]["Row"][] = [];
  for (let from = 0; ; from += 1000) {
    const page = await db.from("push_subscriptions").select("*").order("id").range(from, from + 999);
    subscriptions.push(...(page.data ?? []));
    if ((page.data?.length ?? 0) < 1000) break;
  }

  let sent = 0;
  const gone: string[] = [];
  for (const note of fresh) {
    const payload = JSON.stringify({ title: note.title, body: note.body, tag: note.dedupe_key, url: note.url ?? `/jogos/${note.match_id}` });
    for (let i = 0; i < subscriptions.length; i += 50) {
      await Promise.all(
        subscriptions.slice(i, i + 50).filter((s) => isPushService(s.endpoint)).map(async (s) => {
          try {
            await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 600, timeout: 5000 });
            sent += 1;
          } catch (e) {
            const status = (e as { statusCode?: number }).statusCode;
            if (status === 404 || status === 410) gone.push(s.id);
          }
        }),
      );
    }
  }
  if (gone.length) await db.from("push_subscriptions").delete().in("id", gone);
  return Response.json({ sent });
}
