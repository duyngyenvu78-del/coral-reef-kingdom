/**
 * Sa bàn 2.5D của màn trận: đáy biển phối cảnh, vách rạn nhiều lớp, bệ đá 5×4, Cổng có chân đế
 * và tiền cảnh mờ. Ánh sáng 40° từ trên-trái; chỉ vẽ, không đụng tới luật chơi.
 */
import type { BoardSkin } from '../game/shopCatalog.ts';
import { surface, type Theme } from './oceanScene.ts';
import { anemone, brainCoral, contactShadow, CORAL, coralBranch, ellipse, gloss, pearl, rng, solid, sparkle, type Ctx, type Tone } from './reefArt.ts';
import { BOARDS, rimDecor } from './skins.ts';
import { getSprite } from './spriteLoader.ts';

const TAU = Math.PI * 2;
type Pt = [number, number];

function poly(k: Ctx, pts: Pt[], r: number) {
  const n = pts.length;
  k.beginPath();
  k.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) k.arcTo(...pts[i], ...pts[(i + 1) % n], r);
  k.closePath();
}

function glowDot(k: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  k.save();
  k.globalCompositeOperation = 'lighter';
  const g = k.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  k.fillStyle = g;
  k.fillRect(x - r, y - r, r * 2, r * 2);
  k.restore();
}

/** Hạt đá/cát mịn rải trong vùng đang clip. */
function grain(k: Ctx, x: number, y: number, w: number, h: number, count: number, seed: number) {
  const rand = rng(seed);
  for (let i = 0; i < count; i++) {
    k.fillStyle = rand() > 0.5 ? 'rgba(255,255,245,.3)' : 'rgba(30,20,40,.16)';
    k.fillRect(x + rand() * w, y + rand() * h, 0.7 + rand() * 1.3, 0.6 + rand());
  }
}

// ───────────────────────── Đáy biển và vách rạn ─────────────────────────

export interface Field {
  W: number;
  H: number;
  cx: number;
  cell: number;
  laneTop: number;
  boardTop: number;
}

export const horizonOf = (f: Field) => f.laneTop + f.cell * 0.28;

/** Nửa bề rộng đường cát tại độ sâu y: hẹp ở chân trời, mở dần về phía bàn. */
function laneHalf(f: Field, y: number) {
  const top = horizonOf(f);
  const t = Math.max(0, (y - top) / Math.max(1, f.boardTop - top));
  return f.cell * (1.95 + 1.15 * Math.min(1.6, t) ** 1.25);
}
const laneMid = (f: Field, y: number) => f.cx + Math.sin((y - horizonOf(f)) / (f.cell * 1.7)) * f.cell * 0.12;

/** Vòng caustics dẹt theo phối cảnh. */
export function caustic(k: Ctx, x: number, y: number, r: number, phase: number) {
  const at = (i: number): Pt => {
    const a = (i / 8) * TAU;
    const wob = 1 + Math.sin(a * 3 + phase) * 0.2;
    return [x + Math.cos(a) * r * wob, y + Math.sin(a) * r * 0.36 * wob];
  };
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  k.beginPath();
  k.moveTo(...mid(at(0), at(1)));
  for (let i = 1; i <= 8; i++) k.quadraticCurveTo(...at(i), ...mid(at(i), at(i + 1)));
  k.stroke();
}

