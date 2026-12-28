/**
 * Sân đấu 2.5D: đường tiến quân phía trên, thềm san hô 5×4, Cổng Ngọc Trai ở đáy.
 * Chỉ vẽ: trạng thái lấy từ reefEngine, hiệu ứng lấy từ hàng đợi sự kiện.
 */
import { CELLS, COLS, ROWS, SPAWN_Y, type Battle, type BattleEvent, type Enemy, type Unit } from '../game/reefTypes.ts';
import { ENEMY_SPECS } from '../game/reefUnits.ts';
import { canMerge, maxHpOf, mergeableCells } from '../game/reefEngine.ts';
import { backdrop, farReef, surface, type Rect } from './oceanScene.ts';
import {
  anemone, brainCoral, contactShadow, CORAL, coralBranch, ellipse, ENEMY_PAINTERS, gloss, paintUnit, pearl,
  pedestal, rng, rock, solid, sparkle, tierBack, TIER_TONES, tierFront, type Ctx, type EnemyArt, type UnitId,
} from './reefArt.ts';
import { getSprite, loadSprites } from './spriteLoader.ts';

const TAU = Math.PI * 2;

export interface ViewState {
  selected: number | null;
  drag: { from: number; x: number; y: number } | null;
  aim: { x: number; y: number } | null;
  /** Đến thời điểm này (ms) thì rung viền các cặp ghép được. */
  hintUntil: number;
}

interface Geometry {
  stage: Rect;
  cx: number;
  cell: number;
  rowH: number;
  boardTop: number;
  laneTop: number;
  laneUnit: number;
}

interface Effect {
  event: BattleEvent;
  born: number;
  life: number;
  seed: number;
}

interface Anim {
  born: number;
  attack: number;
  seen: number;
}

const LIFE: Partial<Record<BattleEvent['type'], number>> = {
  beam: 0.3, bounce: 0.25, bolt: 0.28, ink: 0.55, smash: 0.35, bump: 0.25, zap: 0.45, damage: 0.65, armorBreak: 0.5,
  death: 0.6, merge: 0.6, summon: 0.45, sell: 0.6, econ: 1.1, vortex: 0.9, shield: 0.9, gateHit: 0.35, unitDown: 0.6,
};

