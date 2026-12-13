"use client";

import { useState } from "react";
import { crestSrc } from "@/components/ui/Crest";
import { type MatchData, sortEvents } from "@/lib/data/matches";
import { minuteText } from "@/lib/utils/clock";
import { formatDate } from "@/lib/utils/dates";

export const loadImage = (src: string | null) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Desenha o card 1080×1920 (formato Stories) no próprio celular. */
export async function drawCard({ match, events, players }: MatchData) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const c = canvas.getContext("2d")!;
  const text = (value: string, x: number, y: number, size: number, color = "#fff", max = 960) => {
    c.fillStyle = color;
    c.font = `900 ${size}px system-ui, sans-serif`;
    c.textAlign = "center";
    c.fillText(value, x, y, max);
  };

  c.fillStyle = "#000";
  c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = "#ff4500";
  c.fillRect(0, 0, 1080, 24);
  c.fillRect(0, 1896, 1080, 24);

  const [club, home, away] = await Promise.all([loadImage("/escudo.png"), loadImage(crestSrc(match.home)), loadImage(crestSrc(match.away))]);
  if (club) c.drawImage(club, 390, 90, 300, 300);
  text("FIM DE JOGO", 540, 500, 72, "#ff4500");
  if (match.competition) text(match.competition.name, 540, 565, 36, "#c4c4c4");

  [[match.home, home, 230], [match.away, away, 850]].forEach(([team, img, x]) => {
    const t = team as MatchData["match"]["home"];
    const cx = x as number;
    if (img) {
      const i = img as HTMLImageElement;
      const scale = 240 / Math.max(i.width, i.height);
      c.drawImage(i, cx - (i.width * scale) / 2, 760 - (i.height * scale) / 2, i.width * scale, i.height * scale);
    } else {
      c.fillStyle = "#1e1e1e";
      c.beginPath();
      c.arc(cx, 760, 120, 0, Math.PI * 2);
      c.fill();
      text(t.short_name, cx, 785, 70);
    }
    text(t.name, cx, 950, 42, "#fff", 380);
  });

  text(`${match.home_score} - ${match.away_score}`, 540, 815, 150, "#fff", 340);
  if (match.home_penalties !== null) text(`pênaltis ${match.home_penalties} - ${match.away_penalties}`, 540, 880, 32, "#c4c4c4");

  const goals = sortEvents(events).filter((e) => ["gol", "gol_penalti", "gol_contra"].includes(e.type));
  const columns = [0, 0];
  for (const e of goals) {
    const forHome = (e.team_id === match.home_team_id) !== (e.type === "gol_contra");
    const col = forHome ? 0 : 1;
    if (columns[col] >= 10) continue;
    const name = players.find((p) => p.id === e.player_id)?.nickname ?? e.player_label ?? "Gol";
    text(`${name}${e.type === "gol_contra" ? " (contra)" : ""} ${minuteText(e.minute, e.stoppage_minute)}`, col ? 810 : 270, 1070 + columns[col] * 58, 36, "#c4c4c4", 480);
    columns[col] += 1;
  }

  text(formatDate(match.kickoff_at), 540, 1740, 40, "#c4c4c4");
  text("JOVEM PLAN · PLANALTINA-DF", 540, 1820, 46, "#ff4500");

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}

export function ShareCardButton({ data, children }: { data: MatchData; children: React.ReactNode }) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");

  async function share(card: File) {
    try {
      if (navigator.canShare?.({ files: [card] })) return await navigator.share({ files: [card] });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    const url = URL.createObjectURL(card);
    const a = Object.assign(document.createElement("a"), { href: url, download: card.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function onClick() {
    setStatus("Gerando…");
    try {
      const card = new File([await drawCard(data)], "jovem-plan-placar.png", { type: "image/png" });
      setFile(card);
      setStatus("");
      await share(card);
    } catch (error) {
      console.error(error);
      setStatus("Não deu para gerar o card.");
    }
  }

  return (
    <>
      <button type="button" onClick={() => (file ? share(file) : onClick())} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-black text-black">
        {children}
      </button>
      {status && <p role="status" className="text-center text-sm">{status}</p>}
    </>
  );
}