export function paintSeabed(k: Ctx, f: Field, theme: Theme) {
  const { W, H, cell, boardTop } = f;
  const top = horizonOf(f);
  // nền đá tối hai bên đường cát
  const ground = k.createLinearGradient(0, top, 0, H);
  ground.addColorStop(0, `${theme.floor[0]}00`);
  ground.addColorStop(0.14, `${theme.floor[0]}c0`);
  ground.addColorStop(0.3, theme.floor[0]);
  ground.addColorStop(0.62, theme.floor[1]);
  ground.addColorStop(0.82, theme.floor[2]);
  ground.addColorStop(1, theme.floor[3]);
  k.beginPath();
  k.moveTo(0, top + cell * 0.2);
  k.bezierCurveTo(W * 0.3, top - cell * 0.22, W * 0.68, top + cell * 0.12, W, top - cell * 0.1);
  k.lineTo(W, H);
  k.lineTo(0, H);
  k.fillStyle = ground;
  k.fill();

  // đường cát thu hẹp về chân trời
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const y = top + ((H - top) * i) / 14;
    left.push([laneMid(f, y) - laneHalf(f, y), y]);
    right.push([laneMid(f, y) + laneHalf(f, y), y]);
  }
  const path = () => {
    k.beginPath();
    k.moveTo(...left[0]);
    for (const p of left) k.lineTo(...p);
    for (const p of [...right].reverse()) k.lineTo(...p);
    k.closePath();
  };
  const sand = k.createLinearGradient(0, top, 0, H);
  sand.addColorStop(0, 'rgba(255,250,215,.05)');
  sand.addColorStop(0.2, 'rgba(255,240,190,.3)');
  sand.addColorStop(0.55, 'rgba(255,238,185,.5)');
  sand.addColorStop(1, 'rgba(255,235,180,.12)');
  k.save();
  path();
  k.fillStyle = sand;
  k.fill();
  k.clip();
  // rãnh hội tụ về điểm tụ
  const vanish: Pt = [f.cx, top - cell * 2.2];
  k.lineCap = 'round';
  for (const dx of [-3.1, -1.6, 1.4, 3.3]) {
    const g = k.createLinearGradient(0, top, 0, boardTop);
    g.addColorStop(0, 'rgba(60,60,50,0)');
    g.addColorStop(1, 'rgba(60,60,50,.2)');
    k.strokeStyle = g;
    k.lineWidth = cell * 0.07;
    k.beginPath();
    k.moveTo(...vanish);
    k.quadraticCurveTo(f.cx + dx * cell * 0.45, (top + boardTop) / 2, f.cx + dx * cell, boardTop + cell);
    k.stroke();
  }
  // gợn cát: từng mảng 2–3 vệt cong nghiêng theo hướng tụ, càng xa càng nhỏ
  const rand = rng(23);
  for (let i = 0; i < 30; i++) {
    const t = ((i + rand()) / 30) ** 1.5;
    const y = top + cell * 0.2 + (boardTop + cell - top) * t;
    const s = 0.2 + 0.8 * t;
    const x = laneMid(f, y) + (((i * 0.618) % 1) - 0.5) * 2 * laneHalf(f, y) * 0.9;
    const lean = Math.atan2(x - f.cx, y - vanish[1]) * -0.9 + (rand() - 0.5) * 0.3;
    const len = cell * s * (0.45 + rand() * 0.5);
    k.save();
    k.translate(x, y);
    k.rotate(lean);
    for (let n = 0; n < 2 + (i % 2); n++) {
      const l = len * (1 - n * 0.22);
      const yy = n * cell * 0.14 * s;
      for (const [dy, color, w] of [[2.4 * s, 'rgba(80,62,40,.26)', 3.4], [0, 'rgba(255,250,215,.45)', 2.2]] as const) {
        k.strokeStyle = color;
        k.lineWidth = w * s + 0.3;
        k.beginPath();
        k.moveTo(-l / 2, yy + dy);
        k.quadraticCurveTo(0, yy + dy + l * 0.28, l / 2, yy + dy);
        k.stroke();
      }
    }
    k.restore();
  }
  k.strokeStyle = `rgba(${theme.caustic},.11)`;
  for (let i = 0; i < 26; i++) {
    const t = rand() ** 1.3;
    const y = top + (boardTop - top) * t + cell * 0.1;
    const s = 0.2 + 0.8 * t;
    k.lineWidth = 0.6 + 1.6 * s;
    caustic(k, laneMid(f, y) + (rand() - 0.5) * 2 * laneHalf(f, y), y, cell * 0.36 * s, rand() * 6);
  }
  grain(k, 0, top, W, H - top, 700, 7);
  k.restore();
  // sỏi nhỏ
  for (let i = 0; i < 34; i++) {
    const t = rand() ** 1.2;
    const y = top + (H - top) * t * 0.8;
    const s = 0.25 + 0.75 * Math.min(1, t * 1.6);
    const x = laneMid(f, y) + (rand() > 0.5 ? 1 : -1) * laneHalf(f, y) * (0.78 + rand() * 0.3);
    const r = cell * 0.09 * s;
    contactShadow(k, x + r * 0.7, y + r * 0.5, r * 1.5, r * 0.5, 0.45);
    solid(k, ellipse(x, y, r, r * 0.68), ['#f4ecd0', '#a89a86', '#55495c'], [x - r, y - r, r * 2, r * 2], 1);
  }
  // sương nước làm mờ phía xa
  const [haze, h] = surface(1, cell * 3, 1);
  const fade = h.createLinearGradient(0, 0, 0, cell * 3);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.32, theme.water[2]);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  h.fillStyle = fade;
  h.fillRect(0, 0, 1, cell * 3);
  k.save();
  k.globalAlpha = 0.5;
  k.drawImage(haze, 0, top - cell * 1.1, W, cell * 3);
  k.restore();
}

