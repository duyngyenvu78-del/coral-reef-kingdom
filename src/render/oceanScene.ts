/**
 * Cảnh đại dương 6 lớp: 1) gradient sâu, 2) tia nắng, 3) rạn xa + cá + phù du,
 * 4) cổng ngọc trai (hoặc bàn 5×4), 5) thủ lĩnh, 6) bọt khí.
 * Lớp tĩnh được cache offscreen theo devicePixelRatio.
 */
import {
  anemone, brainCoral, BUILDING_SLOTS, contactShadow, CORAL, coralBranch, drawUnit, ellipse,
  GATE_GEMS, GATE_PEARL, gloss, pearl, pearlGate, rng, rock, solid, sparkle, type Ctx, type UnitId,
} from './reefArt.ts';
import { getSprite, loadSprites } from './spriteLoader.ts';

export type SceneMode = 'splash' | 'title' | 'battle';
export interface Rect { x: number; y: number; w: number; h: number }

export const BOARD_COLS = 5;
export const BOARD_ROWS = 4;

type Surface = HTMLCanvasElement;

function surface(w: number, h: number, scale: number): [Surface, Ctx] {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.ceil(w * scale));
  el.height = Math.max(1, Math.ceil(h * scale));
  const c = el.getContext('2d')!;
  c.scale(scale, scale);
  return [el, c];
}

function backdrop(c: Ctx, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#b4f6ec');
  g.addColorStop(0.12, '#52d6da');
  g.addColorStop(0.34, '#1796c2');
  g.addColorStop(0.58, '#0b6299');
  g.addColorStop(0.78, '#0d6f8f');
  g.addColorStop(1, '#2aa59a');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const sun = c.createRadialGradient(w * 0.2, -h * 0.05, 0, w * 0.2, -h * 0.05, Math.max(w, h) * 0.6);
  sun.addColorStop(0, 'rgba(255,255,235,.75)');
  sun.addColorStop(1, 'rgba(255,255,235,0)');
  c.fillStyle = sun;
  c.fillRect(0, 0, w, h);
}

/** Rạn xa: vẽ ở độ phân giải thấp rồi phóng lên nên mờ mềm mà không cần filter. */
function farReef(c: Ctx, w: number, h: number, horizon: number) {
  for (const [dy, color, amp, seed] of [[-46, 'rgba(24,122,166,.55)', 70, 5], [6, 'rgba(10,82,128,.7)', 48, 19]] as const) {
    const [layer, l] = surface(w, h, 0.22);
    const rand = rng(seed);
    l.fillStyle = l.strokeStyle = color;
    l.beginPath();
    l.moveTo(0, h);
    const step = 46;
    for (let x = -step; x <= w + step; x += step) {
      const edge = Math.abs(x / w - 0.5) * 2;
      l.quadraticCurveTo(x - step / 2, horizon + dy - rand() * amp - edge * amp, x, horizon + dy - rand() * amp * 0.4 - edge * amp * 0.7);
    }
    l.lineTo(w, h);
    l.fill();
    for (let i = 0; i < w / 55; i++) {
      const x = rand() * w;
      const edge = Math.abs(x / w - 0.5) * 2;
      const height = 30 + rand() * 60 + edge * 50;
      coralBranch(l, x, horizon + dy - edge * amp * 0.5, height, [color, color, color], seed + i);
    }
    c.drawImage(layer, 0, 0, w, h);
  }
}

function sandFloor(c: Ctx, w: number, h: number, top: number) {
  const g = c.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, '#8fd9c4');
  g.addColorStop(0.16, '#e9e6bd');
  g.addColorStop(0.55, '#c9d9ae');
  g.addColorStop(1, '#3f9a92');
  c.beginPath();
  c.moveTo(0, top + 14);
  c.bezierCurveTo(w * 0.25, top - 14, w * 0.55, top + 18, w, top - 4);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fillStyle = g;
  c.fill();
  const rand = rng(41);
  for (let i = 0; i < (w * (h - top)) / 700; i++) {
    const x = rand() * w;
    const y = top + 16 + rand() * Math.max(0, h - top - 16);
    c.fillStyle = rand() > 0.5 ? 'rgba(255,255,240,.45)' : 'rgba(30,110,110,.2)';
    ellipse(x, y, 0.6 + rand() * 1.6, 0.5 + rand())(c);
    c.fill();
  }
  // gợn cát
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = rand() * w;
    const y = top + 30 + rand() * Math.max(0, h - top - 40);
    const len = 24 + rand() * 52;
    c.strokeStyle = 'rgba(255,255,230,.35)';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + len / 2, y - 6, x + len, y);
    c.stroke();
  }
}

