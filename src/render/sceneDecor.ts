/** Đạo cụ nền Chương 6–10. Ánh sáng trên-trái, rim-light, bóng tiếp xúc mềm; không viền mực. */
import { horizonOf, type Field } from './diorama.ts';
import { contactShadow, ellipse, gloss, pearl, rng, solid, sparkle, type Ctx, type Tone } from './reefArt.ts';
import type { Floor, Hero, Particle, Prop, Scene } from './scenes.ts';

const TAU = Math.PI * 2;
type Pt = [number, number];

const BASALT: Tone = ['#b4c8c6', '#566c74', '#1d2b3a'];
const EMBER: Tone = ['#ffe6a8', '#ff9a2a', '#a63d0c'];
const ICE: Tone = ['#f4ffff', '#7fe0dc', '#1f6f96'];
const WOOD: Tone = ['#c4cfc8', '#6b7f7c', '#2a3c46'];
const RUST: Tone = ['#cdeccb', '#4f9d86', '#1d4f52'];
const LAMP: Tone = ['#fff8d0', '#ffd262', '#b8741a'];
const NEON: Tone = ['#ffd8fb', '#d465f0', '#4a1c8c'];
const VOLT: Tone = ['#e2faff', '#4fc4ff', '#21399c'];
const GOLD: Tone = ['#fff6c4', '#e8b446', '#7d4f14'];
const GEM: Tone = ['#e8e2ff', '#7f72ea', '#27207a'];

function glow(k: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  k.save();
  k.globalCompositeOperation = 'lighter';
  const g = k.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  k.fillStyle = g;
  k.fillRect(x - r, y - r, r * 2, r * 2);
  k.restore();
}

/** Đa giác khối: toạ độ theo đơn vị s, gốc ở chân vật. */
function block(k: Ctx, x: number, y: number, s: number, pts: Pt[], tone: Tone, rim = 2) {
  const real = pts.map(([px, py]) => [x + px * s, y + py * s] as Pt);
  const xs = real.map((p) => p[0]);
  const ys = real.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  solid(k, (c) => {
    c.beginPath();
    real.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
  }, tone, [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0], rim);
}
const ball = (k: Ctx, x: number, y: number, rx: number, ry: number, tone: Tone, rot = 0) => solid(k, ellipse(x, y, rx, ry, rot), tone, [x - rx, y - ry, rx * 2, ry * 2], 2);
const rod = (k: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, tone: Tone) => {
  k.lineCap = 'round';
  for (const [color, width, dx] of [[tone[2], w, 0], [tone[1], w * 0.62, -w * 0.1], [tone[0], w * 0.2, -w * 0.22]] as const) {
    k.strokeStyle = color;
    k.lineWidth = width;
    k.beginPath();
    k.moveTo(x0 + dx, y0);
    k.lineTo(x1 + dx, y1);
    k.stroke();
  }
};
function arcRing(k: Ctx, x: number, y: number, rx: number, ry: number, a0: number, a1: number, color: string, w: number) {
  k.strokeStyle = color;
  k.lineWidth = w;
  k.beginPath();
  k.ellipse(x, y, rx, ry, 0, a0, a1);
  k.stroke();
}

