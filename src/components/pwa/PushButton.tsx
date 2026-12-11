"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { ensureFan } from "@/lib/fan/session";

const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

const toBytes = (base64: string) =>
  Uint8Array.from(atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function PushButton() {
  const [state, setState] = useState<"hidden" | "ios" | "off" | "on">("hidden");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!vapid) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      // no iPhone, o push só existe com o app instalado na Tela de Início
      if (!/iPhone|iPad/.test(navigator.userAgent)) return;
      const timer = setTimeout(() => setState("ios"), 0);
      return () => clearTimeout(timer);
    }
    // "ready" espera o service worker ativar, inclusive na primeira visita
    void navigator.serviceWorker.ready.then(async (reg) => {
      setState((await reg.pushManager.getSubscription()) ? "on" : "off");
    });
  }, []);

  async function enable() {
    setMessage("");
    try {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Permissão de notificação negada no aparelho.");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(vapid!) });
      const { endpoint, keys } = sub.toJSON();
      const { db, id } = await ensureFan();
      const { error } = await db.from("push_subscriptions").upsert({ user_id: id, endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth }, { onConflict: "endpoint" });
      if (error) throw new Error("Não deu para salvar o alerta.");
      setState("on");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Não deu para ativar.");
    }
  }

  if (state === "hidden") return null;
  if (state === "ios")
    return <p className="rounded-xl border border-line bg-surface p-3 text-sm">Para receber alertas no iPhone: toque em Compartilhar &gt; <strong>Adicionar à Tela de Início</strong> e abra o app por lá.</p>;
  return (
    <div>
      <button type="button" disabled={state === "on"} onClick={enable} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface font-bold disabled:text-muted">
        <Bell aria-hidden className="size-5 text-accent" /> {state === "on" ? "Alertas do jogo ativados" : "Ativar alertas do jogo"}
      </button>
      {message && <p role="alert" className="mt-1 text-sm text-live">{message}</p>}
    </div>
  );
}