/** San hô tiền cảnh ở hai mép dưới. */
function foreground(c: Ctx, w: number, y: number, u: number) {
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w;
    const at = (dx: number) => x - side * dx * u;
    coralBranch(c, at(14), y + 24 * u, 104 * u, side < 0 ? CORAL.pink : CORAL.orange, side < 0 ? 23 : 57);
    brainCoral(c, at(52), y + 34 * u, 27 * u, side < 0 ? CORAL.violet : CORAL.teal);
    anemone(c, at(16), y + 56 * u, 27 * u, side < 0 ? CORAL.gold : CORAL.pink);
    rock(c, at(92), y + 54 * u, 36 * u, 18 * u);
  }
}

export interface Board {
  /** Bốn góc mặt trên của ô (cột, hàng). */
  cell(col: number, row: number): [number, number][];
  unit(col: number, row: number): { x: number; y: number; size: number };
}

/** Bàn 5×4 phối cảnh nhẹ: hàng xa hẹp hơn hàng gần. */
export function boardLayout(stage: Rect): Board & { x: number; y: number; w: number; h: number } {
  const w = Math.min(stage.w - 22, (stage.h - 40) * 1.22, 720);
  const h = w * 0.72;
  const x = stage.x + (stage.w - w) / 2;
  const y = stage.y + Math.max(30, (stage.h - h) / 2);
  const scaleAt = (v: number) => 0.84 + 0.16 * v;
  const point = (u: number, v: number): [number, number] => [x + w / 2 + (u - 0.5) * w * scaleAt(v), y + h * (v * 0.86 + 0.14 * v * v)];
  const cell = (col: number, row: number) => {
    const g = 0.012;
    const u0 = col / BOARD_COLS + g;
    const u1 = (col + 1) / BOARD_COLS - g;
    const v0 = row / BOARD_ROWS + g;
    const v1 = (row + 1) / BOARD_ROWS - g * 2.4;
    return [point(u0, v0), point(u1, v0), point(u1, v1), point(u0, v1)];
  };
  const unit = (col: number, row: number) => {
    const q = cell(col, row);
    const size = q[2][0] - q[3][0];
    return { x: (q[3][0] + q[2][0]) / 2, y: q[3][1] - (q[3][1] - q[0][1]) * 0.2, size: size * 0.98 };
  };
  return { x, y, w, h, cell, unit };
}

function quad(c: Ctx, q: [number, number][], r: number) {
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    if (i === 0) c.moveTo((q[3][0] + a[0]) / 2, (q[3][1] + a[1]) / 2);
    c.arcTo(a[0], a[1], b[0], b[1], r);
  }
  c.closePath();
}

