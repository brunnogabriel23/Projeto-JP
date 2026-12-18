import { createClient as createAdmin } from "@supabase/supabase-js";
import { dispatchPending } from "@/lib/push/dispatch";
import { supabaseUrl } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/** Chamado 1x por dia pela Vercel (vercel.json): avisa no dia 1 que a votação abriu e no dia 4 que está acabando. */
export async function GET(request: Request) {
  const cron = process.env.CRON_SECRET;
  if (!cron || request.headers.get("authorization") !== `Bearer ${cron}`) return Response.json({ error: "Sem permissão" }, { status: 401 });

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return Response.json({ queued: 0, sent: 0, configured: false });
  const db = createAdmin<Database>(supabaseUrl, secret, { auth: { persistSession: false } });

  const { data: queued, error } = await db.rpc("queue_pom_notice");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  let sent = 0;
  if ((queued ?? 0) > 0) {
    const result = (await (await dispatchPending()).json()) as { sent?: number };
    sent = result.sent ?? 0;
  }
  return Response.json({ queued: queued ?? 0, sent });
}