const ROCKS: Record<number, Tone> = {
  1: ['#c9f2df', '#4f9a98', '#153f5c'],
  2: ['#b4ecb4', '#2b7f5c', '#08322f'],
  3: ['#ffd6a8', '#ae6356', '#402340'],
  4: ['#e4e8c8', '#6d858d', '#223a50'],
  5: ['#9c94f4', '#392c86', '#100936'],
  6: ['#b8ccc8', '#4f6870', '#17242f'],
  7: ['#eaffff', '#6cc4cc', '#1d5678'],
  8: ['#c6d2c0', '#56706c', '#1c3036'],
  9: ['#c3a4ff', '#4a2f9c', '#160a46'],
  10: ['#d9ceff', '#5c52a8', '#1c1650'],
};

/** Một khối đá gồ ghề, mặt trên-trái bắt sáng. */
function boulder(k: Ctx, x: number, y: number, rx: number, ry: number, tone: Tone, seed: number) {
  const rand = rng(seed);
  const pts: Pt[] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * TAU;
    const j = (i % 2 ? 0.74 : 1.02) + rand() * 0.3;
    return [x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j];
  });
  const shape = (c: Ctx) => poly(c, pts, Math.min(rx, ry) * 0.2);
  solid(k, shape, tone, [x - rx, y - ry, rx * 2, ry * 2], Math.max(1, rx * 0.07));
  k.save();
  shape(k);
  k.clip();
  // vỉa đá phân tầng
  for (let i = -1; i <= 2; i++) {
    const yy = y + i * ry * 0.42 + rand() * ry * 0.2;
    k.strokeStyle = 'rgba(10,20,50,.18)';
    k.lineWidth = Math.max(1, ry * 0.07);
    k.beginPath();
    k.moveTo(x - rx, yy);
    k.quadraticCurveTo(x, yy + (rand() - 0.3) * ry * 0.9, x + rx, yy - ry * (0.1 + rand() * 0.5));
    k.stroke();
    k.strokeStyle = 'rgba(255,255,230,.16)';
    k.beginPath();
    k.moveTo(x - rx, yy + 2);
    k.quadraticCurveTo(x, yy + 2 + (rand() - 0.3) * ry * 0.4, x + rx, yy + 2 - ry * 0.1);
    k.stroke();
  }
  k.restore();
  gloss(k, x - rx * 0.3, y - ry * 0.58, rx * 0.42, ry * 0.16, -0.25, 0.4);
}

