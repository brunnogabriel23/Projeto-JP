"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";
import { loadImage } from "@/components/match/ShareCard";
import { crestSrc } from "@/components/ui/Crest";
import type { MatchData } from "@/lib/data/matches";
import { formatKickoff } from "@/lib/utils/dates";

type Info = { match: MatchData["match"]; nickname: string; score: [number, number]; site: string };

/** Desenha o card 1080×1920 (Stories) com o palpite do torcedor, no próprio celular. */
export async function drawPredictionCard({ match, nickname, score, site }: Info) {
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

  text("MEU PALPITE PARA O", 540, 500, 56, "#ff4500");
  text("PRÓXIMO JOGO DO JOVEM PLAN", 540, 575, 56, "#ff4500");
  const stage = [match.competition?.name ?? "Amistoso", match.stage ?? (match.round ? `Rodada ${match.round}` : "")].filter(Boolean).join(" · ");
  text(stage, 540, 650, 36, "#c4c4c4");

  [[match.home, home, 190], [match.away, away, 890]].forEach(([team, img, x]) => {
    const t = team as MatchData["match"]["home"];
    const cx = x as number;
    if (img) {
      const i = img as HTMLImageElement;
      const scale = 200 / Math.max(i.width, i.height);
      c.drawImage(i, cx - (i.width * scale) / 2, 900 - (i.height * scale) / 2, i.width * scale, i.height * scale);
    } else {
      c.fillStyle = "#1e1e1e";
      c.beginPath();
      c.arc(cx, 900, 100, 0, Math.PI * 2);
      c.fill();
      text(t.short_name, cx, 925, 70);
    }
    text(t.name, cx, 1060, 40, "#fff", 320);
  });

  c.fillStyle = "#141414";
  c.beginPath();
  c.roundRect(350, 800, 380, 200, 40);
  c.fill();
  text(`${score[0]} x ${score[1]}`, 540, 935, 120, "#fff", 340);

  text(formatKickoff(match.kickoff_at), 540, 1240, 44, "#c4c4c4");
  if (nickname) text(`Palpite de ${nickname}`, 540, 1380, 52, "#fff");
  text("E o seu palpite?", 540, 1560, 60, "#ff4500");
  text(site.replace(/^https?:\/\//, ""), 540, 1640, 44, "#c4c4c4");
  text("JOVEM PLAN · PLANALTINA-DF", 540, 1820, 46, "#ff4500");

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}

export function SharePrediction({ match, nickname, score }: { match: MatchData["match"]; nickname: string; score: [number, number] }) {
  const [status, setStatus] = useState("");
  const site = typeof window === "undefined" ? "" : window.location.origin;
  const caption = `Meu palpite para ${match.home.name} x ${match.away.name}: ${score[0]} x ${score[1]}! Dê o seu: ${site}/jogos/${match.id}`;

  async function image() {
    setStatus("Gerando…");
    try {
      const card = new File([await drawPredictionCard({ match, nickname, score, site })], "meu-palpite-jovem-plan.png", { type: "image/png" });
      setStatus("");
      if (navigator.canShare?.({ files: [card] })) {
        try {
          await navigator.share({ files: [card], text: caption });
        } catch (error) {
          if (!(error instanceof Error && error.name === "AbortError")) throw error;
        }
        return;
      }
      const url = URL.createObjectURL(card);
      Object.assign(document.createElement("a"), { href: url, download: card.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Imagem salva. Poste nos Stories ou envie no WhatsApp.");
    } catch (error) {
      console.error(error);
      setStatus("Não deu para gerar o card.");
    }
  }

  return (
    <div className="mt-3 grid gap-2">
      <button type="button" onClick={image} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary font-black text-black">
        <Share2 aria-hidden className="size-5" /> Compartilhar meu palpite
      </button>
      <p className="text-center text-xs text-muted">Escolha Instagram (Stories) ou WhatsApp na janela que abrir.</p>
      <a href={`https://wa.me/?text=${encodeURIComponent(caption)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface font-bold">
        Só o texto no WhatsApp
      </a>
      {status && <p role="status" className="text-center text-sm">{status}</p>}
    </div>
  );
}