function prop(k: Ctx, kind: Prop, x: number, y: number, s: number, rand: () => number) {
  contactShadow(k, x + s * 0.12, y, s * 0.55, s * 0.14, 0.5);
  switch (kind) {
    case 'chimney':
      block(k, x, y, s, [[-0.42, 0], [-0.22, -0.55], [-0.26, -1.05], [0.18, -1.1], [0.14, -0.55], [0.44, 0]], BASALT);
      ball(k, x - s * 0.04, y - s * 1.08, s * 0.24, s * 0.08, EMBER);
      for (let i = 0; i < 4; i++) glow(k, x - s * 0.04 + (rand() - 0.5) * s * 0.3, y - s * (1.2 + i * 0.28), s * (0.3 + i * 0.1), '255,170,80', 0.3 - i * 0.05);
      return;
    case 'basalt':
      for (const [dx, h] of [[-0.32, 0.7], [0, 1.05], [0.3, 0.55]]) {
        block(k, x + dx * s, y, s, [[-0.17, 0], [-0.17, -h], [0, -h - 0.1], [0.17, -h], [0.17, 0]], BASALT);
        ball(k, x + dx * s, y - (h + 0.02) * s, s * 0.16, s * 0.07, ['#d8e6e0', '#7d949a', '#34475a']);
      }
      return;
    case 'tubeworm':
      for (let i = 0; i < 5; i++) {
        const px = x + (i - 2) * s * 0.17;
        const h = s * (0.45 + rand() * 0.55);
        rod(k, px, y, px + (rand() - 0.5) * s * 0.2, y - h, s * 0.11, ['#fff6ee', '#d9c3b0', '#7a6660']);
        ball(k, px, y - h - s * 0.08, s * 0.08, s * 0.14, ['#ffc0a0', '#f0522e', '#8a1c18']);
      }
      return;
    case 'emberRock':
      block(k, x, y, s, [[-0.55, 0], [-0.4, -0.55], [-0.05, -0.75], [0.4, -0.5], [0.55, 0]], BASALT, 3);
      glow(k, x, y - s * 0.3, s * 0.6, '255,150,40', 0.45);
      rod(k, x - s * 0.18, y - s * 0.55, x + s * 0.04, y - s * 0.3, s * 0.07, EMBER);
      rod(k, x + s * 0.04, y - s * 0.3, x - s * 0.06, y - s * 0.05, s * 0.06, EMBER);
      return;
    case 'iceSpike':
      for (const [dx, h, lean] of [[-0.3, 0.8, -0.14], [0.04, 1.25, 0.04], [0.34, 0.6, 0.18]])
        block(k, x + dx * s, y, s, [[-0.14, 0], [-0.1, -h * 0.7], [lean, -h], [0.13, -h * 0.66], [0.15, 0]], ICE);
      glow(k, x, y - s * 0.5, s * 0.8, '150,255,240', 0.2);
      return;
    case 'snowMound':
      for (const [dx, rx, ry] of [[-0.25, 0.45, 0.24], [0.28, 0.36, 0.2], [0.02, 0.5, 0.32]]) ball(k, x + dx * s, y - ry * s * 0.6, rx * s, ry * s, ['#ffffff', '#cfeef2', '#7fb2c8']);
      return;
    case 'frostFan':
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * (0.16 + (i / 6) * 0.68);
        const [ex, ey] = [x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.95];
        rod(k, x, y, ex, ey, s * 0.07, ICE);
        sparkle(k, ex, ey, s * 0.09, 0.9);
      }
      return;
    case 'iceBlock':
      block(k, x, y, s, [[-0.46, 0], [-0.46, -0.6], [-0.2, -0.82], [0.46, -0.72], [0.46, -0.08]], ICE, 3);
      gloss(k, x - s * 0.18, y - s * 0.55, s * 0.18, s * 0.07, -0.6, 0.8);
      return;
    case 'anchor':
      rod(k, x, y - s * 1.1, x, y - s * 0.1, s * 0.14, RUST);
      rod(k, x - s * 0.3, y - s * 0.85, x + s * 0.3, y - s * 0.85, s * 0.11, RUST);
      arcRing(k, x, y - s * 0.45, s * 0.44, s * 0.4, 0.15, Math.PI - 0.15, RUST[1], s * 0.13);
      arcRing(k, x, y - s * 1.2, s * 0.11, s * 0.11, 0, TAU, RUST[0], s * 0.07);
      return;
    case 'lantern':
      rod(k, x, y, x, y - s * 0.95, s * 0.09, WOOD);
      glow(k, x + s * 0.2, y - s * 0.72, s * 0.75, '255,214,120', 0.55);
      block(k, x + s * 0.2, y - s * 0.55, s, [[-0.13, 0], [-0.16, -0.3], [0.16, -0.3], [0.13, 0]], LAMP);
      rod(k, x, y - s * 0.95, x + s * 0.2, y - s * 0.87, s * 0.05, WOOD);
      return;
    case 'barrel':
      for (const [dx, size] of [[-0.24, 1], [0.3, 0.8]]) {
        ball(k, x + dx * s, y - s * 0.34 * size, s * 0.26 * size, s * 0.36 * size, WOOD);
        for (const at of [0.18, 0.5]) arcRing(k, x + dx * s, y - s * at * size, s * 0.24 * size, s * 0.08 * size, 0, Math.PI, RUST[0], s * 0.045);
      }
      return;
    case 'cannon':
      rod(k, x - s * 0.35, y - s * 0.3, x + s * 0.45, y - s * 0.62, s * 0.3, RUST);
      ball(k, x + s * 0.46, y - s * 0.62, s * 0.08, s * 0.14, ['#3a5560', '#1a2c36', '#08131c'], -0.4);
      for (const dx of [-0.25, 0.1]) ball(k, x + dx * s, y - s * 0.14, s * 0.14, s * 0.14, WOOD);
      return;
    case 'ribs':
      for (let i = 0; i < 4; i++) {
        const px = x - s * 0.4 + i * s * 0.26;
        k.lineCap = 'round';
        for (const [color, w] of [[WOOD[2], 0.13], [WOOD[1], 0.07]] as const) {
          k.strokeStyle = color;
          k.lineWidth = s * w;
          k.beginPath();
          k.moveTo(px, y);
          k.quadraticCurveTo(px - s * 0.22, y - s * (0.75 - i * 0.08), px + s * 0.14, y - s * (1 - i * 0.14));
          k.stroke();
        }
      }
      return;
    case 'coil':
      rod(k, x, y, x, y - s * 0.95, s * 0.16, GEM);
      for (let i = 0; i < 4; i++) arcRing(k, x, y - s * (0.25 + i * 0.2), s * 0.22, s * 0.08, 0, TAU, VOLT[1], s * 0.05);
      glow(k, x, y - s * 1.05, s * 0.6, '120,220,255', 0.6);
      ball(k, x, y - s * 1.05, s * 0.16, s * 0.16, VOLT);
      return;
    case 'glowStalk':
      for (const [dx, h] of [[-0.25, 0.9], [0.05, 1.2], [0.3, 0.65]]) {
        rod(k, x + dx * s, y, x + dx * s * 1.5, y - h * s, s * 0.07, NEON);
        glow(k, x + dx * s * 1.5, y - h * s, s * 0.35, '255,120,230', 0.55);
        ball(k, x + dx * s * 1.5, y - h * s, s * 0.11, s * 0.11, NEON);
      }
      return;
    case 'jellySmall':
      for (const [dx, h, r] of [[-0.15, 1.05, 0.3], [0.3, 0.6, 0.2]]) {
        const [px, py] = [x + dx * s, y - h * s];
        glow(k, px, py, s * r * 2.4, '200,130,255', 0.35);
        for (let i = -2; i <= 2; i++) rod(k, px + i * s * r * 0.35, py, px + i * s * r * 0.5 + (rand() - 0.5) * s * 0.1, py + s * r * 1.5, s * 0.03, NEON);
        solid(k, (c) => { c.beginPath(); c.ellipse(px, py, s * r, s * r * 0.85, 0, Math.PI, TAU); c.closePath(); }, NEON, [px - s * r, py - s * r, s * r * 2, s * r], 2);
      }
      return;
    case 'prism':
      glow(k, x, y - s * 0.6, s * 0.9, '190,110,255', 0.3);
      block(k, x, y, s, [[-0.3, -0.25], [0, -1.15], [0.3, -0.55], [0.14, 0], [-0.14, 0]], NEON);
      block(k, x + s * 0.34, y, s, [[-0.14, 0], [0, -0.6], [0.16, -0.2], [0.08, 0]], VOLT);
      return;
    case 'goldPillar':
      block(k, x, y, s, [[-0.2, 0], [-0.2, -1.05], [0.2, -1.05], [0.2, 0]], ['#f4ecd6', '#a9a0b8', '#453a6c']);
      for (const at of [0, 1.05]) block(k, x, y - at * s, s, [[-0.32, 0.06], [-0.32, -0.08], [0.32, -0.08], [0.32, 0.06]], GOLD);
      pearl(k, x, y - s * 1.22, s * 0.11);
      return;
    case 'crystal':
      glow(k, x, y - s * 0.5, s * 0.9, '130,140,255', 0.35);
      for (const [dx, h, lean] of [[-0.3, 0.7, -0.2], [0.02, 1.2, 0], [0.32, 0.85, 0.22]])
        block(k, x + dx * s, y, s, [[-0.13, 0], [-0.15, -h * 0.75], [lean, -h], [0.15, -h * 0.72], [0.13, 0]], GEM);
      return;
    case 'ringRelic':
      block(k, x, y, s, [[-0.3, 0], [-0.22, -0.22], [0.22, -0.22], [0.3, 0]], ['#f4ecd6', '#a9a0b8', '#453a6c']);
      glow(k, x, y - s * 0.7, s * 0.7, '255,215,120', 0.4);
      arcRing(k, x, y - s * 0.7, s * 0.42, s * 0.5, 0, TAU, GOLD[2], s * 0.16);
      arcRing(k, x, y - s * 0.7, s * 0.42, s * 0.5, 0, TAU, GOLD[1], s * 0.09);
      arcRing(k, x, y - s * 0.7, s * 0.42, s * 0.5, Math.PI, Math.PI * 1.6, GOLD[0], s * 0.05);
      return;
    case 'obelisk':
      block(k, x, y, s, [[-0.24, 0], [-0.15, -1.05], [0, -1.3], [0.15, -1.05], [0.24, 0]], GEM, 3);
      for (let i = 0; i < 3; i++) sparkle(k, x, y - s * (0.3 + i * 0.3), s * 0.1, 0.95);
      block(k, x, y - s * 1.05, s, [[-0.16, 0], [0, -0.26], [0.16, 0]], GOLD);
  }
}

