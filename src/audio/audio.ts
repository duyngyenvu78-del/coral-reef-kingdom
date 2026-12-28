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
  // iOS ngắt âm (cuộc gọi, Siri): đồng hồ đứng yên, đừng xếp chồng nốt.
  if (!ctx || !musicGain || (ctx.state as string) === 'interrupted') return;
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

export type Sfx =
  | 'tap' | 'bubble' | 'summon' | 'merge' | 'hammer' | 'ink' | 'ray' | 'charged' | 'vortex' | 'shield'
  | 'card' | 'win' | 'lose' | 'deny' | 'coin' | 'zap' | 'gate'
  | 'armor' | 'wipe' | 'current' | 'phase' | 'synergy' | 'milestone' | 'splat' | 'whale';

/** [tần số đầu, cuối, trễ, độ dài, âm lượng, dạng sóng] */
type Note = [number, number, number, number, number, OscillatorType?];

const SOUNDS: Record<Sfx, Note[]> = {
  tap: [[620, 300, 0, 0.09, 0.16, 'triangle']],
  bubble: [[260, 620, 0, 0.12, 0.08], [390, 840, 0.055, 0.12, 0.08], [520, 1060, 0.11, 0.12, 0.08], [650, 1280, 0.165, 0.12, 0.08]],
  summon: [[220, 660, 0, 0.14, 0.14], [440, 990, 0.07, 0.12, 0.08]],
  merge: [[392, 392, 0, 0.14, 0.14, 'triangle'], [494, 494, 0.06, 0.14, 0.13, 'triangle'], [587, 784, 0.12, 0.28, 0.14]],
  hammer: [[180, 50, 0, 0.14, 0.2, 'square'], [900, 200, 0, 0.05, 0.07, 'sawtooth']],
  ink: [[300, 90, 0, 0.16, 0.1]],
  ray: [[900, 1500, 0, 0.11, 0.045], [1350, 2100, 0.02, 0.09, 0.025]],
  charged: [[523, 523, 0, 0.18, 0.12], [659, 659, 0.08, 0.18, 0.12], [1047, 1047, 0.16, 0.4, 0.12]],
  vortex: [[140, 900, 0, 0.7, 0.12, 'sawtooth'], [700, 120, 0.2, 0.55, 0.08]],
  shield: [[330, 660, 0, 0.5, 0.12, 'triangle'], [495, 990, 0.08, 0.5, 0.08]],
  card: [[660, 660, 0, 0.12, 0.12, 'triangle'], [880, 1320, 0.07, 0.24, 0.1]],
  win: [[523, 523, 0, 0.2, 0.14, 'triangle'], [659, 659, 0.14, 0.2, 0.14, 'triangle'], [784, 784, 0.28, 0.2, 0.14, 'triangle'], [1047, 1047, 0.42, 0.6, 0.16, 'triangle']],
  lose: [[392, 370, 0, 0.3, 0.13, 'triangle'], [311, 294, 0.26, 0.3, 0.13, 'triangle'], [247, 196, 0.52, 0.6, 0.14, 'triangle']],
  deny: [[200, 160, 0, 0.09, 0.14, 'square'], [170, 130, 0.1, 0.11, 0.14, 'square']],
  coin: [[988, 988, 0, 0.06, 0.07], [1319, 1319, 0.05, 0.14, 0.07]],
  zap: [[1200, 90, 0, 0.18, 0.09, 'sawtooth']],
  gate: [[130, 60, 0, 0.2, 0.18, 'triangle']],
  // đá vỡ: tiếng nứt gắt rồi mảnh rơi
  armor: [[760, 90, 0, 0.08, 0.14, 'square'], [320, 60, 0.05, 0.16, 0.13, 'sawtooth'], [1500, 500, 0.02, 0.05, 0.05, 'square']],
  // lau sạch: chuỗi bọt đi lên
  wipe: [[500, 1400, 0, 0.1, 0.11], [800, 1900, 0.06, 0.1, 0.09], [1200, 2600, 0.12, 0.14, 0.07]],
  // hai dòng nước dâng
  current: [[110, 420, 0, 0.6, 0.09, 'triangle'], [150, 520, 0.18, 0.6, 0.08, 'triangle']],
  // chuyển pha: gầm trầm dưới nước
  phase: [[90, 40, 0, 1.1, 0.22, 'sawtooth'], [140, 55, 0.08, 0.9, 0.16, 'square'], [60, 190, 0.5, 0.7, 0.14, 'triangle']],
  synergy: [[523, 523, 0, 0.6, 0.1, 'triangle'], [659, 659, 0, 0.6, 0.09, 'triangle'], [784, 784, 0, 0.6, 0.09, 'triangle'], [1047, 1568, 0.14, 0.5, 0.08]],
  milestone: [[392, 392, 0, 0.18, 0.14, 'triangle'], [587, 587, 0.12, 0.18, 0.13, 'triangle'], [784, 1175, 0.24, 0.55, 0.14, 'triangle']],
  splat: [[240, 70, 0, 0.22, 0.14], [160, 50, 0.07, 0.2, 0.1]],
  // tiếng cá voi ngân và sóng biển sâu
  whale: [[180, 420, 0, 1.1, 0.2], [420, 150, 0.9, 1.3, 0.18], [62, 48, 0, 2.6, 0.2, 'triangle'], [300, 700, 1.7, 0.8, 0.08, 'triangle']],
};

const last = new Map<Sfx, number>();

/** `pitch` nâng cao độ (ghép C2→C5 nghe cao dần); âm lặp nhanh được giãn ra. */
export function sfx(name: Sfx, pitch = 1) {
  if (!ctx || !getSave().sound) return;
  const t = ctx.currentTime;
  if (t - (last.get(name) ?? -1) < 0.09) return;
  last.set(name, t);
  for (const [from, to, delay, length, peak, type] of SOUNDS[name])
    tone(ctx.destination, from * pitch, to * pitch, t + delay, length, peak, type);
}

let installed = false;
export function initAudio() {
  if (installed) return;
  installed = true;
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  // iOS Safari: sau khi khoá màn, AudioContext chỉ chạy lại trong một thao tác chạm.
  window.addEventListener('touchend', unlock, { capture: true, passive: true });
  window.addEventListener('pagehide', () => void ctx?.suspend().catch(() => {}));
  window.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element | null)?.closest('button')) sfx('tap');
    },
    { capture: true },
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void ctx?.suspend().catch(() => {});
    else void ctx?.resume().catch(() => {});
    syncMusic();
  });
  subscribeSave(syncMusic);
}
