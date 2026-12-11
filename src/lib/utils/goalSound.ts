/** Som de gol: torcida comemorando. Para trocar o áudio, substitua public/gol.mp3. */
const KEY = "jp-som-gol";
let context: AudioContext | null = null;
let cheer: AudioBuffer | null = null;
let playing: GainNode | null = null;

export function soundPreference() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Precisa ser chamado em um toque: o navegador bloqueia som sem interação. */
export async function unlockSound() {
  context ??= new AudioContext();
  if (context.state === "suspended") await context.resume();
  if (cheer) return;
  try {
    const file = await fetch("/gol.mp3");
    if (file.ok) cheer = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    // sem rede agora: tenta de novo no próximo toque
  }
}

export function setSoundPreference(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // vale só até fechar a página
  }
  if (!on) stopGoalSound();
}

export function playGoalSound() {
  if (!context || context.state !== "running" || !cheer) return;
  stopGoalSound();
  playing = context.createGain();
  playing.gain.value = 0.9;
  playing.connect(context.destination);
  const source = context.createBufferSource();
  source.buffer = cheer;
  source.connect(playing);
  source.start();
}

export function stopGoalSound() {
  playing?.disconnect();
  playing = null;
}
