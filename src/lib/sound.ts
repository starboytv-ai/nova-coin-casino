// Lightweight WebAudio sound effects — no asset files needed.
let ctx: AudioContext | null = null;
let muted = false;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function setMuted(v: boolean) {
  muted = v;
  if (typeof window !== "undefined") localStorage.setItem("ln_muted", v ? "1" : "0");
}
export function isMuted() {
  if (typeof window !== "undefined" && !muted) {
    muted = localStorage.getItem("ln_muted") === "1";
  }
  return muted;
}

function blip(freq: number, duration = 0.12, type: OscillatorType = "sine", gain = 0.08) {
  if (isMuted()) return;
  const ac = getCtx();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ac.currentTime);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + duration);
}

export const sfx = {
  click: () => blip(440, 0.05, "square", 0.04),
  win: () => {
    blip(660, 0.1, "triangle");
    setTimeout(() => blip(880, 0.12, "triangle"), 90);
    setTimeout(() => blip(1320, 0.18, "triangle"), 200);
  },
  lose: () => {
    blip(220, 0.18, "sawtooth", 0.05);
    setTimeout(() => blip(160, 0.22, "sawtooth", 0.05), 120);
  },
  coin: () => {
    blip(1200, 0.06, "square", 0.05);
    setTimeout(() => blip(1600, 0.08, "square", 0.05), 50);
  },
  spin: () => blip(300, 0.3, "sawtooth", 0.03),
  card: () => blip(800, 0.04, "square", 0.04),
};
