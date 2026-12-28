/**
 * Cảnh đại dương 6 lớp: 1) gradient sâu, 2) tia nắng, 3) rạn xa + cá + phù du,
 * 4) cổng ngọc trai, 5) thủ lĩnh, 6) bọt khí.
 * Lớp tĩnh được cache offscreen theo devicePixelRatio. Màn đánh dùng battleCanvas.ts.
 */
import { anemone, brainCoral, contactShadow, CORAL, coralBranch, drawUnit, ellipse, GATE_GEMS, GATE_PEARL, gloss, pearlGate, rng, rock, sparkle, type Ctx, type UnitId, reducedMotion } from './reefArt.ts';
import { getSave, subscribeSave } from '../storage.ts';
import { createEmblem } from './splashEmblem.ts';
import { animateKingdom, paintKingdomBack, paintKingdomFront, restoredOf, BUILDINGS, BUILDING_BOX, FRONT_FROM } from './kingdom.ts';
import { paintSkinned } from './skins.ts';
import { getSprite, loadSprites } from './spriteLoader.ts';

export type SceneMode = 'splash' | 'title';
export interface Rect { x: number; y: number; w: number; h: number }

type Surface = HTMLCanvasElement;

export function surface(w: number, h: number, scale: number): [Surface, Ctx] {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.ceil(w * scale));
  el.height = Math.max(1, Math.ceil(h * scale));
  const c = el.getContext('2d')!;
  c.scale(scale, scale);
  return [el, c];
}

export interface Theme {
  /** Dải màu nước từ mặt xuống đáy. */
  water: readonly string[];
  sun: string;
  reef: readonly [string, string];
  /** Đáy biển dưới đường tiến quân. */
  floor: readonly string[];
  rays: string;
  caustic: string;
}