/** Vách rạn hai sườn: xa (mờ, thấp) → giữa → gần (đậm, to). Che mép cắt và đóng khung sân. */
export function paintWalls(k: Ctx, f: Field, theme: Theme, chapter: number, variant = 0) {
  const { W, H, cell, boardTop } = f;
  const top = horizonOf(f);
  const tone = ROCKS[chapter];
  const corals = chapter === 3 ? [CORAL.orange, CORAL.gold, CORAL.pink] : chapter === 5 ? [CORAL.violet, CORAL.teal, CORAL.pink] : chapter === 2 ? [CORAL.teal, CORAL.gold, CORAL.orange] : [CORAL.pink, CORAL.violet, CORAL.orange];
  for (let layer = 0; layer < 3; layer++) {
    const [sheet, l] = surface(W, H, layer === 0 ? 0.45 : Math.min(2, window.devicePixelRatio || 1));
    for (const side of [-1, 1]) {
      const rand = rng(31 + layer * 17 + (side + 1) * 7 + variant);
      const count = [6, 5, 4][layer];
      for (let i = 0; i < count; i++) {
        const t = (i + [0.1, 0.45, 0.75][layer]) / count;
        const y = top + (boardTop + cell * 1.4 - top) * t ** (layer === 0 ? 1.25 : 1);
        const s = 0.55 + 0.55 * Math.min(1, t * 1.2);
        const rx = cell * [0.62, 0.55, 0.6][layer] * s * (0.85 + rand() * 0.35);
        const ry = cell * [0.95, 0.7, 0.62][layer] * s * (0.85 + rand() * 0.35);
        const inner = laneHalf(f, y) + cell * [-0.02, 0.2, 0.48][layer];
        const x = side < 0 ? Math.min(laneMid(f, y) - inner - rx * 0.45, W * 0.13) : Math.max(laneMid(f, y) + inner + rx * 0.45, W * 0.87);
        if (layer === 2) contactShadow(l, x + rx * 0.3, y + ry * 0.85, rx * 1.3, ry * 0.3, 0.55);
        boulder(l, x, y, rx, ry, tone, i * 13 + layer * 101 + side + 3);
        // lấp kín phần ngoài mép màn
        boulder(l, side < 0 ? -rx * 0.35 : W + rx * 0.35, y + ry * 0.5, rx, ry, tone, i * 29 + layer + 5);
        // Chương 6–10 trang trí theo từng màn ở sceneDecor.ts.
        if (layer === 0 || chapter > 5) continue;
        const cxr = x - side * rx * 0.45;
        const cy = y - ry * 0.62;
        const size = cell * 0.36 * s;
        const pick = (i + layer + (side > 0 ? 1 : 0)) % 3;
        if (chapter === 5) {
          const rgb = pick === 0 ? '255,90,200' : pick === 1 ? '70,255,215' : '170,130,255';
          glowDot(l, cxr, cy - size * 0.4, size * 2.6, rgb, 0.55);
          for (const [dx, h, lean] of [[-0.5, 1.2, -0.3], [0.1, 1.7, 0.05], [0.6, 1, 0.35]]) {
            l.save();
            l.translate(cxr + dx * size, cy);
            l.rotate(lean);
            solid(l, (c) => { c.beginPath(); c.moveTo(0, -h * size); c.lineTo(size * 0.26, -h * size * 0.6); c.lineTo(size * 0.16, 0); c.lineTo(-size * 0.16, 0); c.lineTo(-size * 0.26, -h * size * 0.6); c.closePath(); }, ['#ffffff', `rgb(${rgb})`, '#241468'], [-size * 0.3, -h * size, size * 0.6, h * size], 1);
            l.restore();
          }
        } else if (pick === 0) coralBranch(l, cxr, cy + size * 0.3, size * 3, corals[0], i * 7 + side);
        else if (pick === 1) brainCoral(l, cxr, cy + size * 0.35, size, corals[1]);
        else anemone(l, cxr, cy + size * 0.35, size * 1.1, corals[2]);
      }
    }
    if (layer < 2) {
      // lớp càng xa càng chìm vào màu nước
      l.setTransform(1, 0, 0, 1, 0, 0);
      l.globalCompositeOperation = 'source-atop';
      l.globalAlpha = layer === 0 ? 0.55 : 0.12;
      l.fillStyle = theme.water[layer === 0 ? 2 : 3];
      l.fillRect(0, 0, sheet.width, sheet.height);
    }
    k.drawImage(sheet, 0, 0, W, H);
  }
}

