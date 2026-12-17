"use client";

import { useEffect, useState } from "react";
import { Photo } from "@/components/ui/Photo";

// A abertura só aparece quando o app é aberto pelo ícone (instalado), uma vez por abertura.
// O script em linha marca <html> antes de a página aparecer, para não piscar no navegador comum.
export const splashScript = `try{var s=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;if(s&&!sessionStorage.getItem("jp-splash")&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("splash-on")}}catch(e){}`;

export function Splash() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!document.documentElement.classList.contains("splash-on")) return;
    try { sessionStorage.setItem("jp-splash", "1"); } catch {}
    const timer = setTimeout(() => {
      document.documentElement.classList.remove("splash-on");
      setDone(true);
    }, 3300);
    return () => clearTimeout(timer);
  }, []);
  if (done) return null;
  const letters = "JOVEM PLAN".split("");
  return (
    <div className="splash" aria-hidden="true">
      <Photo className="splash-crest" src="/escudo.png" alt="" width={176} eager />
      <div className="splash-name">
        {letters.map((c, i) => (
          <span key={i} style={{ animationDelay: `${0.9 + i * 0.07}s` }}>{c === " " ? " " : c}</span>
        ))}
      </div>
      <div className="splash-sub">Fortalecendo Laços,<br />Agregando Valores!</div>
      <div className="splash-bar"><i /></div>
    </div>
  );
}
