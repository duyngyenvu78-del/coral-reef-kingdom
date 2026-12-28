/** Âm thanh tổng hợp bằng Web Audio: bọt nước, tiếng bấm và nhạc nền ngũ cung nhẹ. Không cần file. */
import { getSave, subscribeSave } from '../storage.ts';

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let timer: number | undefined;
let step = 0;

function tone(out: AudioNode, from: number, to: number, start: number, length: number, peak: number, type: OscillatorType = 'sine') {
  const ac = ctx!;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.4, length * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

const NOTES = [261.6, 329.6, 392, 440, 523.3, 440, 392, 329.6];

function playBar() {
  if (!ctx || !musicGain) return;
  const t = ctx.currentTime + 0.05;
  const root = [130.8, 110, 87.3, 98][step % 4];
  tone(musicGain, root, root, t, 3.2, 0.05, 'triangle');
  for (let i = 0; i < 4; i++) {
    const f = NOTES[(step * 3 + i * 2) % NOTES.length];
    tone(musicGain, f, f, t + i * 0.8, 1.1, 0.03);
  }
  step++;
}

function syncMusic() {
  if (!ctx) return;
  const wanted = getSave().music && !document.hidden;
  if (wanted && timer === undefined) {
    musicGain = ctx.createGain();
    musicGain.connect(ctx.destination);
    playBar();
    timer = window.setInterval(playBar, 3200);
  } else if (!wanted && timer !== undefined) {
    clearInterval(timer);
    timer = undefined;
    musicGain?.disconnect();
    musicGain = null;
  }
}

/** Trình duyệt chỉ cho phát sau lần chạm đầu tiên. */
function unlock() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume().catch(() => {});
    syncMusic();
  } catch {
    // Thiết bị không có Web Audio: chơi im lặng.
  }
}

export function sfx(name: 'tap' | 'bubble') {
  if (!ctx || !getSave().sound) return;
  const t = ctx.currentTime;
  if (name === 'tap') tone(ctx.destination, 620, 300, t, 0.09, 0.16, 'triangle');
  else for (let i = 0; i < 4; i++) tone(ctx.destination, 260 + i * 130, 620 + i * 220, t + i * 0.055, 0.12, 0.08);
}

let installed = false;
export function initAudio() {
  if (installed) return;
  installed = true;
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element | null)?.closest('button')) sfx('tap');
    },
    { capture: true },
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void ctx?.suspend();
    else void ctx?.resume().catch(() => {});
    syncMusic();
  });
  subscribeSave(syncMusic);
}