/** Vật lớn ở chân trời: xa nên chìm một phần vào màu nước. */
function hero(k: Ctx, kind: Hero, x: number, y: number, s: number, rand: () => number) {
  switch (kind) {
    case 'smoker':
      for (const [dx, size] of [[-1.1, 0.8], [0, 1.4], [1.2, 0.65]]) prop(k, 'chimney', x + dx * s, y, s * size * 1.2, rand);
      return;
    case 'ridge':
      block(k, x, y, s, [[-2.6, 0.1], [-1.7, -0.9], [-1, -0.5], [-0.2, -1.5], [0.7, -0.7], [1.5, -1.15], [2.6, 0.1]], BASALT, 3);
      for (const [a, b] of [[-0.2, -1.4], [1.5, -1.05], [-1.7, -0.82]]) rod(k, x + a * s, y + b * s, x + (a + 0.2) * s, y - s * 0.2, s * 0.09, EMBER);
      return;
    case 'iceArch':
      k.lineCap = 'round';
      for (const [color, w] of [[ICE[2], 0.6], [ICE[1], 0.4], [ICE[0], 0.12]] as const) arcRing(k, x, y, s * 1.7, s * 1.5, Math.PI, TAU, color, s * w);
      for (let i = 0; i < 7; i++) block(k, x + Math.cos(Math.PI * (1.12 + i * 0.125)) * s * 1.55, y + Math.sin(Math.PI * (1.12 + i * 0.125)) * s * 1.36, s, [[-0.1, 0], [0.1, 0], [0, 0.4]], ICE, 0);
      return;
    case 'glacierWall':
      for (let i = -3; i <= 3; i++) {
        const h = 0.7 + rand() * 0.9;
        block(k, x + i * s * 0.62, y, s, [[-0.4, 0.1], [-0.34, -h * 0.8], [rand() * 0.3 - 0.15, -h], [0.36, -h * 0.72], [0.4, 0.1]], ICE);
      }
      return;
    case 'wreck':
      block(k, x, y, s, [[-2.1, -0.95], [-1.4, -0.75], [1.3, -0.8], [2.2, -1.3], [1.6, 0.1], [-1.3, 0.1]], WOOD, 3);
      for (const dy of [-0.55, -0.28]) rod(k, x - s * 1.5, y + dy * s, x + s * 1.7, y + (dy - 0.08) * s, s * 0.07, RUST);
      for (let i = -1; i <= 1; i++) {
        glow(k, x + i * s * 0.7, y - s * 0.45, s * 0.35, '255,210,110', 0.6);
        ball(k, x + i * s * 0.7, y - s * 0.45, s * 0.11, s * 0.11, LAMP);
      }
      rod(k, x - s * 0.3, y - s * 0.8, x - s * 0.55, y - s * 1.9, s * 0.13, WOOD);
      return;
    case 'mast':
      rod(k, x, y, x + s * 0.25, y - s * 2.3, s * 0.2, WOOD);
      rod(k, x - s * 0.75, y - s * 1.55, x + s * 1.05, y - s * 1.8, s * 0.12, WOOD);
      block(k, x, y, s, [[-0.6, -1.55], [0.95, -1.76], [0.75, -0.7], [0.4, -1.0], [0.1, -0.65], [-0.2, -0.95], [-0.5, -0.75]], ['#e8f0e4', '#9fb9ae', '#4d6d72']);
      glow(k, x + s * 1.05, y - s * 1.6, s * 0.45, '255,214,120', 0.7);
      ball(k, x + s * 1.05, y - s * 1.62, s * 0.13, s * 0.17, LAMP);
      block(k, x, y, s, [[-1.6, 0.1], [-0.9, -0.45], [0.9, -0.35], [1.6, 0.1]], WOOD);
      return;
    case 'bigJelly':
      prop(k, 'jellySmall', x, y + s * 0.9, s * 2, rand);
      return;
    case 'vortex':
      glow(k, x, y - s * 0.8, s * 1.8, '140,170,255', 0.45);
      for (let i = 0; i < 5; i++) arcRing(k, x, y - s * 0.8, s * (1.6 - i * 0.28), s * (0.9 - i * 0.16), i * 1.3, i * 1.3 + 4.6, i % 2 ? 'rgba(235,245,255,.8)' : 'rgba(150,130,255,.85)', s * (0.14 - i * 0.015));
      return;
    case 'temple':
      block(k, x, y, s, [[-2, 0.1], [-2, -0.18], [2, -0.18], [2, 0.1]], GOLD);
      for (let i = -2; i <= 2; i++) block(k, x + i * s * 0.7, y - s * 0.18, s, [[-0.14, 0], [-0.14, -1], [0.14, -1], [0.14, 0]], ['#f4ecd6', '#a9a0b8', '#453a6c']);
      block(k, x, y - s * 1.18, s, [[-1.9, 0], [-1.9, -0.18], [0, -0.85], [1.9, -0.18], [1.9, 0]], GOLD, 3);
      pearl(k, x, y - s * 1.55, s * 0.2);
      return;
    case 'colossus':
      block(k, x, y, s, [[-1.3, 0.1], [-0.95, -1.1], [-0.5, -1.25], [-0.45, -1.75], [0, -2.05], [0.45, -1.75], [0.5, -1.25], [0.95, -1.1], [1.3, 0.1]], GEM, 3);
      for (const dx of [-0.17, 0.17]) {
        glow(k, x + dx * s, y - s * 1.6, s * 0.28, '255,220,120', 0.9);
        ball(k, x + dx * s, y - s * 1.6, s * 0.07, s * 0.05, GOLD);
      }
      for (const [color, w] of [[GOLD[2], 0.13], [GOLD[1], 0.07]] as const) arcRing(k, x, y - s * 1.75, s * 0.72, s * 0.72, Math.PI * 1.1, Math.PI * 1.9, color, s * w);
  }
}