export const THEMES: Record<number, Theme> = {
  // Vịnh Nắng Sớm: ngọc sáng, nắng vàng ấm.
  1: {
    water: ['#c8fbe9', '#5fdcd8', '#1a9cc4', '#0b679c', '#0d6f8f', '#2aa59a'], sun: '255,244,200',
    reef: ['rgba(24,122,166,.55)', 'rgba(10,82,128,.7)'], floor: ['#1b7c95', '#7ec4a8', '#dfe0ac', '#4a9a90'],
    rays: '255,232,160', caustic: '255,248,215',
  },
  // Rừng Tảo Bẹ Xoáy: lục ngọc bích sâu.
  2: {
    water: ['#9ff0c4', '#2fb894', '#0f7f74', '#07545c', '#0a5a50', '#1d7a58'], sun: '210,255,200',
    reef: ['rgba(16,108,86,.6)', 'rgba(5,70,62,.75)'], floor: ['#0f6a60', '#4ea67e', '#a9c48a', '#2f6e56'],
    rays: '190,255,190', caustic: '200,255,215',
  },
  // Hẻm Núi Vỏ Ốc: lam ấm pha cát san hô cam đất.
  3: {
    water: ['#ffe2c0', '#7cc4d4', '#2b7fae', '#1e5585', '#4a5a7a', '#a96a52'], sun: '255,210,160',
    reef: ['rgba(120,92,120,.6)', 'rgba(92,56,84,.75)'], floor: ['#2d5f86', '#a98a86', '#eab083', '#9a5642'],
    rays: '255,200,140', caustic: '255,226,190',
  },
  // Thành Cổ Ngập Nước: xám lam pha vàng cột đá.
  4: {
    water: ['#e6e7c4', '#7ca8b4', '#3f6f8a', '#2a4a68', '#2f4a5e', '#6a7a6e'], sun: '255,226,150',
    reef: ['rgba(70,100,120,.6)', 'rgba(38,58,82,.78)'], floor: ['#34586e', '#7d97a0', '#c9bf92', '#54625e'],
    rays: '255,220,130', caustic: '245,236,190',
  },
  // Vực Sâu Phát Quang: chàm biển sâu.
  5: {
    water: ['#4a4fa8', '#2b2f80', '#1c1d5c', '#120f42', '#171050', '#2a1762'], sun: '150,140,255',
    reef: ['rgba(70,52,150,.6)', 'rgba(32,18,86,.85)'], floor: ['#1d1a5e', '#2c2a72', '#3d3a82', '#1a1246'],
    rays: '150,130,255', caustic: '130,255,230',
  },
  // Miệng Thủy Nhiệt: bazan xanh xám, khe cam hổ phách.
  6: {
    water: ['#c9d8d2', '#5f8c92', '#2f5a68', '#203c4e', '#2a3440', '#4a342e'], sun: '255,196,120',
    reef: ['rgba(52,80,92,.62)', 'rgba(28,44,58,.82)'], floor: ['#2b4652', '#5d6f70', '#a08b72', '#4a3a36'],
    rays: '255,186,100', caustic: '255,214,160',
  },
  // Thềm Băng Pha Lê.
  7: {
    water: ['#f0ffff', '#9ae6e4', '#4fb0cc', '#2a77a6', '#2f7f9a', '#62b4ba'], sun: '225,255,250',
    reef: ['rgba(80,160,190,.5)', 'rgba(40,104,146,.7)'], floor: ['#3b86a2', '#a2d8d8', '#e8fbf4', '#6fb0bc'],
    rays: '215,255,245', caustic: '240,255,255',
  },
  // Nghĩa Địa Tàu Đắm.
  8: {
    water: ['#d6e4cc', '#6f9c96', '#3a6a72', '#254852', '#263c42', '#4a5248'], sun: '255,226,150',
    reef: ['rgba(60,90,92,.6)', 'rgba(32,54,60,.8)'], floor: ['#2e525a', '#6e8a80', '#b7ae88', '#4e564a'],
    rays: '255,218,130', caustic: '238,232,190',
  },
  // Vùng Sứa Bão Từ.
  9: {
    water: ['#8a70d8', '#4a3aa0', '#2a2474', '#1a1456', '#241560', '#4a1c72'], sun: '255,160,240',
    reef: ['rgba(110,60,170,.55)', 'rgba(46,22,104,.82)'], floor: ['#25206a', '#4a3892', '#7a58a8', '#2c1a58'],
    rays: '230,140,255', caustic: '170,230,255',
  },
  // Điện Ngọc Đáy Vực: tím–lam và vàng cổ.
  10: {
    water: ['#c7c2ff', '#6a66cc', '#3a3a96', '#242368', '#2a2458', '#6a5030'], sun: '255,220,140',
    reef: ['rgba(90,84,170,.55)', 'rgba(36,32,96,.82)'], floor: ['#2b2e78', '#58589c', '#cdb26e', '#584270'],
    rays: '255,214,130', caustic: '224,210,255',
  },
};

export function backdrop(c: Ctx, w: number, h: number, theme?: Theme) {
  const g = c.createLinearGradient(0, 0, 0, h);
  const colors = theme?.water ?? ['#b4f6ec', '#52d6da', '#1796c2', '#0b6299', '#0d6f8f', '#2aa59a'];
  [0, 0.12, 0.34, 0.58, 0.78, 1].forEach((at, i) => g.addColorStop(at, colors[i]));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const sun = c.createRadialGradient(w * 0.2, -h * 0.05, 0, w * 0.2, -h * 0.05, Math.max(w, h) * 0.6);
  const light = theme?.sun ?? '255,255,235';
  sun.addColorStop(0, `rgba(${light},.75)`);
  sun.addColorStop(1, `rgba(${light},0)`);
  c.fillStyle = sun;
  c.fillRect(0, 0, w, h);
}