// ───────────────────────── Bệ đá 5×4 ─────────────────────────

export interface Terrace {
  /** Toạ độ bàn (x 0..5, y 0..4) → điểm vẽ. */
  project: (x: number, y: number) => Pt;
  cell: number;
  /** Bề dày mặt đứng phía trước. */
  depth: number;
  rowH: number;
}

export function paintTerrace(k: Ctx, skin: BoardSkin, g: Terrace) {
  const board = BOARDS[skin];
  const { project, cell, depth, rowH } = g;
  const p = 0.13;
  const corners: Pt[] = [project(-p, -p), project(5 + p, -p), project(5 + p, 4 + p), project(-p, 4 + p)];
  const [tl, tr, br, bl] = corners;
  const radius = cell * 0.26;
  const outline = (dx = 0, dy = 0) => poly(k, corners.map(([x, y]) => [x + dx, y + dy] as Pt), radius);

  // bóng đổ đậm lên cát, lệch xuống-phải theo nguồn sáng
  k.save();
  k.shadowColor = 'rgba(4,22,40,.7)';
  k.shadowBlur = cell * 0.34;
  k.shadowOffsetX = 0;
  outline(cell * 0.11, depth + cell * 0.09);
  k.fillStyle = 'rgba(8,30,48,.55)';
  k.fill();
  k.restore();

  // mặt đứng: đùn khối từng lớp, chia vỉa đá
  const face = (shade: number) => {
    const s = k.createLinearGradient(bl[0], 0, br[0], 0);
    s.addColorStop(0, board.side[0]);
    s.addColorStop(0.3, board.side[1]);
    s.addColorStop(1, board.side[2]);
    outline(0, shade);
    k.fillStyle = s;
    k.fill();
  };
  const layers = Math.ceil(depth);
  for (let i = layers; i >= 1; i--) {
    const t = i / layers;
    face(i);
    const band = t > 0.74 ? 'rgba(8,6,30,.46)' : t > 0.66 ? 'rgba(255,255,240,.2)' : t > 0.42 && t < 0.5 ? 'rgba(10,8,30,.4)' : t < 0.14 ? 'rgba(10,8,30,.3)' : null;
    if (band) {
      outline(0, i);
      k.fillStyle = band;
      k.fill();
    }
  }
  const rand = rng(83);
  const front = (t: number): Pt => [bl[0] + (br[0] - bl[0]) * t, bl[1]];
  // khe nứt dọc chia khối đá
  k.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const [x, y] = front(0.06 + i * 0.11 + rand() * 0.04);
    for (const [dx, color] of [[1.6, 'rgba(255,255,235,.3)'], [0, 'rgba(15,8,35,.55)']] as const) {
      k.strokeStyle = color;
      k.lineWidth = 1.6;
      k.beginPath();
      k.moveTo(x + dx, y + depth * 0.16);
      k.lineTo(x + dx + (rand() - 0.5) * 7, y + depth * 0.55);
      k.lineTo(x + dx + (rand() - 0.5) * 5, y + depth * 0.96);
      k.stroke();
    }
  }
  // khe đèn ngọc hắt sáng từ trong lòng đá
  for (const t of [0.17, 0.5, 0.83]) {
    const [x, y] = front(t);
    const w = cell * 0.5;
    const h = Math.max(5, depth * 0.26);
    const yy = y + depth * 0.5;
    k.fillStyle = 'rgba(8,10,30,.75)';
    k.beginPath();
    k.roundRect(x - w / 2 - 2, yy - h / 2 - 2, w + 4, h + 4, h);
    k.fill();
    glowDot(k, x, yy, w * 0.85, board.glow, 0.75);
    k.fillStyle = `rgb(${board.glow})`;
    k.beginPath();
    k.roundRect(x - w / 2, yy - h / 2, w, h, h / 2);
    k.fill();
    k.fillStyle = 'rgba(255,255,255,.8)';
    k.fillRect(x - w * 0.32, yy - h * 0.3, w * 0.64, Math.max(1, h * 0.25));
  }
  // rêu bám mép
  if (board.moss) {
    for (let i = 0; i < 22; i++) {
      const [x, y] = front(rand());
      const r = cell * (0.035 + rand() * 0.06);
      solid(k, ellipse(x, y + 1 + rand() * 3, r * 1.6, r), board.moss, [x - r * 1.6, y - r, r * 3.2, r * 2], 0);
    }
  }

  // mặt trên
  const g1 = k.createLinearGradient(tl[0], tl[1], br[0], br[1]);
  g1.addColorStop(0, board.top[0]);
  g1.addColorStop(0.5, board.top[1]);
  g1.addColorStop(1, board.top[2]);
  outline();
  k.fillStyle = g1;
  k.fill();
  k.save();
  outline();
  k.clip();
  grain(k, bl[0], tl[1], br[0] - bl[0], bl[1] - tl[1], 650, 11);
  // mép vát: trên-trái nhận sáng gắt, dưới-phải tối
  const bevel = Math.max(3, cell * 0.07);
  k.lineWidth = bevel;
  outline(bevel * 0.55, bevel * 0.7);
  k.strokeStyle = 'rgba(255,255,245,.85)';
  k.stroke();
  outline(-bevel * 0.55, -bevel * 0.7);
  k.strokeStyle = 'rgba(25,10,40,.42)';
  k.stroke();
  k.restore();
  k.strokeStyle = 'rgba(255,255,250,.9)';
  k.lineWidth = 1.6;
  k.beginPath();
  k.moveTo(bl[0] + radius, bl[1] - 0.5);
  k.lineTo(br[0] - radius, br[1] - 0.5);
  k.stroke();

  // ô lõm
  for (let i = 0; i < 20; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const q = (inset: number): Pt[] => [project(col + inset, row + inset), project(col + 1 - inset, row + inset), project(col + 1 - inset, row + 1 - inset), project(col + inset, row + 1 - inset)];
    const hole = q(0.055);
    const r = cell * 0.14;
    const [x0, y0] = hole[0];
    const [x1, y1] = hole[2];
    const wall = Math.max(3, rowH * 0.13);
    poly(k, hole, r);
    k.fillStyle = board.recess;
    k.fill();
    k.save();
    poly(k, hole, r);
    k.clip();
    // thành trên tối, đáy ô thụt xuống
    poly(k, hole.map(([x, y]) => [x + wall * 0.35, y + wall] as Pt), r);
    const pair = (row + col) % 2 === 0 ? board.even : board.odd;
    const floor = k.createLinearGradient(x0, y0, x1, y1);
    floor.addColorStop(0, pair[0]);
    floor.addColorStop(1, pair[1]);
    k.fillStyle = floor;
    k.fill();
    const shade = k.createLinearGradient(0, y0 + wall, 0, y0 + wall + rowH * 0.34);
    shade.addColorStop(0, 'rgba(10,5,30,.45)');
    shade.addColorStop(1, 'rgba(10,5,30,0)');
    k.fillStyle = shade;
    k.fill();
    grain(k, x0 - 4, y0, x1 - x0 + 8, y1 - y0, 60, i * 7 + 3);
    // rim-light ngọc ở mép dưới-phải
    poly(k, hole.map(([x, y]) => [x - 2.2, y - 2.6] as Pt), r);
    k.strokeStyle = board.rim;
    k.lineWidth = 2.4;
    k.stroke();
    k.restore();
    // gờ ngoài: trên tối, dưới sáng
    const lip = k.createLinearGradient(x0, y0, x1, y1);
    lip.addColorStop(0, 'rgba(20,8,35,.45)');
    lip.addColorStop(0.55, 'rgba(255,255,255,0)');
    lip.addColorStop(1, 'rgba(255,255,245,.85)');
    poly(k, hole, r);
    k.strokeStyle = lip;
    k.lineWidth = 1.6;
    k.stroke();
    if (board.motif === 'neon') {
      poly(k, q(0.1), r * 0.8);
      k.strokeStyle = (row + col) % 2 ? 'rgba(255,90,200,.85)' : 'rgba(80,240,255,.85)';
      k.lineWidth = 1.2;
      k.stroke();
    }
  }

  if (board.motif === 'neon') {
    // viền neon sắc gọn quanh bệ, điểm sáng ở bốn góc
    const stroke = k.createLinearGradient(tl[0], tl[1], br[0], br[1]);
    stroke.addColorStop(0, '#6ff6ff');
    stroke.addColorStop(1, '#ff62cc');
    outline();
    k.strokeStyle = stroke;
    k.lineWidth = 2;
    k.stroke();
    for (const [x, y] of corners) {
      const px = x + Math.sign(project(2.5, 2)[0] - x) * radius * 0.3;
      const py = y + Math.sign(project(2.5, 2)[1] - y) * radius * 0.3;
      glowDot(k, px, py, cell * 0.16, '150,240,255', 0.9);
      sparkle(k, px, py, cell * 0.07, 0.95);
    }
  } else {
    const rim: Pt[] = [];
    for (let i = 0; i <= 8; i++) rim.push(project((i * 5) / 8, -p * 0.55));
    for (let j = 1; j <= 4; j++) for (const x of [-p * 0.55, 5 + p * 0.55]) rim.push(project(x, j * 0.9));
    rimDecor(k, skin, rim, cell);
  }
  void tr;
}