export function createBattleView(canvas: HTMLCanvasElement, getStage: () => Rect | null) {
  const c = canvas.getContext('2d', { alpha: false })!;
  let W = 0, H = 0, dpr = 1, dead = false;
  let geo: Geometry = { stage: { x: 0, y: 0, w: 1, h: 1 }, cx: 0, cell: 1, rowH: 1, boardTop: 0, laneTop: 0, laneUnit: 1 };
  let still: HTMLCanvasElement | null = null;
  let stillKey = '';
  let shake = 0;
  let effects: Effect[] = [];
  const anims = new Map<number, Anim>();
  const sprites = new Map<string, HTMLCanvasElement>();

  // ── Toạ độ thế giới ↔ màn hình (phối cảnh nhẹ) ──
  const persp = (y: number) => 0.82 + 0.18 * Math.min(1, Math.max(0, (y - SPAWN_Y) / (ROWS - SPAWN_Y)));
  const sy = (y: number) => geo.boardTop + y * (y >= 0 ? geo.rowH : geo.laneUnit);
  const sx = (x: number, y: number) => geo.cx + (x - COLS / 2) * geo.cell * persp(y);
  const toWorld = (px: number, py: number) => {
    const y = (py - geo.boardTop) / (py >= geo.boardTop ? geo.rowH : geo.laneUnit);
    return { x: (px - geo.cx) / (geo.cell * persp(y)) + COLS / 2, y };
  };
  const cellAt = (px: number, py: number): number | null => {
    const { x, y } = toWorld(px, py);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null;
    return Math.floor(y) * COLS + Math.floor(x);
  };
  /** Tâm ô trên màn hình và kích thước ô. */
  const cellPos = (i: number) => {
    const x = (i % COLS) + 0.5;
    const y = Math.floor(i / COLS) + 0.5;
    return { x: sx(x, y), y: sy(y), size: geo.cell * persp(y) };
  };

  function quad(k: Ctx, col: number, row: number, inset: number, r: number) {
    const pts: [number, number][] = [
      [col + inset, row + inset], [col + 1 - inset, row + inset], [col + 1 - inset, row + 1 - inset], [col + inset, row + 1 - inset],
    ].map(([x, y]) => [sx(x, y), sy(y)]);
    k.beginPath();
    k.moveTo((pts[0][0] + pts[3][0]) / 2, (pts[0][1] + pts[3][1]) / 2);
    for (let i = 0; i < 4; i++) k.arcTo(...pts[i], ...pts[(i + 1) % 4], r);
    k.closePath();
  }

  function drawStill(k: Ctx, battle: Battle) {
    const { cell, boardTop, laneTop, stage, cx, rowH } = geo;
    backdrop(k, W, H);
    farReef(k, W, H, laneTop + (boardTop - laneTop) * 0.28);
    // đáy biển: đường tiến quân có chiều sâu
    const floor = k.createLinearGradient(0, laneTop, 0, H);
    floor.addColorStop(0, 'rgba(8,76,118,0)');
    floor.addColorStop(0.18, '#1b7c95');
    floor.addColorStop(0.45, '#7ec4a8');
    floor.addColorStop(0.7, '#d3dcae');
    floor.addColorStop(1, '#4a9a90');
    k.fillStyle = floor;
    k.fillRect(0, laneTop, W, H - laneTop);
    for (let col = 0; col < COLS; col++) {
      k.beginPath();
      k.moveTo(sx(col + 0.12, SPAWN_Y), sy(SPAWN_Y));
      k.lineTo(sx(col + 0.88, SPAWN_Y), sy(SPAWN_Y));
      k.lineTo(sx(col + 0.9, 0), sy(0));
      k.lineTo(sx(col + 0.1, 0), sy(0));
      const lane = k.createLinearGradient(0, sy(SPAWN_Y), 0, sy(0));
      lane.addColorStop(0, 'rgba(255,255,230,0)');
      lane.addColorStop(1, `rgba(255,250,215,${col % 2 ? 0.2 : 0.32})`);
      k.fillStyle = lane;
      k.fill();
    }
    const rand = rng(7);
    for (let i = 0; i < 260; i++) {
      const y = laneTop + 30 + rand() * (H - laneTop);
      k.fillStyle = rand() > 0.5 ? 'rgba(255,255,235,.4)' : 'rgba(12,82,96,.22)';
      ellipse(rand() * W, y, 0.6 + rand() * 1.8, 0.5 + rand())(k);
      k.fill();
    }
    // san hô hai bên đường
    const u = cell / 74;
    const edge = cell * 2.75;
    const tones = [CORAL.pink, CORAL.teal, CORAL.violet, CORAL.orange];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const y = SPAWN_Y * (0.85 - Math.floor(i / 2) * 0.33);
      const x = cx + side * Math.min(W / 2 - 6, edge + (stage.w / 2 - edge) * 0.5);
      if (i % 3 === 0) brainCoral(k, x, sy(y), 18 * u, tones[i % 4]);
      else if (i % 3 === 1) coralBranch(k, x, sy(y), 62 * u, tones[i % 4], i * 13);
      else anemone(k, x, sy(y), 18 * u, tones[i % 4]);
    }

    // thềm đá san hô vát dày
    const pad = cell * 0.11;
    const depth = Math.max(12, Math.min(16, cell * 0.2));
    const left = [sx(0, 0) - pad, boardTop - pad] as const;
    const right = [sx(COLS, 0) + pad, boardTop - pad] as const;
    const br = [sx(COLS, ROWS) + pad, sy(ROWS) + pad * 0.6] as const;
    const bl = [sx(0, ROWS) - pad, sy(ROWS) + pad * 0.6] as const;
    const outline = () => {
      k.beginPath();
      k.moveTo(cx, left[1]);
      k.arcTo(...right, ...br, 20);
      k.arcTo(...br, ...bl, 20);
      k.arcTo(...bl, ...left, 20);
      k.arcTo(...left, ...right, 20);
      k.closePath();
    };
    contactShadow(k, cx + 12, sy(ROWS) + depth, cell * 3.3, cell * 0.75, 0.55);
    k.save();
    k.translate(0, depth);
    outline();
    const side = k.createLinearGradient(left[0], 0, right[0], 0);
    side.addColorStop(0, '#c5608c');
    side.addColorStop(0.35, '#e88aa4');
    side.addColorStop(1, '#6a2a68');
    k.fillStyle = side;
    k.fill();
    k.restore();
    outline();
    const top = k.createLinearGradient(left[0], left[1], br[0], br[1]);
    top.addColorStop(0, '#ffdcd4');
    top.addColorStop(0.5, '#f29ab4');
    top.addColorStop(1, '#a9528f');
    k.fillStyle = top;
    k.fill();
    k.strokeStyle = 'rgba(255,255,255,.7)';
    k.lineWidth = 1.5;
    k.stroke();

    for (let i = 0; i < CELLS; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const type = battle.cells[i].type;
      // ô lõm: thành trên-trái tối, mép dưới-phải bắt sáng
      quad(k, col, row, 0.045, 10);
      k.fillStyle = '#7b3f78';
      k.fill();
      k.save();
      quad(k, col, row, 0.045, 10);
      k.clip();
      k.translate(2.5, 3.5);
      quad(k, col, row, 0.045, 10);
      const even = (row + col) % 2 === 0;
      const g = k.createLinearGradient(sx(col, row), sy(row), sx(col + 1, row + 1), sy(row + 1));
      g.addColorStop(0, type === 'shell_econ' ? '#fff3d8' : even ? '#d9f7ea' : '#c3eee8');
      g.addColorStop(1, type === 'shell_econ' ? '#f3c98f' : even ? '#a3d8c4' : '#84c4c4');
      k.fillStyle = g;
      k.fill();
      k.restore();
      quad(k, col, row, 0.045, 10);
      k.strokeStyle = 'rgba(255,255,255,.55)';
      k.lineWidth = 1;
      k.stroke();
      const p = cellPos(i);
      if (type === 'rock') {
        rock(k, p.x, p.y + rowH * 0.28, p.size * 0.8, rowH * 0.66);
        for (const [dx, dy] of [[-0.2, -0.2], [0.14, -0.3], [0.05, 0.02]])
          solid(k, ellipse(p.x + dx * p.size, p.y + dy * p.size, p.size * 0.11, p.size * 0.065), ['#d9ffb0', '#66b857', '#245f34'], [p.x + dx * p.size - 8, p.y + dy * p.size - 5, 16, 10], 0);
      }
      if (type === 'shell_econ') shellTile(k, p.x, p.y + rowH * 0.12, p.size);
    }

    // Cổng Ngọc Trai dưới đáy thềm
    const gy = sy(ROWS) + depth + cell * 0.6;
    const R = cell * 0.62;
    k.save();
    k.translate(cx, gy);
    contactShadow(k, 8, cell * 0.2, cell * 2.7, cell * 0.3, 0.4);
    const rail = (x0: number, x1: number) => {
      solid(k, (p) => { p.beginPath(); p.roundRect(x0, -cell * 0.1, x1 - x0, cell * 0.24, cell * 0.12); }, ['#fff3da', '#f0c27c', '#96602f'], [x0, -cell * 0.1, x1 - x0, cell * 0.24], 3);
      for (let x = x0 + cell * 0.25; x < x1 - cell * 0.1; x += cell * 0.5) pearl(k, x, -cell * 0.1, cell * 0.075);
    };
    rail(-cell * 2.55, -R);
    rail(R, cell * 2.55);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.04 + (i / 6) * 0.92);
      solid(k, ellipse(Math.cos(a) * R * 0.62, cell * 0.16 + Math.sin(a) * R * 0.52, R * 0.52, R * 0.2, a), ['#fff0f4', '#ff97ba', '#9c468c'], [-R, -R * 0.7, R * 2, R], 3);
    }
    solid(k, ellipse(0, cell * 0.14, R * 0.46, R * 0.18), ['#fff3cf', '#efc271', '#96602f'], [-R / 2, 0, R, R * 0.4], 2);
    k.restore();
  }

  function shellTile(k: Ctx, x: number, y: number, size: number) {
    contactShadow(k, x, y + size * 0.14, size * 0.42, size * 0.12);
    // nắp mở hé phía sau
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (1.08 + (i / 5) * 0.84);
      solid(k, ellipse(x + Math.cos(a) * size * 0.2, y + Math.sin(a) * size * 0.19, size * 0.21, size * 0.085, a), ['#fff6e0', '#ffc46b', '#b8651c'], [x - size * 0.4, y - size * 0.4, size * 0.8, size * 0.5], 2);
    }
    solid(k, ellipse(x, y + size * 0.1, size * 0.32, size * 0.12), ['#ffe9c4', '#eba64e', '#8f5016'], [x - size * 0.32, y, size * 0.64, size * 0.24], 3);
    pearl(k, x, y - size * 0.01, size * 0.14);
  }

  // ── Sprite cache ──
  function unitSprite(kind: UnitId, tier: number, blink: boolean) {
    const key = `${kind}${tier}${blink}`;
    let sprite = sprites.get(key);
    if (sprite) return sprite;
    const s = geo.cell;
    const [el, k] = surface(s * 1.8, s * 1.9, dpr);
    k.translate(s * 0.9, s * 1.55);
    pedestal(k, tier, s * 0.43);
    k.save();
    k.translate(0, s * 0.02);
    k.scale((s / 100) * (0.64 + tier * 0.022), (s / 100) * (0.64 + tier * 0.022));
    tierBack(k, tier);
    const webp = getSprite('units', kind);
    if (webp) k.drawImage(webp, -50, -100, 100, 100);
    else paintUnit(k, kind, blink ? 3.62 : 0.6);
    tierFront(k, tier);
    k.restore();
    // huy hiệu cấp: đọc được ngay, không cần chữ
    const bx = s * 0.3;
    const by = s * 0.16;
    solid(k, ellipse(bx, by, s * 0.155, s * 0.155), TIER_TONES[tier - 1], [bx - s * 0.155, by - s * 0.155, s * 0.31, s * 0.31], 2);
    k.font = `800 ${Math.round(s * 0.22)}px "Baloo 2 Variable", sans-serif`;
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillStyle = tier === 1 ? '#14566a' : '#fff';
    if (tier > 1) {
      k.shadowColor = 'rgba(0,25,55,.65)';
      k.shadowBlur = 3;
    }
    k.fillText(String(tier), bx, by + s * 0.012);
    sprites.set(key, (sprite = el));
    return sprite;
  }

  function enemySprite(kind: EnemyArt) {
    let sprite = sprites.get(kind);
    if (sprite) return sprite;
    const s = geo.cell;
    const big = kind === 'emperor' ? 1.8 : kind === 'crablet' ? 0.55 : 0.86;
    const [el, k] = surface(s * big * 1.5, s * big * 1.5, dpr);
    k.translate(s * big * 0.75, s * big * 1.28);
    k.scale((s * big) / 100, (s * big) / 100);
    const webp = getSprite('units', kind);
    if (webp) k.drawImage(webp, -50, -100, 100, 100);
    else ENEMY_PAINTERS[kind](k);
    sprites.set(kind, (sprite = el));
    return sprite;
  }

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const stage = getStage() ?? { x: 0, y: 0, w: W, h: H };
    const cell = Math.min(stage.w / 5.3, stage.h / 6.7, 128);
    const rowH = cell * 0.84;
    const boardTop = stage.y + stage.h - cell * 1.36 - 8 - rowH * ROWS;
    const laneTop = stage.y + 4;
    // Quái xuất hiện dưới mép trên một chút để không bị HUD che.
    geo = { stage, cx: stage.x + stage.w / 2, cell, rowH, boardTop, laneTop, laneUnit: (boardTop - laneTop - cell * 0.55) / -SPAWN_Y };
    sprites.clear();
    stillKey = '';
  }

  function drawUnitAt(u: Unit, x: number, y: number, now: number, alpha = 1, lift = 0) {
    const s = geo.cell;
    let a = anims.get(u.id);
    if (!a) anims.set(u.id, (a = { born: now, attack: -9, seen: u.attackedAt }));
    if (u.attackedAt !== a.seen) {
      a.seen = u.attackedAt;
      a.attack = now;
    }
    const scale = (y - geo.boardTop) / (geo.rowH * ROWS) * 0.08 + 0.92;
    const breathe = Math.sin(now * 2.4 + u.id) * 0.022;
    // squash & stretch lúc mới ra hoặc vừa ghép
    const age = now - a.born;
    const pop = age < 0.45 ? Math.sin(age * 22) * Math.exp(-age * 8) * 0.34 : 0;
    const jab = Math.max(0, 1 - (now - a.attack) / 0.18);
    const fall = age < 0.18 ? (1 - age / 0.18) * s * 0.5 : 0;
    const sprite = unitSprite(u.kind, u.tier, (now + u.id * 0.7) % 3.7 > 3.55);
    c.save();
    c.globalAlpha = alpha * (u.down ? 0.45 : 1);
    c.translate(x, y - lift - fall);
    c.scale(scale * (1 + pop + breathe - jab * 0.06), scale * (1 - pop - breathe + jab * 0.1));
    if (u.tier === 5 && !u.down) {
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, -s * 0.3, 0, 0, -s * 0.3, s * 0.75);
      g.addColorStop(0, `rgba(255,190,50,${0.22 + Math.sin(now * 4) * 0.1})`);
      g.addColorStop(1, 'rgba(255,190,50,0)');
      c.fillStyle = g;
      c.fillRect(-s, -s * 1.2, s * 2, s * 1.8);
      c.globalCompositeOperation = 'source-over';
    }
    c.drawImage(sprite, -s * 0.9, -s * 1.55 - jab * s * 0.06, s * 1.8, s * 1.9);
    c.restore();
    if (u.tier >= 4 && !u.down)
      for (let i = 0; i < u.tier - 2; i++) {
        const angle = now * 1.6 + (i * TAU) / (u.tier - 2);
        sparkle(c, x + Math.cos(angle) * s * 0.46, y - lift - s * 0.38 + Math.sin(angle) * s * 0.2, s * 0.07, 0.95);
      }
    if (u.down) bubbleRing(x, y - s * 0.55, s * 0.12, now);
    if (u.stun > 0) stars(x, y - s * 0.85, s, now, '#ffe761');
  }

  function bubbleRing(x: number, y: number, r: number, now: number) {
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = 'rgba(235,255,255,.9)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(x + (i - 1) * r * 1.4, y - ((now * 18 + i * 9) % 16), r * (0.35 + i * 0.12), 0, TAU);
      c.stroke();
    }
  }

  function stars(x: number, y: number, s: number, now: number, color: string) {
    for (let i = 0; i < 3; i++) {
      const a = now * 5 + (i * TAU) / 3;
      c.fillStyle = color;
      ellipse(x + Math.cos(a) * s * 0.24, y + Math.sin(a) * s * 0.08, s * 0.05, s * 0.05)(c);
      c.fill();
    }
  }

  function bar(x: number, y: number, w: number, h: number, ratio: number, from: string, to: string) {
    c.fillStyle = 'rgba(3,40,66,.72)';
    c.beginPath();
    c.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, h);
    c.fill();
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(x - w / 2, y, Math.max(h, w * Math.max(0, ratio)), h, h / 2);
    c.fill();
  }

  function drawEnemy(e: Enemy, now: number, battle: Battle) {
    const s = geo.cell * persp(e.y);
    const k = s / geo.cell;
    const sprite = enemySprite(e.kind);
    const w = sprite.width / dpr;
    const h = sprite.height / dpr;
    const x = sx(e.x, e.y);
    // Boss cao: không cho đầu chui lên thanh máu Boss và HUD.
    const floor = e.kind === 'emperor' ? geo.laneTop + 34 + s * 1.7 : -Infinity;
    const y = Math.max(floor, sy(e.y) + s * 0.32);
    const spec = ENEMY_SPECS[e.kind];
    const dashing = e.kind === 'swordfish' && !e.slow && e.age > 2.2;
    const lunge = Math.max(0, 1 - (battle.time - e.attackedAt) / 0.2) * s * 0.14;
    const hop = e.freeze > 0 ? 0 : Math.abs(Math.sin(now * (e.kind === 'jelly' ? 3 : 7) + e.id)) * s * (e.kind === 'jelly' ? 0.14 : 0.05);
    // vùng bóng đổ khi quái bơi vào
    contactShadow(c, x + 4, y, s * spec.size * 1.3, s * spec.size * 0.45, 0.42);
    if (dashing) {
      c.strokeStyle = 'rgba(225,255,255,.7)';
      c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        c.lineWidth = 3 - Math.abs(i);
        c.beginPath();
        c.moveTo(x + i * s * 0.18, y - s * 0.85);
        c.lineTo(x + i * s * 0.22, y - s * (1.45 + Math.sin(now * 20 + i) * 0.15));
        c.stroke();
      }
    }
    c.save();
    c.translate(x, y - hop + lunge);
    c.rotate(e.freeze > 0 ? 0 : Math.sin(now * 6 + e.id) * 0.05);
    const born = Math.min(1, e.age / 0.5);
    c.globalAlpha = born;
    const sw = w * k;
    const sh = h * k;
    c.drawImage(sprite, -sw / 2, -sh * 0.853, sw, sh);
    if (battle.time - e.hitAt < 0.08) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.55;
      c.drawImage(sprite, -sw / 2, -sh * 0.853, sw, sh);
    }
    c.restore();
    if (e.freeze > 0 || e.slow > 0) {
      c.fillStyle = e.freeze > 0 ? 'rgba(190,240,255,.5)' : 'rgba(150,90,230,.45)';
      ellipse(x, y - s * 0.04, s * spec.size * 1.1, s * 0.11)(c);
      c.fill();
      if (e.freeze > 0) sparkle(c, x + s * 0.2, y - s * 0.6, s * 0.12, 0.95);
    }
    if (e.shield > 0) {
      c.strokeStyle = `rgba(150,240,255,${0.45 + (e.shield / e.maxShield) * 0.4})`;
      c.lineWidth = 3;
      ellipse(x, y - s * 0.75, s * 1.15, s * 0.95)(c);
      c.stroke();
    }
    if (e.kind === 'emperor') return;
    const top = y - s * (e.kind === 'crablet' ? 0.55 : 0.92);
    if (e.hp < e.maxHp) bar(x, top, s * 0.56, 5, e.hp / e.maxHp, '#ffb3a6', '#ea3d55');
    if (spec.armored) stoneShield(x - s * 0.4, top + 3, s * 0.14);
  }

  function stoneShield(x: number, y: number, r: number) {
    solid(c, (k) => {
      k.beginPath();
      k.moveTo(x - r, y - r);
      k.quadraticCurveTo(x, y - r * 0.6, x + r, y - r);
      k.quadraticCurveTo(x + r, y + r * 0.6, x, y + r * 1.2);
      k.quadraticCurveTo(x - r, y + r * 0.6, x - r, y - r);
    }, ['#ffffff', '#a9c2c6', '#4a6a78'], [x - r, y - r, r * 2, r * 2], 1.5);
  }

  // ── Hiệu ứng ──
  function zigzag(x0: number, y0: number, x1: number, y1: number, seed: number, width: number, color: string) {
    const rand = rng(seed + 1);
    c.beginPath();
    c.moveTo(x0, y0);
    for (let i = 1; i < 6; i++)
      c.lineTo(x0 + ((x1 - x0) * i) / 6 + (rand() - 0.5) * 18, y0 + ((y1 - y0) * i) / 6 + (rand() - 0.5) * 18);
    c.lineTo(x1, y1);
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = color;
    c.lineWidth = width * 2.6;
    c.stroke();
    c.strokeStyle = '#fff';
    c.lineWidth = width;
    c.stroke();
  }

  function burst(x: number, y: number, p: number, r: number, seed: number, n: number) {
    const rand = rng(seed + 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand();
      const d = r * (0.3 + rand() * 0.7) * (1 - (1 - p) ** 2);
      c.fillStyle = 'rgba(225,255,250,.35)';
      c.strokeStyle = '#fff';
      c.lineWidth = 1.2;
      ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75 - p * 12, 2 + rand() * 4, 2 + rand() * 4)(c);
      c.fill();
      c.stroke();
    }
  }

  function drawEffect(fx: Effect, p: number) {
    const e = fx.event;
    const s = geo.cell;
    const fade = 1 - p;
    c.save();
    c.globalAlpha = Math.min(1, fade * 1.6);
    if (e.type === 'beam') {
      c.globalCompositeOperation = 'lighter';
      const x0 = sx(e.x, e.y), y0 = sy(e.y) - s * 0.3;
      const x1 = sx(e.x, e.toY), y1 = sy(e.toY) - s * 0.2;
      const w = s * (0.1 + e.tier * 0.045) * (1 - p * 0.6);
      const glow = e.frost ? '90,170,255' : '255,205,80';
      c.lineCap = 'round';
      for (const [k, color] of [[3.2, `rgba(${glow},.22)`], [1.8, `rgba(${glow},.55)`], [0.6, 'rgba(255,255,255,.95)']] as const) {
        c.strokeStyle = color;
        c.lineWidth = w * k;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      }
      sparkle(c, x0, y0, s * 0.22, fade);
    } else if (e.type === 'bounce' || e.type === 'bolt') {
      c.globalCompositeOperation = 'lighter';
      zigzag(sx(e.x, e.y), sy(e.y), sx(e.x1, e.y1), sy(e.y1), fx.seed, e.type === 'bolt' ? 3 : 2, e.type === 'bolt' ? 'rgba(180,120,255,.6)' : 'rgba(255,200,70,.6)');
    } else if (e.type === 'ink') {
      const x = sx(e.x, e.y), y = sy(e.y);
      const r = e.radius * s * (0.45 + 0.55 * Math.min(1, p * 3));
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(110,40,190,.85)');
      g.addColorStop(0.65, 'rgba(150,70,220,.6)');
      g.addColorStop(1, 'rgba(190,130,250,0)');
      c.fillStyle = g;
      c.translate(x, y);
      c.scale(1, 0.66);
      c.translate(-x, -y);
      ellipse(x, y, r, r)(c);
      c.fill();
      const rand = rng(fx.seed);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const d = r * (0.55 + rand() * 0.5);
        c.fillStyle = 'rgba(100,35,180,.8)';
        ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.09, r * 0.09)(c);
        c.fill();
      }
    } else if (e.type === 'smash') {
      const x = sx(e.x, e.y), y = sy(e.y) + s * 0.1;
      for (let i = 0; i < 2; i++) {
        c.strokeStyle = i ? 'rgba(255,255,255,.95)' : 'rgba(255,120,60,.75)';
        c.lineWidth = (i ? 3 : 9) * fade;
        ellipse(x, y, (e.radius + 0.15) * s * (0.3 + p), (e.radius + 0.15) * s * (0.3 + p) * 0.55)(c);
        c.stroke();
      }
      if (e.armored) sparkle(c, x, y - s * 0.3, s * 0.3 * fade, 1);
    } else if (e.type === 'bump') {
      burst(sx(e.x, e.y), sy(e.y), p, s * 0.35, fx.seed, 4);
    } else if (e.type === 'zap') {
      c.globalCompositeOperation = 'lighter';
      const x = sx(e.x, e.y), y = sy(e.y);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + p;
        zigzag(x, y - s * 0.3, x + Math.cos(a) * e.radius * s, y + Math.sin(a) * e.radius * s * 0.7, fx.seed + i, 1.8, i % 2 ? 'rgba(255,220,60,.6)' : 'rgba(190,110,255,.6)');
      }
    } else if (e.type === 'damage') {
      const x = sx(e.x, e.y) + ((fx.seed % 30) - 15), y = sy(e.y) - s * 0.45 - p * s * 0.45;
      c.font = `800 ${Math.round(s * (e.crit ? 0.3 : 0.21))}px "Baloo 2 Variable", sans-serif`;
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(8,44,74,.75)';
      c.strokeText(String(e.amount), x, y);
      c.fillStyle = e.crit ? '#ffe45c' : '#fff';
      c.fillText(String(e.amount), x, y);
    } else if (e.type === 'armorBreak') {
      const x = sx(e.x, e.y) - s * 0.3, y = sy(e.y) - s * 0.4;
      const rand = rng(fx.seed);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + rand();
        const d = p * s * 0.55;
        solid(c, ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d + p * p * s * 0.4, s * 0.07 * fade + 1, s * 0.05 * fade + 1, a), ['#fff', '#a9c2c6', '#4a6a78'], [x + Math.cos(a) * d - 4, y + Math.sin(a) * d - 4, 8, 8], 0);
      }
    } else if (e.type === 'death') {
      burst(sx(e.x, e.y), sy(e.y), p, s * 0.7, fx.seed, 11);
      pearl(c, sx(e.x, e.y), sy(e.y) - p * s * 0.9, s * 0.1);
    } else if (e.type === 'merge' || e.type === 'summon' || e.type === 'sell' || e.type === 'unitDown') {
      const at = cellPos(e.cell);
      const big = e.type === 'merge';
      if (big) {
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, s * (0.5 + p));
        g.addColorStop(0, `rgba(255,252,220,${fade})`);
        g.addColorStop(1, 'rgba(120,255,230,0)');
        c.fillStyle = g;
        ellipse(at.x, at.y, s * (0.5 + p), s * (0.5 + p))(c);
        c.fill();
        c.globalCompositeOperation = 'source-over';
        c.strokeStyle = TIER_TONES[e.tier - 1][1];
        c.lineWidth = 5 * fade;
        ellipse(at.x, at.y + s * 0.1, s * (0.3 + p * 0.8), s * (0.3 + p * 0.8) * 0.5)(c);
        c.stroke();
      }
      burst(at.x, at.y - s * 0.2, p, s * (big ? 0.85 : 0.5), fx.seed, big ? 14 : 7);
    } else if (e.type === 'econ') {
      const at = cellPos(e.cell);
      for (let i = 0; i < 4; i++) pearl(c, at.x + Math.sin(i * 2.1) * s * 0.25, at.y - p * s * (0.8 + i * 0.25), s * 0.09);
      sparkle(c, at.x, at.y - s * 0.2, s * 0.4 * fade, fade);
    } else if (e.type === 'vortex') {
      const x = sx(e.x, e.y), y = sy(e.y);
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(90,225,235,.8)';
        c.lineWidth = 5 - i * 0.6;
        const r = s * (1.9 - i * 0.32) * (1 - p * 0.45);
        const a = p * 11 + i * 1.3;
        c.beginPath();
        c.ellipse(x, y - i * 5, r, r * 0.45, 0, a, a + 4.2);
        c.stroke();
      }
    } else if (e.type === 'gateHit') {
      c.fillStyle = 'rgba(255,80,90,.45)';
      ellipse(sx(e.x, ROWS), sy(ROWS) + s * 0.6, s * (0.3 + p), s * 0.2)(c);
      c.fill();
    }
    c.restore();
  }

  function drawGate(battle: Battle, now: number) {
    const { cell, cx } = geo;
    const depth = Math.max(12, Math.min(16, cell * 0.2));
    const gy = sy(ROWS) + depth + cell * 0.6;
    const ratio = battle.gateHp / battle.level.gateHp;
    c.save();
    c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(cx, gy - cell * 0.12, 2, cx, gy - cell * 0.12, cell * 0.75);
    g.addColorStop(0, `rgba(255,246,215,${0.6 + Math.sin(now * 2) * 0.15})`);
    g.addColorStop(1, 'rgba(255,246,215,0)');
    c.fillStyle = g;
    c.fillRect(cx - cell, gy - cell, cell * 2, cell * 1.8);
    c.restore();
    pearl(c, cx, gy - cell * 0.12, cell * 0.25);
    const w = Math.min(cell * 3.6, geo.stage.w - 24);
    bar(cx, gy + cell * 0.3, w, 13, ratio, ratio > 0.45 ? '#b6ffd9' : '#ffd2a0', ratio > 0.45 ? '#17b98f' : '#ef5a3c');
    c.font = '800 12px "Baloo 2 Variable", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(3,40,66,.8)';
    const text = `${Math.ceil(battle.gateHp)}${battle.gateShield > 0 ? ` +${Math.ceil(battle.gateShield)}` : ''}`;
    c.strokeText(text, cx, gy + cell * 0.3 + 7);
    c.fillStyle = '#fff';
    c.fillText(text, cx, gy + cell * 0.3 + 7);
    c.textBaseline = 'alphabetic';
    if (battle.gateShield > 0) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = 'rgba(255,220,110,.28)';
      c.strokeStyle = 'rgba(255,240,170,.95)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(cx, gy + cell * 0.2, cell * 2.7, cell * 0.85, 0, Math.PI, TAU);
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  function water(battle: Battle, now: number) {
    const low = battle.tide === 'low';
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(W * (0.08 + i * 0.28), -30);
      c.rotate(-0.3 + Math.sin(now * 0.35 + i * 2) * 0.06);
      const g = c.createLinearGradient(0, 0, 0, H * 0.7);
      g.addColorStop(0, low ? 'rgba(255,214,130,.3)' : battle.tide === 'high' ? 'rgba(160,255,235,.34)' : 'rgba(215,255,240,.22)');
      g.addColorStop(1, 'rgba(200,255,240,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-10, 0);
      c.lineTo(18, 0);
      c.lineTo(70 + i * 8, H * 0.7);
      c.lineTo(-40, H * 0.7);
      c.fill();
      c.restore();
    }
    // gợn caustics trên đáy
    c.strokeStyle = low ? 'rgba(255,205,110,.3)' : battle.tide === 'high' ? 'rgba(130,255,225,.34)' : 'rgba(225,255,245,.18)';
    c.lineWidth = 2.5;
    for (let row = 0; row < 5; row++) {
      const base = geo.laneTop + 30 + ((geo.boardTop - geo.laneTop - 40) * row) / 4;
      c.beginPath();
      for (let x = 0; x <= W + 14; x += 14) {
        const y = base + Math.sin(x * 0.045 + now * 1.3 + row * 2) * 5 + Math.sin(x * 0.11 - now) * 3;
        if (x) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();
    if (battle.tide !== 'none') {
      c.fillStyle = low ? 'rgba(255,170,60,.09)' : 'rgba(40,220,230,.08)';
      c.fillRect(0, 0, W, H);
    }
    // cá con bơi phía xa
    c.fillStyle = 'rgba(6,70,120,.35)';
    for (let i = 0; i < 7; i++) {
      const x = ((now * 16 + i * 17 + (i % 3) * 9) % (W + 160)) - 80;
      const y = geo.laneTop + 24 + (i % 3) * 13 + Math.sin(now * 2 + i) * 3;
      ellipse(x, y, 6, 3)(c);
      c.fill();
      c.beginPath();
      c.moveTo(x - 5, y);
      c.lineTo(x - 11, y - 3);
      c.lineTo(x - 11, y + 3);
      c.fill();
    }
  }

  function highlight(i: number, color: string, width: number, grow = 0) {
    quad(c, i % COLS, Math.floor(i / COLS), 0.05 - grow, 10);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = color;
    c.fill();
    c.restore();
  }

  function draw(battle: Battle, view: ViewState) {
    if (dead || !W || !H) return;
    const ms = performance.now();
    const now = ms / 1000;
    const key = `${W}x${H}:${battle.cells.map((cell) => cell.type[0]).join('')}`;
    if (key !== stillKey) {
      const [el, k] = surface(W, H, dpr);
      drawStill(k, battle);
      still = el;
      stillKey = key;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(still!, 0, 0);
    shake *= 0.86;
    const jx = shake > 0.3 ? (Math.random() - 0.5) * shake : 0;
    const jy = shake > 0.3 ? (Math.random() - 0.5) * shake : 0;
    if (shake > 0.3) c.drawImage(still!, jx * dpr, jy * dpr);
    c.setTransform(dpr, 0, 0, dpr, jx * dpr, jy * dpr);
    water(battle, now);

    // ánh ngọc của Vỏ Sò Ngọc
    battle.cells.forEach((cell, i) => {
      if (cell.type !== 'shell_econ') return;
      const p = cellPos(i);
      const pulse = 0.5 + Math.sin(now * 2.4 + i) * 0.3;
      sparkle(c, p.x + p.size * 0.12, p.y - p.size * 0.1, p.size * 0.14 * pulse, 0.95);
      c.fillStyle = `rgba(255,238,200,${pulse * 0.22})`;
      ellipse(p.x, p.y, p.size * 0.44, p.size * 0.34)(c);
      c.fill();
    });

    // viền gợi ý
    const source = view.drag?.from ?? view.selected;
    if (source !== null && source !== undefined) {
      highlight(source, '#fff27a', 3);
      for (let i = 0; i < CELLS; i++)
        if (canMerge(battle, source, i)) highlight(i, '#4dffd2', 3 + Math.sin(now * 8), 0.01);
    }
    if (ms < view.hintUntil) for (const i of mergeableCells(battle)) highlight(i, '#fff27a', 3, Math.sin(now * 40) * 0.025);
    if (view.drag) {
      const over = cellAt(view.drag.x, view.drag.y);
      if (over !== null && over !== view.drag.from && battle.cells[over].type === 'normal') highlight(over, '#ffffff', 2.5);
    }

    drawGate(battle, now);

    // quân và quái xếp theo chiều sâu
    const layers: { y: number; draw: () => void }[] = [];
    battle.cells.forEach((cell, i) => {
      const u = cell.unit;
      if (!u) return;
      const p = cellPos(i);
      const y = p.y + geo.rowH * 0.22;
      layers.push({
        y: Math.floor(i / COLS) + 0.5,
        draw: () => {
          drawUnitAt(u, p.x, y, now, view.drag?.from === i ? 0.3 : 1);
          if (!u.down && u.hp < maxHpOf(battle, u)) bar(p.x - p.size * 0.14, y + p.size * 0.2, p.size * 0.42, 4, u.hp / maxHpOf(battle, u), '#c6ffb0', '#2fb873');
        },
      });
    });
    for (const e of battle.enemies) layers.push({ y: e.y, draw: () => drawEnemy(e, now, battle) });
    layers.sort((a, b) => a.y - b.y).forEach((l) => l.draw());

    for (const p of battle.projectiles) {
      const k = Math.min(1, p.t / p.duration);
      const x = sx(p.x0, p.y0) + (sx(p.x1, p.y1) - sx(p.x0, p.y0)) * k;
      const y = sy(p.y0) + (sy(p.y1) - sy(p.y0)) * k - Math.sin(k * Math.PI) * geo.cell * 0.8;
      const r = geo.cell * (0.1 + p.tier * 0.018);
      solid(c, ellipse(x, y, r, r), ['#f1c8ff', '#8a3fd8', '#3c1478'], [x - r, y - r, r * 2, r * 2], 2);
      gloss(c, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.22);
    }

    effects = effects.filter((fx) => now - fx.born < fx.life);
    for (const fx of effects) drawEffect(fx, Math.max(0, (now - fx.born) / fx.life));

    if (view.drag) {
      const cell = battle.cells[view.drag.from];
      if (cell.unit) drawUnitAt(cell.unit, view.drag.x, view.drag.y + geo.cell * 0.25, now, 0.95, geo.cell * 0.2);
      else if (cell.type === 'shell_econ') shellTile(c, view.drag.x, view.drag.y, geo.cell);
    }
    if (view.aim) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.setLineDash([9, 7]);
      c.lineDashOffset = -now * 30;
      ellipse(view.aim.x, view.aim.y, geo.cell * 1.5, geo.cell * 0.95)(c);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = 'rgba(160,255,240,.2)';
      c.fill();
    }
  }

  void loadSprites().then(() => {
    sprites.clear();
    stillKey = '';
  });
  void document.fonts.ready.then(() => sprites.clear());

  return {
    resize,
    draw,
    cellAt,
    cellPos,
    toWorld,
    /** Toạ độ y của đỉnh bàn, để DOM đặt nút bỏ qua hướng dẫn. */
    boardRect: () => ({ left: sx(0, 0), right: sx(COLS, 0), top: geo.boardTop }),
    push(event: BattleEvent) {
      const life = LIFE[event.type];
      if (!life) return;
      // Giới hạn số hiệu ứng để giữ khung hình trên máy yếu.
      if (effects.length > 90 && (event.type === 'damage' || event.type === 'bump')) return;
      effects.push({ event, life, born: performance.now() / 1000, seed: Math.floor(Math.random() * 1000) });
    },
    shake(power: number) {
      shake = Math.max(shake, power);
    },
    destroy() {
      dead = true;
    },
  };
}