function terrace(c: Ctx, stage: Rect) {
  const board = boardLayout(stage);
  const { x, y, w, h } = board;
  const pad = w * 0.035;
  const depth = w * 0.06;
  const outline: [number, number][] = [
    [x + w * 0.08 - pad, y - pad], [x + w * 0.92 + pad, y - pad], [x + w + pad, y + h + pad], [x - pad, y + h + pad],
  ];
  contactShadow(c, x + w / 2 + 14, y + h + depth, w * 0.66, h * 0.2, 0.55);
  // thân thềm
  c.save();
  c.translate(0, depth);
  quad(c, outline, 22);
  const side = c.createLinearGradient(x, 0, x + w, 0);
  side.addColorStop(0, '#c5608c');
  side.addColorStop(0.4, '#e3849f');
  side.addColorStop(1, '#6f2f6c');
  c.fillStyle = side;
  c.fill();
  c.restore();
  quad(c, outline, 22);
  const top = c.createLinearGradient(x, y, x + w, y + h);
  top.addColorStop(0, '#ffd9d2');
  top.addColorStop(0.5, '#f59ab2');
  top.addColorStop(1, '#b55a94');
  c.fillStyle = top;
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)';
  c.lineWidth = 1.5;
  c.stroke();
  for (let row = 0; row < BOARD_ROWS; row++)
    for (let col = 0; col < BOARD_COLS; col++) {
      const q = board.cell(col, row);
      const lift = w * 0.022;
      c.save();
      c.translate(0, lift);
      quad(c, q, 9);
      c.fillStyle = '#3f7f8e';
      c.fill();
      c.restore();
      quad(c, q, 9);
      const g = c.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
      const even = (row + col) % 2 === 0;
      g.addColorStop(0, even ? '#fbfff0' : '#e2fbf3');
      g.addColorStop(1, even ? '#b9e0c6' : '#8fcdc4');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)';
      c.lineWidth = 1;
      c.stroke();
    }
  for (const s of [-1, 1]) {
    const edge = s < 0 ? x - pad * 0.4 : x + w + pad * 0.4;
    coralBranch(c, s < 0 ? x + w * 0.08 : x + w * 0.92, y - pad, w * 0.2, s < 0 ? CORAL.orange : CORAL.violet, s < 0 ? 9 : 31);
    brainCoral(c, edge, y + h + depth * 1.3, w * 0.075, s < 0 ? CORAL.teal : CORAL.pink);
    pearl(c, s < 0 ? x + w * 0.09 - pad : x + w * 0.91 + pad, y - pad * 0.6, w * 0.022);
    anemone(c, x + w / 2 + s * w * 0.2, y - pad, w * 0.045, s < 0 ? CORAL.pink : CORAL.gold);
  }
}

interface Layout { u: number; cx: number; ground: number }

/** Bố cục cổng theo vùng trống giữa logo và cụm nút. */
export function titleLayout(stage: Rect): Layout {
  const u = Math.max(0.55, Math.min(stage.w / 380, stage.h / 284, 1.55));
  return { u, cx: stage.x + stage.w / 2, ground: stage.y + stage.h / 2 + 60 * u + Math.max(0, stage.h - 284 * u) * 0.2 };
}

const LEADERS: [UnitId, number, number, number][] = [
  // id, dx, dy (so với chân cổng), cỡ — thứ tự vẽ từ xa đến gần
  ['seahorse', 116, 20, 90],
  ['turtle', -120, 36, 98],
  ['octopus', -38, 62, 92],
  ['lobster', 52, 68, 98],
];
const BOARD_UNITS: [UnitId, number, number][] = [['seahorse', 3, 1], ['turtle', 0, 2], ['octopus', 2, 2], ['lobster', 4, 3]];