// ───────────────────────── Cổng Vương Quốc ─────────────────────────

/** Trụ san hô đá, chân tại (x, y). */
function post(k: Ctx, x: number, y: number, s: number) {
  contactShadow(k, x + s * 0.16, y + s * 0.03, s * 0.5, s * 0.16, 0.65);
  const drum = (yy: number, rx: number, h: number, tone: Tone) => {
    const g = k.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, tone[1]);
    g.addColorStop(0.28, tone[0]);
    g.addColorStop(1, tone[2]);
    k.fillStyle = g;
    k.beginPath();
    k.ellipse(x, yy, rx, rx * 0.34, 0, 0, Math.PI);
    k.ellipse(x, yy - h, rx, rx * 0.34, 0, Math.PI, 0, true);
    k.fill();
    solid(k, ellipse(x, yy - h, rx, rx * 0.34), tone, [x - rx, yy - h - rx * 0.34, rx * 2, rx * 0.68], 1.5);
  };
  drum(y, s * 0.3, s * 0.13, ['#e6f3e6', '#8fb8ae', '#35586a']);
  drum(y - s * 0.12, s * 0.19, s * 0.46, ['#ffe6d8', '#e99a92', '#7d3d66']);
  drum(y - s * 0.57, s * 0.25, s * 0.1, ['#fff3c4', '#eab655', '#87551c']);
  pearl(k, x, y - s * 0.82, s * 0.14);
}

