export type Mode = "auto" | "light" | "dark";

const KEY = "jp-mode";
const META = { light: "#ffffff", dark: "#000000" } as const;

/**
 * Roda no <head> antes de a página aparecer: aplica o tema salvo (sem piscar)
 * e, no modo Automático, acompanha o modo do celular em qualquer tela.
 */
export const themeScript = `(function(){var r=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)");function m(){try{var v=localStorage.getItem("${KEY}");return v==="light"||v==="dark"?v:"auto"}catch(e){return"auto"}}function s(){var t=m();t=t==="auto"?(q.matches?"dark":"light"):t;r.dataset.theme=t;var e=document.querySelector('meta[name="theme-color"]');if(e)e.setAttribute("content",t==="dark"?"${META.dark}":"${META.light}")}s();document.addEventListener("DOMContentLoaded",s);q.addEventListener("change",function(){if(m()==="auto")s()})})()`;

export function readMode(): Mode {
  try {
    const m = localStorage.getItem(KEY);
    return m === "light" || m === "dark" ? m : "auto";
  } catch {
    return "auto";
  }
}

const resolve = (m: Mode) => (m === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : m);

function apply(m: Mode) {
  const theme = resolve(m);
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, m);
  } catch {
    /* sem armazenamento: vale só nesta visita */
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META[theme]);
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Troca o tema com o líquido subindo de baixo para cima. `onApply` atualiza a tela junto (de forma síncrona). */
export async function changeMode(m: Mode, onApply: () => void) {
  const root = document.documentElement;
  const run = () => {
    apply(m);
    onApply();
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (resolve(m) === root.dataset.theme || !document.startViewTransition || reduced) return run();

  const transition = document.startViewTransition(run);
  try {
    await transition.ready;
  } catch {
    return;
  }
  const D = 1300, A = 5, N = 40, t0 = performance.now();
  // mantém a transição viva até a onda terminar (sem isso o navegador encerra na hora)
  root.animate({ opacity: [1, 1] }, { duration: D + 60, pseudoElement: "::view-transition-new(root)" });
  await new Promise<void>((done) => {
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / D), e = ease(p), ph = (now - t0) / 260;
      const amp = A * Math.sin(Math.PI * Math.min(1, p * 1.05)) + 1.5; // a onda cresce no meio e acalma no fim
      const base = (1 + (A * 2) / 100) * 100 * (1 - e) - A; // sobe de baixo para cima
      let pts = "0% 110%";
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const y = base + amp * Math.sin(x * 9 + ph) + amp * 0.55 * Math.sin(x * 17 - ph * 1.4) + amp * 0.3 * Math.sin(x * 4 + ph * 0.6);
        pts += `,${(x * 100).toFixed(1)}% ${y.toFixed(2)}%`;
      }
      root.style.setProperty("--wave", `polygon(${pts},100% 110%)`);
      if (p < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });
  root.style.removeProperty("--wave");
}