/** Hoạ tiết trên đường cát, từ chân trời tới bàn. */
function floorDecal(k: Ctx, kind: Floor, f: Field, rand: () => number) {
  const top = horizonOf(f);
  const { cell, cx, boardTop } = f;
  const span = boardTop - top;
  k.save();
  k.lineCap = k.lineJoin = 'round';
  if (kind === 'spiral') for (let i = 0; i < 6; i++) arcRing(k, cx, top + span * 0.55, cell * (0.3 + i * 0.36), cell * (0.11 + i * 0.13), i, i + 4.4, i % 2 ? 'rgba(255,224,140,.5)' : 'rgba(170,160,255,.5)', cell * 0.045);
  const n = kind === 'tiles' ? 22 : kind === 'planks' ? 9 : 16;
  for (let i = 0; i < n && kind !== 'spiral'; i++) {
    const d = (i + rand()) / n;
    const y = top + cell * 0.2 + span * d;
    const s = cell * (0.25 + 0.75 * d);
    const x = cx + (rand() - 0.5) * cell * (2.6 + d * 2.6);
    switch (kind) {
      case 'cracks':
      case 'arcs': {
        const pts: Pt[] = [[x - s * 0.5, y], [x - s * 0.15, y + (rand() - 0.5) * s * 0.3], [x + s * 0.1, y + (rand() - 0.5) * s * 0.3], [x + s * 0.5, y + (rand() - 0.5) * s * 0.2]];
        for (const [color, w] of kind === 'cracks' ? ([['rgba(40,12,16,.65)', 0.12], ['rgba(255,164,40,.95)', 0.045]] as const) : ([['rgba(190,90,255,.55)', 0.09], ['rgba(230,250,255,.9)', 0.025]] as const)) {
          k.strokeStyle = color;
          k.lineWidth = s * w;
          k.beginPath();
          pts.forEach(([px, py], j) => (j ? k.lineTo(px, py) : k.moveTo(px, py)));
          k.stroke();
        }
        break;
      }
      case 'ash':
        ball(k, x, y, s * 0.2, s * 0.09, BASALT);
        break;
      case 'snow':
        k.fillStyle = 'rgba(250,255,255,.6)';
        ellipse(x, y, s * 0.55, s * 0.14)(k);
        k.fill();
        break;
      case 'frost':
        k.strokeStyle = 'rgba(225,255,255,.75)';
        k.lineWidth = Math.max(1, s * 0.03);
        for (let a = 0; a < 3; a++) {
          const [dx, dy] = [Math.cos((a * Math.PI) / 3) * s * 0.3, Math.sin((a * Math.PI) / 3) * s * 0.13];
          k.beginPath();
          k.moveTo(x - dx, y - dy);
          k.lineTo(x + dx, y + dy);
          k.stroke();
        }
        break;
      case 'planks':
        k.save();
        k.translate(x, y);
        k.rotate((rand() - 0.5) * 0.5);
        solid(k, (c) => { c.beginPath(); c.roundRect(-s * 0.6, -s * 0.09, s * 1.2, s * 0.18, s * 0.04); }, WOOD, [-s * 0.6, -s * 0.09, s * 1.2, s * 0.18], 1);
        k.restore();
        break;
      case 'coins':
        for (let j = 0; j < 3; j++) ball(k, x + (j - 1) * s * 0.17, y + (j % 2) * s * 0.06, s * 0.1, s * 0.055, GOLD);
        break;
      case 'spores':
        glow(k, x, y, s * 0.35, i % 2 ? '255,120,220' : '120,230,255', 0.55);
        break;
      case 'tiles':
        block(k, x, y, s, [[-0.26, 0], [0, -0.12], [0.26, 0], [0, 0.12]], i % 3 ? ['#e8e0f4', '#8f86b8', '#3f356a'] : GOLD, 1);
    }
  }
  k.restore();
}