/** Phần đứng yên của Cổng: trụ neo, thanh năng lượng ngọc trai và vỏ sò hai lớp dày. `gy` = chân cổng. */
export function paintGate(k: Ctx, cx: number, gy: number, cell: number) {
  const span = cell * 2.34;
  const R = cell * 0.66;
  contactShadow(k, cx + cell * 0.1, gy + cell * 0.14, cell * 2.75, cell * 0.34, 0.55);
  // ảnh 3D cả cụm cổng (tỷ lệ 4:1, đáy chân trụ sát mép dưới)
  const art = getSprite('props', 'battleGate');
  if (art) return void k.drawImage(art, cx - cell * 2.6, gy + cell * 0.3 - cell * 1.3, cell * 5.2, cell * 1.3);
  const barY = gy - cell * 0.2;
  for (const side of [-1, 1]) {
    const x0 = Math.min(cx + side * R * 0.7, cx + side * span);
    const w = span - R * 0.7;
    contactShadow(k, x0 + w / 2 + cell * 0.1, gy + cell * 0.08, w * 0.56, cell * 0.11, 0.4);
    glowDot(k, x0 + w / 2, barY, cell * 0.55, '110,255,230', 0.35);
    const h = cell * 0.17;
    solid(k, (c) => { c.beginPath(); c.roundRect(x0, barY - h / 2, w, h, h / 2); }, ['#f2fffb', '#58d9c8', '#136576'], [x0, barY - h / 2, w, h], 2);
    k.fillStyle = 'rgba(255,255,255,.85)';
    k.fillRect(x0 + h / 2, barY - h * 0.28, w - h, Math.max(1.2, h * 0.16));
    for (let x = x0 + cell * 0.32; x < x0 + w - cell * 0.2; x += cell * 0.46) pearl(k, x, barY, cell * 0.085);
    post(k, cx + side * span, gy + cell * 0.08, cell * 0.72);
  }
  // vỏ sò: lớp sau to và thẫm, lớp trước nhỏ và sáng, mỗi lớp có cạnh dày
  const fan = (r: number, lift: number, tone: Tone) => {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.03 + (i / 6) * 0.94);
      const x = cx + Math.cos(a) * r * 0.62;
      const y = gy + lift + Math.sin(a) * r * 0.56;
      k.fillStyle = tone[2];
      ellipse(x + 2, y + cell * 0.07, r * 0.52, r * 0.21, a)(k);
      k.fill();
      solid(k, ellipse(x, y, r * 0.52, r * 0.21, a), tone, [x - r * 0.55, y - r * 0.4, r * 1.1, r * 0.8], 2.5);
    }
  };
  fan(R * 1.12, cell * 0.05, ['#ffd7e6', '#d9609a', '#5f2a68']);
  fan(R * 0.86, cell * 0.12, ['#fff6f8', '#ffa3c4', '#a8487c']);
  solid(k, ellipse(cx, gy + cell * 0.1, R * 0.48, R * 0.2), ['#fff6d4', '#efc271', '#87551c'], [cx - R / 2, gy - R * 0.1, R, R * 0.4], 2);
}