export function createOceanScene(canvas: HTMLCanvasElement, mode: SceneMode, getStage: () => Rect | null) {
  const c = canvas.getContext('2d', { alpha: false })!;
  let W = 0, H = 0, dpr = 1, raf = 0, dead = false;
  let stage: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let back: Surface, mid: Surface | null = null;

  const [rays, rc] = surface(200, 600, 1);
  {
    const g = rc.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, 'rgba(210,255,240,.5)');
    g.addColorStop(1, 'rgba(210,255,240,0)');
    // Nhiều dải chồng nhau để mép tia mềm.
    rc.fillStyle = g;
    for (let i = 0; i < 6; i++) {
      rc.globalAlpha = 0.24;
      rc.beginPath();
      rc.moveTo(84 + i * 3, 0);
      rc.lineTo(116 - i * 3, 0);
      rc.lineTo(196 - i * 13, 600);
      rc.lineTo(4 + i * 13, 600);
      rc.fill();
    }
  }
  const [bubble, bc] = surface(48, 48, 1);
  {
    const g = bc.createRadialGradient(24, 24, 6, 24, 24, 22);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.8, 'rgba(200,255,250,.22)');
    g.addColorStop(1, 'rgba(235,255,255,.85)');
    bc.fillStyle = g;
    ellipse(24, 24, 22, 22)(bc);
    bc.fill();
    gloss(bc, 16, 15, 8, 5, -0.7, 0.95);
  }

  const rand = rng(97);
  const bubbles = Array.from({ length: 30 }, () => ({ x: rand(), y: rand(), r: 2 + rand() ** 3 * 11, v: 0.02 + rand() * 0.045, p: rand() * 6 }));
  const plankton = Array.from({ length: 55 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand(), p: rand() * 6 }));
  const schools = [
    { y: 0.31, v: 0.018, size: 5, n: 9, alpha: 0.42, x: 0.1 },
    { y: 0.4, v: -0.028, size: 7.5, n: 6, alpha: 0.6, x: 0.7 },
    { y: 0.26, v: 0.012, size: 3.5, n: 12, alpha: 0.3, x: 0.5 },
  ];

  function rebuild() {
    const box = canvas.getBoundingClientRect();
    // clientWidth không bị ảnh hưởng bởi transform của hiệu ứng chuyển cảnh.
    W = canvas.clientWidth || box.width;
    H = canvas.clientHeight || box.height;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    stage = getStage() ?? { x: 0, y: 0, w: W, h: H };

    const layout = titleLayout(stage);
    const horizon = mode === 'title' ? layout.ground - 24 * layout.u : mode === 'battle' ? stage.y + 40 : H * 0.8;
    const [b, bctx] = surface(W, H, dpr);
    backdrop(bctx, W, H);
    farReef(bctx, W, H, horizon);
    sandFloor(bctx, W, H, horizon + (mode === 'title' ? 0 : 20));
    back = b;

    mid = null;
    if (mode !== 'splash') {
      const [m, mc] = surface(W, H, dpr);
      if (mode === 'title') {
        const { u, cx, ground } = layout;
        mc.save();
        mc.translate(cx, ground);
        mc.scale(u, u);
        for (const [id, [sx, sy]] of Object.entries(BUILDING_SLOTS)) {
          const sprite = getSprite('buildings', id);
          if (sprite) mc.drawImage(sprite, sx - 40, sy - 80, 80, 80);
        }
        rock(mc, -172, -40, 54, 30);
        rock(mc, 174, -34, 50, 28);
        pearlGate(mc);
        mc.restore();
        foreground(mc, W, Math.min(H - 56, ground + 112 * u), Math.min(u, 1.2));
      } else {
        terrace(mc, stage);
        const board = boardLayout(stage);
        const below = stage.y + stage.h - (board.y + board.h);
        // Chỉ thêm san hô khi dưới thềm còn đủ chỗ.
        if (below > 90) foreground(mc, W, board.y + board.h + below * 0.45, Math.min(1.1, below / 170));
      }
      mid = m;
    }
  }

  function fish(x: number, y: number, s: number, dir: number, wag: number) {
    c.beginPath();
    c.ellipse(x, y, s * 1.5, s * 0.75, 0, 0, Math.PI * 2);
    c.moveTo(x - dir * s * 1.2, y);
    c.lineTo(x - dir * s * 2.5, y - s * 0.7 + wag);
    c.lineTo(x - dir * s * 2.5, y + s * 0.7 + wag);
    c.fill();
  }

  function frame(ms: number) {
    const t = ms / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(back, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 2. tia nắng + gợn sáng mặt nước
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(W * (0.02 + i * 0.22), -40);
      c.rotate(-0.34 + Math.sin(t * 0.35 + i * 1.9) * 0.06);
      c.globalAlpha = 0.34 + Math.sin(t * 0.6 + i * 2.3) * 0.16;
      const width = W * (0.14 + (i % 3) * 0.07) + 40;
      c.drawImage(rays, -width / 2, 0, width, H * 0.95);
      c.restore();
    }
    c.strokeStyle = 'rgba(220,255,250,.22)';
    c.lineWidth = 3;
    for (let row = 0; row < 4; row++) {
      c.beginPath();
      for (let x = -10; x <= W + 10; x += 14) {
        const y = 10 + row * 15 + Math.sin(x * 0.045 + t * (1 + row * 0.2) + row) * 4 + Math.sin(x * 0.11 - t * 1.4) * 2.5;
        if (x < 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
    c.restore();

    // 3. đàn cá và phù du (parallax)
    for (const s of schools) {
      const span = W + 220;
      const dir = Math.sign(s.v);
      const head = ((((s.x + t * s.v) % 1) + 1) % 1) * span - 110;
      c.fillStyle = `rgba(6,70,120,${s.alpha})`;
      for (let i = 0; i < s.n; i++) {
        const x = head - dir * (i % 4) * s.size * 5 - dir * Math.floor(i / 4) * s.size * 2.5;
        const y = H * s.y + Math.floor(i / 4) * s.size * 3 + (i % 4) * s.size * 0.7 + Math.sin(t * 1.6 + i) * 3;
        fish(x, y, s.size, dir, Math.sin(t * 9 + i) * s.size * 0.25);
      }
    }
    for (const p of plankton) {
      const x = ((p.x + t * 0.006 * p.z) % 1) * W + Math.sin(t * 0.7 + p.p) * 6 * p.z;
      const y = ((((p.y - t * 0.004 * p.z) % 1) + 1) % 1) * H;
      c.fillStyle = `rgba(225,255,245,${0.18 + 0.3 * p.z * Math.abs(Math.sin(t * 0.8 + p.p))})`;
      c.fillRect(x, y, p.z * 1.7, p.z * 1.7);
    }

    // 4. lớp công trình tĩnh
    if (mid) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(mid, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 4b + 5. ánh ngọc và thủ lĩnh
    if (mode === 'title') {
      const { u, cx, ground } = titleLayout(stage);
      c.save();
      c.translate(cx, ground);
      c.scale(u, u);
      c.globalCompositeOperation = 'screen';
      const [px, py] = GATE_PEARL;
      const pulse = 0.5 + Math.sin(t * 1.7) * 0.18;
      const glow = c.createRadialGradient(px, py, 8, px, py, 86);
      glow.addColorStop(0, `rgba(255,246,215,${pulse})`);
      glow.addColorStop(1, 'rgba(255,246,215,0)');
      c.fillStyle = glow;
      c.fillRect(px - 86, py - 86, 172, 172);
      GATE_GEMS.forEach(([x, y], i) => {
        const k = Math.max(0, Math.sin(t * 2 + i * 1.3));
        if (k > 0.5) sparkle(c, x - 2, y - 3, 9 * k, k * 0.9);
      });
      c.restore();
      for (const [id, dx, dy, size] of LEADERS)
        drawUnit(c, id, cx + dx * u, ground + dy * u, size * 1.08 * u, t, getSprite('units', id));
    } else if (mode === 'battle') {
      const board = boardLayout(stage);
      for (const [id, col, row] of BOARD_UNITS) {
        const at = board.unit(col, row);
        drawUnit(c, id, at.x, at.y, at.size, t, getSprite('units', id));
      }
    } else {
      splashShell(t);
    }

    // 6. bọt khí
    for (const b of bubbles) {
      const y = (1 - ((b.y + t * b.v) % 1)) * (H + 40) - 20;
      const x = b.x * W + Math.sin(t * 1.3 + b.p) * (3 + b.r * 0.4);
      c.globalAlpha = 0.45 + b.r / 26;
      c.drawImage(bubble, x - b.r, y - b.r, b.r * 2, b.r * 2);
    }
    c.globalAlpha = 1;
  }

  /** Biểu tượng vỏ sò phát sáng ở màn chờ. */
  function splashShell(t: number) {
    const x = W / 2;
    const y = H * 0.48;
    const k = Math.min(W, H, 520) / 390;
    const glow = c.createRadialGradient(x, y - 30 * k, 4, x, y - 30 * k, 170 * k);
    glow.addColorStop(0, `rgba(255,250,220,${0.65 + Math.sin(t * 3) * 0.2})`);
    glow.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    contactShadow(c, 8, 34, 90, 18);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.07 + (i / 6) * 0.86);
      solid(c, ellipse(Math.cos(a) * 36, 16 + Math.sin(a) * 36, 44, 17, a), ['#fff0f4', '#ff97ba', '#a4478f'], [-70, -64, 140, 90], 4);
    }
    solid(c, ellipse(0, 22, 30, 13), ['#fff3cf', '#efc271', '#96602f'], [-30, 9, 60, 26]);
    pearl(c, 0, -2, 25);
    sparkle(c, -10, -14, 10 + Math.sin(t * 4) * 4, 0.95);
    c.restore();
  }

  const loop = (ms: number) => {
    if (dead) return;
    if (W && H) frame(ms);
    raf = requestAnimationFrame(loop);
  };

  const refresh = () => {
    if (dead) return;
    rebuild();
    if (W && H) frame(performance.now());
  };
  refresh();
  raf = requestAnimationFrame(loop);
  void loadSprites().then(refresh);

  return {
    refresh,
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
    },
  };
}