/** Toàn bộ cảnh phụ của một màn, vẽ một lần vào lớp đứng yên. */
export function paintScene(k: Ctx, f: Field, scene: Scene, haze: string) {
  const { W, H, cell, boardTop } = f;
  const top = horizonOf(f);
  const rand = rng(scene.seed);
  hero(k, scene.hero, W * scene.heroAt, top + cell * 0.45, cell * 0.62, rand);
  // càng sâu, vật xa càng chìm
  const fade = k.createLinearGradient(0, top - cell * 2, 0, top + cell);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.65, haze);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  k.save();
  k.globalAlpha = 0.18 + scene.depth * 0.4;
  k.fillStyle = fade;
  k.fillRect(0, top - cell * 2, W, cell * 3);
  k.restore();
  floorDecal(k, scene.floor, f, rand);
  // hai bên: xen kẽ hai loại đạo cụ, càng gần càng lớn
  const slots = [0.2, 0.55, 0.95];
  for (const side of [-1, 1])
    slots.forEach((t, i) => {
      const y = top + (boardTop - top) * t + (rand() - 0.5) * cell * 0.3;
      const size = cell * (0.5 + t * 0.4);
      const x = side < 0 ? cell * (0.3 + rand() * 0.35) : W - cell * (0.3 + rand() * 0.35);
      prop(k, scene.props[(i + (side > 0 ? 1 : 0)) % 2], x, y, size, rand);
    });
  // sắc độ ánh sáng riêng của màn
  const [rgb, alpha] = scene.light;
  const tint = k.createLinearGradient(0, 0, W * 0.5, H);
  tint.addColorStop(0, `rgba(${rgb},${alpha * 1.5})`);
  tint.addColorStop(1, `rgba(${rgb},${alpha * 0.5})`);
  k.fillStyle = tint;
  k.fillRect(0, 0, W, H);
  if (scene.depth > 0.5) {
    k.fillStyle = `rgba(4,8,36,${(scene.depth - 0.5) * 0.5})`;
    k.fillRect(0, 0, W, H);
  }
}