// ───────────────────────── Tiền cảnh mờ ─────────────────────────

/** Tảo và bong bóng ở mép ngoài, vẽ ở độ phân giải thấp nên tự mờ. Trong suốt ở giữa. */
export function foregroundLayer(f: Field, chapter: number): HTMLCanvasElement {
  const { W, H, cell } = f;
  const [sheet, k] = surface(W, H, 0.13);
  const vignette = k.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H * 0.48, Math.hypot(W, H) * 0.56);
  vignette.addColorStop(0, 'rgba(2,14,34,0)');
  vignette.addColorStop(1, 'rgba(2,14,34,.55)');
  k.fillStyle = vignette;
  k.fillRect(0, 0, W, H);
  const rand = rng(57);
  k.lineCap = 'round';
  const color = chapter === 5 || chapter > 8 ? 'rgba(30,18,80,.6)' : chapter === 3 ? 'rgba(70,30,54,.5)' : 'rgba(4,54,64,.5)';
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = side < 0 ? i * cell * 0.09 - cell * 0.1 : W - i * cell * 0.09 + cell * 0.1;
      const base = H - i * H * 0.09;
      const h = H * (0.14 + rand() * 0.14);
      const bend = -side * cell * (0.15 + rand() * 0.25);
      k.strokeStyle = color;
      k.lineWidth = cell * (0.24 - i * 0.03);
      k.beginPath();
      k.moveTo(x, base + 20);
      k.bezierCurveTo(x - bend * 0.4, base - h * 0.35, x + bend * 1.3, base - h * 0.7, x + bend * 0.5, base - h);
      k.stroke();
    }
  k.strokeStyle = 'rgba(220,255,255,.6)';
  k.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const x = i % 2 ? rand() * cell * 0.5 : W - rand() * cell * 0.5;
    ellipse(x, H * (0.1 + rand() * 0.75), 2 + rand() * 6, 2 + rand() * 6)(k);
    k.stroke();
  }
  return sheet;
}
