/** Skin mua trong Shop: màu thềm 5×4, áo giáp/phụ kiện cho quân và hiệu ứng ghép. */
import type { BoardSkin, FxSkin, ItemId, UnitSkin } from '../game/shopCatalog.ts';
import { contactShadow, ellipse, gloss, paintUnit, pearl, pedestal, PEARL_BASE, rng, solid, sparkle, tierBack, tierFront, UNIT_TOP, type Ctx, type Tone, type UnitBase, type UnitId } from './reefArt.ts';
import { paintTerrace } from './diorama.ts';
import { getSprite, unitArt } from './spriteLoader.ts';

const TAU = Math.PI * 2;

export interface BoardTheme {
  top: Tone;
  side: Tone;
  recess: string;
  /** [sáng, tối] cho ô chẵn và ô lẻ. */
  even: [string, string];
  odd: [string, string];
  /** Rim-light trong lòng ô. */
  rim: string;
  /** Màu đèn hắt trong khe đá (r,g,b). */
  glow: string;
  moss?: Tone;
  /** Đế quân ăn tông bàn. */
  base: UnitBase;
  motif?: 'pearl' | 'kelp' | 'ice' | 'neon' | 'gold';
}

const MOSS: Tone = ['#d8ffa8', '#58a94e', '#1f5a34'];

export const BOARDS: Record<BoardSkin, BoardTheme> = {
  // Đá san hô vôi ấm, lòng ô ngọc tự nhiên.
  sunrise: { top: ['#fff3d6', '#dcbd90', '#96725c'], side: ['#b08e6c', '#d0b088', '#54403a'], recess: '#564238', even: ['#b9d3c0', '#7fa393'], odd: ['#a6c4b6', '#6c9086'], rim: 'rgba(200,255,235,.75)', glow: '90,240,215', moss: MOSS, base: PEARL_BASE },
  pearlBay: { top: ['#ffffff', '#d9d2ea', '#837aa8'], side: ['#8a82b4', '#bdb4da', '#443d6c'], recess: '#4f4876', even: ['#eae4f4', '#b3a9d0'], odd: ['#dbe4f6', '#9daacd'], rim: 'rgba(255,255,255,.9)', glow: '200,220,255', base: { top: ['#ffffff', '#eee4f6', '#a99cc8'], side: ['#cfc2e4', '#f4ecfa', '#665a8e'], ring: 'rgba(255,255,255,.9)' }, motif: 'pearl' },
  kelp: { top: ['#cdf2bc', '#57a878', '#1f5c48'], side: ['#2f7a5a', '#4ea878', '#0c3a30'], recess: '#10362c', even: ['#86bf8c', '#427a5e'], odd: ['#6fae84', '#336852'], rim: 'rgba(190,255,190,.7)', glow: '140,255,160', moss: MOSS, base: { top: ['#f4ffe6', '#b9dea0', '#4f8450'], side: ['#6fa66a', '#a8d494', '#1f4c34'], ring: 'rgba(230,255,200,.9)' }, motif: 'kelp' },
  crystalIce: { top: ['#ffffff', '#a2d6f4', '#3a6cab'], side: ['#4c8cc4', '#8cc8ec', '#1d3f74'], recess: '#22486e', even: ['#c4e8f8', '#74b0d8'], odd: ['#aedcf4', '#5c96c4'], rim: 'rgba(255,255,255,.95)', glow: '140,220,255', base: { top: ['#ffffff', '#cdeeff', '#6aa8d8'], side: ['#8ecaf0', '#d6f2ff', '#2f66a0'], ring: 'rgba(255,255,255,.95)' }, motif: 'ice' },
  neon: { top: ['#4c3c92', '#2a1c62', '#100a30'], side: ['#1e1452', '#33227a', '#07041c'], recess: '#080520', even: ['#241a58', '#130d36'], odd: ['#18205a', '#0c1238'], rim: 'rgba(120,230,255,.6)', glow: '255,90,210', base: { top: ['#5a4aa8', '#261a5c', '#0e0830'], side: ['#1a1148', '#35267e', '#06031a'], ring: '#62f2ff', glow: true }, motif: 'neon' },
  goldCity: { top: ['#fff4bc', '#dca53a', '#784808'], side: ['#9c6a16', '#d8a638', '#4e2c06'], recess: '#543408', even: ['#f0dc9e', '#bc9848'], odd: ['#e4cc86', '#a88236'], rim: 'rgba(255,250,200,.85)', glow: '255,205,80', base: { top: ['#fffbe0', '#f4cf68', '#9a6410'], side: ['#c08a20', '#ffe290', '#6a4006'], ring: 'rgba(255,255,220,.95)' }, motif: 'gold' },
};