/** Hạt môi trường, vẽ mỗi khung hình (rất nhẹ: chỉ hình tròn và vệt). */
export function particles(c: Ctx, kind: Particle, W: number, H: number, now: number, count: number) {
  const rand = rng(97);
  c.save();
  for (let i = 0; i < count; i++) {
    const bx = rand() * W;
    const by = rand() * H;
    const r = 0.8 + rand() * 2;
    const speed = 6 + (i % 5) * 4;
    const down = kind === 'snow' || kind === 'silt';
    let x = bx + Math.sin(now * 0.6 + i) * 12;
    let y = (((by + now * speed * (down ? 1 : -1.4)) % H) + H) % H;
    if (kind === 'swirl') {
      const a = now * (0.4 + (i % 3) * 0.15) + i;
      const d = (i / count) * W * 0.6;
      [x, y] = [W / 2 + Math.cos(a) * d, H * 0.32 + Math.sin(a) * d * 0.45];
    }
    if (kind === 'bubbles') {
      c.strokeStyle = 'rgba(230,255,255,.55)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, r * 1.6, 0, TAU);
      c.stroke();
    } else if (kind === 'sparks') {
      if ((now * 2 + i * 0.37) % 1 > 0.35) continue;
      c.strokeStyle = i % 2 ? 'rgba(180,240,255,.95)' : 'rgba(255,150,240,.95)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - r * 2, y);
      c.lineTo(x, y - r);
      c.lineTo(x - r * 0.5, y + r);
      c.lineTo(x + r * 2, y);
      c.stroke();
    } else {
      const rgb = kind === 'embers' ? '255,170,60' : kind === 'snow' ? '245,255,255' : kind === 'silt' ? '214,226,200' : i % 2 ? '255,220,140' : '190,170,255';
      c.fillStyle = `rgba(${rgb},${kind === 'silt' ? 0.4 : 0.55 + Math.sin(now * 2 + i) * 0.3})`;
      c.beginPath();
      c.arc(x, y, kind === 'snow' ? r * 1.1 : r, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}