/** Rạn xa: vẽ ở độ phân giải thấp rồi phóng lên nên mờ mềm mà không cần filter. */
export function farReef(c: Ctx, w: number, h: number, horizon: number, theme?: Theme) {
  const [far, near] = theme?.reef ?? ['rgba(24,122,166,.55)', 'rgba(10,82,128,.7)'];
  for (const [dy, color, amp, seed] of [[-46, far, 70, 5], [6, near, 48, 19]] as const) {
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

export function sandFloor(c: Ctx, w: number, h: number, top: number) {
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
export function foreground(c: Ctx, w: number, y: number, u: number) {
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w;
    const at = (dx: number) => x - side * dx * u;
    coralBranch(c, at(14), y + 24 * u, 104 * u, side < 0 ? CORAL.pink : CORAL.orange, side < 0 ? 23 : 57);
    brainCoral(c, at(52), y + 34 * u, 27 * u, side < 0 ? CORAL.violet : CORAL.teal);
    anemone(c, at(16), y + 56 * u, 27 * u, side < 0 ? CORAL.gold : CORAL.pink);
    rock(c, at(92), y + 54 * u, 36 * u, 18 * u);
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

export function createOceanScene(canvas: HTMLCanvasElement, mode: SceneMode, getStage: () => Rect | null) {
  const c = canvas.getContext('2d', { alpha: false })!;
  const getKingdom = () => restoredOf(getSave().chapterClearCount, getSave().stars);
  const getSkin = () => getSave().equippedUnitSkin;
  /** Đỉnh vương miện cao ~310 đơn vị: co lại cho vừa khoảng trống phía trên chân cổng. */
  const kingdomScale = ({ u, ground }: Layout) => Math.max(0.6, Math.min(1, (ground - stage.y - 6) / (322 * u)));
  /** Có đài tiền cảnh mà dưới chân cổng quá hẹp (màn thấp): thu cảnh lại để hàng đài không bị thủ lĩnh che. */
  const sceneLayout = (): Layout => {
    const full = titleLayout(stage);
    if (!getKingdom().slice(FRONT_FROM).some(Boolean) || stage.y + stage.h - full.ground >= 140 * full.u) return full;
    const u = Math.min(full.u, stage.h / 345);
    return { u, cx: full.cx, ground: stage.y + stage.h - 140 * u };
  };
  let W = 0, H = 0, dpr = 1, raf = 0, dead = false;
  let stage: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let back: Surface, mid: Surface | null = null;
  let emblem: ReturnType<typeof createEmblem> | null = null;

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
  const bubbles = Array.from({ length: reducedMotion() ? 8 : 30 }, () => ({ x: rand(), y: rand(), r: 2 + rand() ** 3 * 11, v: 0.02 + rand() * 0.045, p: rand() * 6 }));
  const plankton = Array.from({ length: reducedMotion() ? 12 : 55 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand(), p: rand() * 6 }));
  const schools = [
    { y: 0.31, v: 0.018, size: 5, n: 9, alpha: 0.42, x: 0.1 },
    { y: 0.4, v: -0.028, size: 7.5, n: 6, alpha: 0.6, x: 0.7 },
    { y: 0.26, v: 0.012, size: 3.5, n: 12, alpha: 0.3, x: 0.5 },
  ];

  // Đổi skin hoặc thắng thêm chương: dựng lại lớp tĩnh.
  let looks = `${getKingdom()}${getSkin()}`;
  const unwatch = subscribeSave(() => {
    const next = `${getKingdom()}${getSkin()}`;
    if (next !== looks) {
      looks = next;
      rebuild();
    }
  });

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

    const layout = mode === 'title' ? sceneLayout() : titleLayout(stage);
    const horizon = mode === 'title' ? layout.ground - 24 * layout.u : H * 0.8;
    const [b, bctx] = surface(W, H, dpr);
    backdrop(bctx, W, H);
    farReef(bctx, W, H, horizon);
    sandFloor(bctx, W, H, horizon + (mode === 'title' ? 0 : 20));
    if (mode === 'title') sandPerspective(bctx, horizon);
    back = b;

    mid = null;
    emblem = mode === 'splash' ? createEmblem(stage, dpr) : null;
    if (mode === 'title') {
      const [m, mc] = surface(W, H, dpr);
      const { u, cx, ground } = layout;
      // Công trình chương nằm sau cổng; thu nhỏ nếu vùng trống thấp để đỉnh không chui lên logo.
      const on = getKingdom();
      const k = kingdomScale(layout);
      const [far, fc] = surface(W, H, dpr);
      fc.translate(cx, ground);
      fc.scale(u * k, u * k);
      paintKingdomBack(fc, on);
      // Lùi công trình ra sau: phủ màu nước để bớt chói pastel và tách lớp với Cổng.
      fc.setTransform(1, 0, 0, 1, 0, 0);
      fc.globalCompositeOperation = 'source-atop';
      fc.fillStyle = 'rgba(16,104,146,.24)';
      fc.fillRect(0, 0, far.width, far.height);
      mc.save();
      mc.translate(cx, ground);
      mc.scale(u, u);
      // bóng tiếp xúc dưới đế từng công trình
      BUILDINGS.forEach((id, i) => {
        const box = BUILDING_BOX[id];
        if (i < FRONT_FROM && on[i]) contactShadow(mc, (box.x + 8) * k, (box.y + 3) * k, box.w * k * 0.56, box.w * k * 0.13, 0.6);
      });
      mc.restore();
      mc.drawImage(far, 0, 0, W, H);
      mc.save();
      mc.translate(cx, ground);
      mc.scale(u, u);
      contactShadow(mc, 10, 8, 170, 30, 0.55);
      rock(mc, -172, -40, 54, 30);
      rock(mc, 174, -34, 50, 28);
      pearlGate(mc);
      for (const [, dx, dy, size] of LEADERS) contactShadow(mc, dx + size * 0.14, dy + 5, size * 0.62, size * 0.19, 0.6);
      mc.restore();
      foreground(mc, W, Math.min(H - 56, ground + 112 * u), Math.min(u, 1.2));
      mc.save();
      mc.translate(cx, ground);
      mc.scale(u, u);
      paintKingdomFront(mc, on, (stage.y + stage.h - ground) / u - 2);
      mc.restore();
      mid = m;
    }
  }

  /** Gợn cát theo phối cảnh: càng gần chân trời càng khít, mảnh và ngắn. */
  function sandPerspective(k: CanvasRenderingContext2D, horizon: number) {
    const next = rng(29);
    k.save();
    k.lineCap = 'round';
    for (let row = 1; row <= 13; row++) {
      const depth = (row / 13) ** 1.8;
      const y = horizon + 22 + (H - horizon - 22) * depth;
      const s = 0.25 + 0.75 * depth;
      for (let x = next() * 60 * s - 30; x < W + 30; x += 90 * s * (0.8 + next() * 0.7)) {
        const len = 62 * s * (0.6 + next() * 0.7);
        const tilt = ((x - W / 2) / W) * len * 0.45;
        for (const [dy, color, width] of [[3 * s, 'rgba(60,96,80,.3)', 4], [0, 'rgba(255,253,225,.7)', 2.6]] as const) {
          k.strokeStyle = color;
          k.lineWidth = width * s;
          k.beginPath();
          k.moveTo(x, y + dy);
          k.quadraticCurveTo(x + len / 2, y + dy + len * 0.14, x + len, y + dy + tilt);
          k.stroke();
        }
      }
    }
    k.restore();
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

    // 4b + 5. công trình sống động, ánh ngọc và thủ lĩnh
    if (mode === 'title') {
      const { u, cx, ground } = sceneLayout();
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
      c.save();
      c.translate(cx, ground);
      const k = u * kingdomScale({ u, cx, ground });
      c.scale(k, k);
      animateKingdom(c, t, getKingdom());
      c.restore();
      const skin = getSkin();
      for (const [id, dx, dy, size] of LEADERS) {
        if (skin === 'ocean') drawUnit(c, id, cx + dx * u, ground + dy * u, size * 1.08 * u, t, getSprite('units', id));
        else drawUnit(c, id, cx + dx * u, ground + dy * u, size * 1.08 * u, t, undefined, (k2, phase) => paintSkinned(k2, id, phase, skin));
      }
    } else {
      emblem?.(c, t);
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
      unwatch();
      cancelAnimationFrame(raf);
    },
  };
}