/** Trang trí viền thềm theo chủ đề, đặt tại các điểm trên vành. `s` = cỡ một ô. */
export function rimDecor(c: Ctx, skin: BoardSkin, points: [number, number][], s: number) {
  const motif = BOARDS[skin].motif;
  if (!motif) return;
  points.forEach(([x, y], i) => {
    if (motif === 'pearl') pearl(c, x, y, s * (i % 3 === 0 ? 0.1 : 0.07));
    else if (motif === 'kelp') {
      for (const side of [-1, 1]) solid(c, ellipse(x + side * s * 0.07, y - s * 0.05, s * 0.11, s * 0.045, side * -0.7), ['#d9ffb0', '#4fbf6a', '#1c6b3a'], [x - s * 0.18, y - s * 0.12, s * 0.36, s * 0.14], 1);
    } else if (motif === 'ice') {
      const h = s * (i % 2 ? 0.2 : 0.28);
      solid(c, (k) => { k.beginPath(); k.moveTo(x, y - h); k.lineTo(x + s * 0.07, y - h * 0.4); k.lineTo(x, y + s * 0.05); k.lineTo(x - s * 0.07, y - h * 0.4); k.closePath(); }, ['#ffffff', '#aee6ff', '#4a8fd0'], [x - s * 0.07, y - h, s * 0.14, h], 1.5);
    } else if (motif === 'neon') {
      const rgb = i % 2 ? '255,80,200' : '70,235,255';
      c.save();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 0, x, y, s * 0.28);
      g.addColorStop(0, `rgba(${rgb},.95)`);
      g.addColorStop(0.25, `rgba(${rgb},.5)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6);
      c.restore();
    } else {
      solid(c, ellipse(x, y, s * 0.085, s * 0.075), i % 2 ? ['#ffe4ee', '#ff5a86', '#8a1f4a'] : ['#e9fffb', '#3fd8c8', '#0d6478'], [x - s * 0.09, y - s * 0.08, s * 0.18, s * 0.16], 1);
      sparkle(c, x - s * 0.02, y - s * 0.04, s * 0.07, 0.9);
    }
  });
}

/** Ảnh thu nhỏ một bệ đá 5×4 cho Shop: cùng hàm vẽ với trong trận. */
export function boardThumb(c: Ctx, w: number, h: number, skin: BoardSkin) {
  const cell = Math.min((w - 10) / 5.45, (h - 8) / 4.2);
  const rowH = cell * 0.78;
  const depth = cell * 0.5;
  const top = (h - rowH * 4.26 - depth) / 2 + rowH * 0.13;
  const project = (x: number, y: number): [number, number] => [w / 2 + (x - 2.5) * cell * (0.86 + 0.035 * y), top + y * rowH];
  paintTerrace(c, skin, { project, cell, depth, rowH });
}

// ── Skin chiến binh ──
const TINTS: Partial<Record<UnitSkin, [number, string][]>> = {
  amber: [[0, 'rgba(255,238,150,.62)'], [0.5, 'rgba(255,150,20,.5)'], [1, 'rgba(150,60,0,.45)']],
  quartz: [[0, 'rgba(225,190,255,.66)'], [0.5, 'rgba(140,80,240,.55)'], [1, 'rgba(20,200,180,.62)']],
  solar: [[0, 'rgba(255,255,215,.85)'], [0.4, 'rgba(255,196,30,.66)'], [1, 'rgba(225,80,10,.55)']],
};

let buffer: HTMLCanvasElement | null = null;

/** Thân quân (đã đổi màu nếu có skin), vẽ trong hệ toạ độ hộp 100×100 hiện hành. */
function body(c: Ctx, id: UnitId, t: number, webp: HTMLImageElement | undefined, skin: UnitSkin) {
  const draw = (k: Ctx) => (webp ? k.drawImage(webp, -50, -100, 100, 100) : paintUnit(k, id, t));
  const tint = TINTS[skin];
  if (!tint) return void draw(c);
  const m = c.getTransform();
  const scale = Math.max(0.2, Math.hypot(m.a, m.b));
  buffer ??= document.createElement('canvas');
  const w = Math.ceil(140 * scale);
  const h = Math.ceil(140 * scale);
  if (buffer.width < w || buffer.height < h) {
    buffer.width = Math.max(buffer.width, w);
    buffer.height = Math.max(buffer.height, h);
  }
  const k = buffer.getContext('2d')!;
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.globalCompositeOperation = 'source-over';
  k.clearRect(0, 0, buffer.width, buffer.height);
  k.setTransform(scale, 0, 0, scale, 70 * scale, 120 * scale);
  draw(k);
  k.globalCompositeOperation = 'source-atop';
  const g = k.createLinearGradient(-45, -95, 45, 5);
  for (const [at, color] of tint) g.addColorStop(at, color);
  k.fillStyle = g;
  k.fillRect(-70, -120, 140, 140);
  c.drawImage(buffer, 0, 0, w, h, -70, -120, 140, 140);
}

function flower(c: Ctx, x: number, y: number, r: number, tone: Tone) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    solid(c, ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.52, r * 0.36, a), tone, [x - r, y - r, r * 2, r * 2], 1);
  }
  solid(c, ellipse(x, y, r * 0.34, r * 0.34), ['#fff6c9', '#ffc94d', '#b5661a'], [x - r / 3, y - r / 3, r * 0.66, r * 0.66], 0);
}

/** Quân kèm skin: hào quang sau lưng, thân đổi màu, phụ kiện phía trước. */
export function paintSkinned(c: Ctx, id: UnitId, t: number, skin: UnitSkin, tier = 0) {
  const art = unitArt(id, tier, skin);
  if (art?.ownSkin) return void c.drawImage(art.img, -50, -100, 100, 100);
  const top = UNIT_TOP[id];
  if (skin === 'solar') {
    c.save();
    c.translate(0, top + 24);
    for (let i = 0; i < 12; i++) {
      c.rotate(TAU / 12);
      c.fillStyle = i % 2 ? 'rgba(255,220,90,.9)' : 'rgba(255,150,30,.75)';
      c.beginPath();
      c.moveTo(-6, -30);
      c.lineTo(0, i % 2 ? -52 : -60);
      c.lineTo(6, -30);
      c.fill();
    }
    c.restore();
  }
  body(c, id, t, art?.img, skin);
  if (skin === 'amber') {
    for (const [x, y, r] of [[-30, -34, 7], [31, -30, 6], [0, -12, 7]]) {
      solid(c, ellipse(x, y, r, r * 1.15), ['#fff3c0', '#ff9f1c', '#8f3f06'], [x - r, y - r, r * 2, r * 2], 1.5);
      gloss(c, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.25);
    }
  } else if (skin === 'quartz') {
    for (const [x, y, h, lean] of [[-33, -26, 26, -0.6], [33, -26, 26, 0.6], [-20, top + 14, 18, -0.35]]) {
      c.save();
      c.translate(x, y);
      c.rotate(lean);
      solid(c, (k) => { k.beginPath(); k.moveTo(0, -h); k.lineTo(h * 0.28, -h * 0.55); k.lineTo(h * 0.16, 0); k.lineTo(-h * 0.16, 0); k.lineTo(-h * 0.28, -h * 0.55); k.closePath(); }, ['#ffffff', '#c79bff', '#12a39a'], [-h * 0.3, -h, h * 0.6, h], 1.5);
      c.restore();
    }
    sparkle(c, 26, top + 16, 8, 0.95);
  } else if (skin === 'festival') {
    flower(c, -23, top + 17, 13, ['#ffe0ec', '#ff6a9a', '#a82a63']);
    flower(c, -34, top + 32, 8, ['#e3c8ff', '#9d6be8', '#4c2e9a']);
    flower(c, -8, top + 8, 8, ['#c5fff0', '#2fc9b4', '#0d6478']);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.18 + (i / 6) * 0.64);
      pearl(c, Math.cos(a) * 30, -32 + Math.sin(a) * 26, i === 3 ? 6 : 4);
    }
  } else if (skin === 'solar') {
    const gold: Tone = ['#fff8c8', '#ffc22e', '#a85a08'];
    solid(c, (k) => { k.beginPath(); k.moveTo(-15, top + 12); k.quadraticCurveTo(-12, top - 4, 0, top - 14); k.quadraticCurveTo(12, top - 4, 15, top + 12); k.quadraticCurveTo(0, top + 4, -15, top + 12); }, gold, [-15, top - 14, 30, 26], 2);
    solid(c, ellipse(0, top + 1, 4.5, 5.5), ['#fff', '#ff5a5a', '#8a1030'], [-5, top - 5, 10, 11], 0);
    for (const s of [-1, 1]) solid(c, ellipse(s * 33, -26, 11, 7, s * 0.6), gold, [s * 33 - 11, -33, 22, 14], 2);
    sparkle(c, -28, top + 12, 7, 0.95);
  }
}

/** Ảnh quân trên đế cấp bậc, dùng cho Đội Quân và Shop. `s` = bề rộng một ô. */
export function unitCard(c: Ctx, x: number, y: number, s: number, id: UnitId, tier: number, skin: UnitSkin) {
  c.save();
  c.translate(x, y);
  pedestal(c, tier, s * 0.43);
  const k = (s / 100) * (0.64 + tier * 0.022);
  c.translate(0, s * 0.02);
  c.scale(k, k);
  const own = unitArt(id, tier, skin)?.ownTier;
  if (!own) tierBack(c, tier);
  paintSkinned(c, id, 0.6, skin, tier);
  if (!own) tierFront(c, tier, UNIT_TOP[id]);
  c.restore();
}

// ── Hiệu ứng ghép ──
export const FX_COLOR: Record<FxSkin, string[]> = {
  bubble: ['190,255,250'],
  blossom: ['255,130,180', '255,215,120', '200,150,255'],
  meteor: ['130,200,255', '255,255,255', '110,240,255'],
  jade: ['90,255,170', '210,255,225'],
  aurora: ['255,215,90', '255,150,210', '130,255,220', '190,150,255'],
};

/** Hiệu ứng riêng của skin tại (x, y), tiến độ p từ 0 đến 1. Mặc định (bubble) đã có sẵn trong battleCanvas. */
export function paintFx(c: Ctx, fx: FxSkin, x: number, y: number, s: number, p: number, seed: number) {
  const colors = FX_COLOR[fx];
  const rand = rng(seed + 3);
  const fade = Math.max(0, 1 - p);
  const ease = 1 - (1 - p) ** 2;
  c.save();
  c.lineCap = 'round';
  if (fx === 'bubble') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rand();
      const d = s * (0.3 + ease * (0.35 + rand() * 0.45));
      const r = s * (0.04 + rand() * 0.07) * fade + 1;
      c.strokeStyle = `rgba(235,255,255,${fade})`;
      c.fillStyle = `rgba(180,250,255,${fade * 0.5})`;
      c.lineWidth = 1.5;
      ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - p * s * 0.2, r, r)(c);
      c.fill();
      c.stroke();
    }
  } else if (fx === 'blossom') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + p * 2.4;
      const d = s * (0.25 + ease * (0.4 + rand() * 0.45));
      c.fillStyle = `rgba(${colors[i % 3]},${fade})`;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d * 0.7 + p * p * s * 0.3;
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * TAU + a;
        ellipse(px + Math.cos(b) * s * 0.06, py + Math.sin(b) * s * 0.06, s * 0.055, s * 0.04, b)(c);
        c.fill();
      }
      c.fillStyle = `rgba(255,250,220,${fade})`;
      ellipse(px, py, s * 0.03, s * 0.03)(c);
      c.fill();
    }
  } else if (fx === 'meteor') {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + rand();
      const d = s * (0.15 + ease * 1.05);
      const tail = s * 0.45 * fade;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d * 0.75;
      c.strokeStyle = `rgba(${colors[i % 3]},${fade * 0.85})`;
      c.lineWidth = s * 0.07 * fade + 1;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px - Math.cos(a) * tail, py - Math.sin(a) * tail * 0.75);
      c.stroke();
      sparkle(c, px, py, s * 0.13 * fade, fade);
    }
  } else if (fx === 'jade') {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rand();
      c.strokeStyle = `rgba(${colors[i % 2]},${fade})`;
      c.lineWidth = s * 0.045 + 1;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 1; k <= 4; k++) {
        const d = (s * (0.35 + ease * 0.8) * k) / 4;
        const jit = (rand() - 0.5) * s * 0.3;
        c.lineTo(x + Math.cos(a) * d - Math.sin(a) * jit, y + (Math.sin(a) * d + Math.cos(a) * jit) * 0.75);
      }
      c.stroke();
    }
    c.strokeStyle = `rgba(140,255,200,${fade * 0.8})`;
    ellipse(x, y, s * (0.3 + ease * 0.8), s * (0.22 + ease * 0.55))(c);
    c.stroke();
  } else {
    c.globalCompositeOperation = 'lighter';
    colors.forEach((rgb, i) => {
      c.strokeStyle = `rgba(${rgb},${fade * 0.8})`;
      c.lineWidth = s * 0.09 * fade + 1;
      c.beginPath();
      c.ellipse(x, y, s * (0.25 + ease * (0.55 + i * 0.2)), s * (0.18 + ease * (0.4 + i * 0.13)), 0, p * 4 + i * 1.6, p * 4 + i * 1.6 + 4);
      c.stroke();
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU - p;
      sparkle(c, x + Math.cos(a) * s * (0.3 + ease * 0.7), y - s * 0.3 * ease + Math.sin(a) * s * 0.45, s * 0.14 * fade + 1, fade);
    }
  }
  c.restore();
}

// ── Đạo cụ và rương (tâm tại (0,0), cỡ s) ──
const GOLD: Tone = ['#fff6c4', '#ffc247', '#a85f14'];

export function paintItem(c: Ctx, item: ItemId | 'chest' | 'pearls' | 'shells', x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s / 100, s / 100);
  contactShadow(c, 6, 40, 40, 11, 0.4);
  const art = getSprite('props', item);
  if (art) {
    c.drawImage(art, -50, -50, 100, 100);
    return void c.restore();
  }
  const box = (bx: number, by: number, w: number, h: number, r: number, tone: Tone, rim = 3) =>
    solid(c, (k) => { k.beginPath(); k.roundRect(bx, by, w, h, r); }, tone, [bx, by, w, h], rim);
  if (item === 'hammer') {
    c.rotate(-0.5);
    box(-7, -12, 14, 56, 7, ['#fff3da', '#d79a58', '#7c4a20'], 2);
    box(-34, -42, 68, 36, 13, ['#ffd2b0', '#ff6a86', '#8d2250'], 4);
    for (const dx of [-18, 0, 18]) pearl(c, dx, -24, 6);
    gloss(c, -18, -35, 12, 4);
  } else if (item === 'star') {
    const star = (k: Ctx) => {
      k.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2;
        const r = i % 2 ? 19 : 42;
        k.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      k.closePath();
    };
    solid(c, star, GOLD, [-42, -42, 84, 80], 4);
    gloss(c, -9, -17, 9, 14, 0.4);
    sparkle(c, 27, -28, 12, 0.95);
  } else if (item === 'charge') {
    solid(c, ellipse(0, -2, 34, 34), ['#ffffff', '#b98cff', '#4a249a'], [-34, -36, 68, 68], 5);
    c.fillStyle = '#fff27a';
    c.beginPath();
    for (const [px, py] of [[6, -27], [-17, 4], [-2, 4], [-7, 25], [17, -7], [2, -7]]) c.lineTo(px, py);
    c.fill();
    gloss(c, -13, -20, 11, 7);
  } else if (item === 'shield') {
    const shape = (k: Ctx) => {
      k.beginPath();
      k.moveTo(-36, -32);
      k.quadraticCurveTo(0, -46, 36, -32);
      k.quadraticCurveTo(36, 18, 0, 40);
      k.quadraticCurveTo(-36, 18, -36, -32);
    };
    solid(c, shape, GOLD, [-36, -40, 72, 80], 4);
    solid(c, ellipse(0, -5, 20, 23), ['#e9fffb', '#3fd8c8', '#0d6478'], [-20, -28, 40, 46], 3);
    pearl(c, 0, -6, 9);
    gloss(c, -17, -28, 12, 5);
  } else if (item === 'chest') {
    box(-40, -8, 80, 46, 9, ['#ffd0b8', '#e2697f', '#7d2250'], 4);
    solid(c, (k) => { k.beginPath(); k.moveTo(-40, -8); k.bezierCurveTo(-40, -50, 40, -50, 40, -8); k.closePath(); }, ['#ffe4d8', '#ff8aa0', '#98305c'], [-40, -42, 80, 34], 4);
    for (const bx of [-27, 19]) box(bx, -36, 8, 74, 3, GOLD, 0);
    box(-40, -12, 80, 9, 4, GOLD, 2);
    pearl(c, 0, -7, 10);
    sparkle(c, 30, -34, 12, 0.95);
  } else if (item === 'pearls') {
    solid(c, (k) => { k.beginPath(); k.moveTo(-18, -20); k.bezierCurveTo(-52, 6, -40, 40, 0, 40); k.bezierCurveTo(40, 40, 52, 6, 18, -20); k.closePath(); }, ['#d9fff4', '#3fcab4', '#11666f'], [-44, -20, 88, 60], 4);
    for (const [px, py, r] of [[-13, -24, 13], [12, -26, 14], [0, -35, 12]]) pearl(c, px, py, r);
    box(-21, -19, 42, 9, 4, GOLD, 2);
    pearl(c, 0, 13, 13);
  } else {
    for (const [dx, dy, k] of [[-19, 10, 0.72], [21, 14, 0.66], [1, -6, 1]]) {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (1.08 + (i / 5) * 0.84);
        solid(c, ellipse(dx + Math.cos(a) * 19 * k, dy + 8 * k + Math.sin(a) * 22 * k, 22 * k, 9 * k, a), GOLD, [dx - 40 * k, dy - 30 * k, 80 * k, 55 * k], 2);
      }
      solid(c, ellipse(dx, dy + 13 * k, 20 * k, 10 * k), GOLD, [dx - 20 * k, dy + 3 * k, 40 * k, 20 * k], 2);
    }
    sparkle(c, 22, -28, 11, 0.95);
  }
  c.restore();
}
