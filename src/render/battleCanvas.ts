/**
 * Sân đấu 2.5D: đường tiến quân phía trên, thềm san hô 5×4, Cổng Ngọc Trai ở đáy.
 * Chỉ vẽ: trạng thái lấy từ reefEngine, hiệu ứng lấy từ hàng đợi sự kiện.
 */
import { CELLS, COLS, ROWS, SPAWN_Y, type Battle, type BattleEvent, type Enemy, type Unit } from '../game/reefTypes.ts';
import { ENEMY_SPECS } from '../game/reefUnits.ts';
import { canMerge, flanking, isArmored, maxHpOf, mergeableCells } from '../game/reefEngine.ts';
import { chapterOf } from '../game/reefWaves.ts';
import { backdrop, farReef, surface, THEMES, type Rect } from './oceanScene.ts';
import {
  anemone, brainCoral, contactShadow, CORAL, coralBranch, ellipse, ENEMY_PAINTERS, gloss, pearl,
  pedestal, rng, rock, solid, sparkle, tierBack, TIER_TONES, tierFront, type Ctx, type EnemyArt, type UnitId,
} from './reefArt.ts';
import { getSave } from '../storage.ts';
import { BOARDS, paintFx, paintSkinned, rimDecor } from './skins.ts';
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
  shellBreak: 0.6, inkSpray: 0.5, wipe: 0.55, phase: 1.3, stunWave: 0.7, pulse: 0.7,
  item: 0.8, evolve: 0.7, whale: 3.2,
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
    const chapter = chapterOf(battle.level.id);
    const theme = THEMES[chapter];
    backdrop(k, W, H, theme);
    farReef(k, W, H, laneTop + (boardTop - laneTop) * 0.28, theme);
    // đáy biển: đường tiến quân có chiều sâu
    const floor = k.createLinearGradient(0, laneTop, 0, H);
    floor.addColorStop(0, 'rgba(8,76,118,0)');
    [0.18, 0.45, 0.7, 1].forEach((at, i) => floor.addColorStop(at, theme.floor[i]));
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
      lane.addColorStop(1, `rgba(${chapter === 5 ? '150,170,255' : '255,250,215'},${col % 2 ? 0.2 : 0.32})`);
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
    const tones = chapter === 3 ? [CORAL.orange, CORAL.gold, CORAL.pink, CORAL.orange] : [CORAL.pink, CORAL.teal, CORAL.violet, CORAL.orange];
    if (chapter === 3) cliffs(k);
    if (chapter === 4) columns(k);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const y = SPAWN_Y * (0.85 - Math.floor(i / 2) * 0.33);
      const x = cx + side * Math.min(W / 2 - 6, edge + (stage.w / 2 - edge) * 0.5);
      if (i % 3 === 0) brainCoral(k, x, sy(y), 18 * u, tones[i % 4]);
      else if (i % 3 === 1) coralBranch(k, x, sy(y), 62 * u, tones[i % 4], i * 13);
      else anemone(k, x, sy(y), 18 * u, tones[i % 4]);
    }

    // thềm đá san hô vát dày (màu theo skin đang trang bị)
    const skin = getSave().equippedBoardSkin;
    const board = BOARDS[skin];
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
    side.addColorStop(0, board.side[0]);
    side.addColorStop(0.35, board.side[1]);
    side.addColorStop(1, board.side[2]);
    k.fillStyle = side;
    k.fill();
    k.restore();
    outline();
    const top = k.createLinearGradient(left[0], left[1], br[0], br[1]);
    top.addColorStop(0, board.top[0]);
    top.addColorStop(0.5, board.top[1]);
    top.addColorStop(1, board.top[2]);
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
      k.fillStyle = board.recess;
      k.fill();
      k.save();
      quad(k, col, row, 0.045, 10);
      k.clip();
      k.translate(2.5, 3.5);
      quad(k, col, row, 0.045, 10);
      const even = (row + col) % 2 === 0;
      const g = k.createLinearGradient(sx(col, row), sy(row), sx(col + 1, row + 1), sy(row + 1));
      const tile = type === 'shell_econ' ? ['#fff3d8', '#f3c98f'] : even ? board.even : board.odd;
      g.addColorStop(0, tile[0]);
      g.addColorStop(1, tile[1]);
      k.fillStyle = g;
      k.fill();
      k.restore();
      quad(k, col, row, 0.045, 10);
      k.strokeStyle = board.line;
      k.lineWidth = 1;
      if (board.motif === 'neon') {
        // Viền ô phát quang xanh-hồng xen kẽ.
        k.save();
        k.strokeStyle = even ? '#5ff2ff' : '#ff5ac8';
        k.lineWidth = 2;
        k.shadowColor = k.strokeStyle;
        k.shadowBlur = 10;
        k.stroke();
        k.restore();
      } else k.stroke();
      const p = cellPos(i);
      if (type === 'rock') {
        rock(k, p.x, p.y + rowH * 0.28, p.size * 0.8, rowH * 0.66);
        for (const [dx, dy] of [[-0.2, -0.2], [0.14, -0.3], [0.05, 0.02]])
          solid(k, ellipse(p.x + dx * p.size, p.y + dy * p.size, p.size * 0.11, p.size * 0.065), ['#d9ffb0', '#66b857', '#245f34'], [p.x + dx * p.size - 8, p.y + dy * p.size - 5, 16, 10], 0);
      }
      if (type === 'shell_econ') shellTile(k, p.x, p.y + rowH * 0.12, p.size);
    }

    const rim: [number, number][] = [];
    for (let i = 0; i <= 8; i++) rim.push([sx((i * COLS) / 8, 0), boardTop - pad * 0.7]);
    for (let j = 1; j <= 4; j++) for (const col of [0, COLS]) rim.push([sx(col, j * 0.9) + (col ? pad * 0.7 : -pad * 0.7), sy(j * 0.9)]);
    rimDecor(k, skin, rim, cell);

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

  /** Chương 3: vách đá hẻm núi hai bên, rêu phát sáng. */
  function cliffs(k: Ctx) {
    const { laneTop, boardTop, cell } = geo;
    for (const side of [-1, 1]) {
      const edge = side < 0 ? 0 : W;
      for (let i = 0; i < 4; i++) {
        const y = laneTop + ((boardTop - laneTop) * (i + 0.6)) / 4;
        const r = cell * (0.55 + (i % 2) * 0.2);
        solid(k, ellipse(edge - side * r * 0.15, y, r * 0.75, r), ['#e9b694', '#9a5f62', '#4a2c48'], [edge - r, y - r, r * 2, r * 2], 4);
        for (const [dx, dy] of [[0.35, -0.5], [0.5, 0.1], [0.2, 0.45]])
          solid(k, ellipse(edge - side * r * dx, y + r * dy, r * 0.12, r * 0.07), ['#f2ffc0', '#8fdc62', '#2f7a44'], [edge - side * r * dx - 8, y + r * dy - 5, 16, 10], 0);
      }
    }
  }

  /** Chương 4: cột đá chìm mạ vàng, cái đứng cái gãy. */
  function columns(k: Ctx) {
    const { boardTop, laneTop, cell, cx, stage } = geo;
    for (const side of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const x = cx + side * Math.min(W / 2 - cell * 0.16, stage.w / 2 - cell * 0.05 - i * cell * 0.1);
        const base = laneTop + (boardTop - laneTop) * (0.55 + i * 0.38);
        const h = cell * (i ? 0.9 : 1.5);
        const w = cell * 0.3;
        contactShadow(k, x, base, w, w * 0.4);
        solid(k, (p) => { p.beginPath(); p.roundRect(x - w / 2, base - h, w, h, 4); }, ['#eef0d8', '#8fa4a4', '#3c566a'], [x - w / 2, base - h, w, h], 3);
        for (const y of [base - h, base])
          solid(k, (p) => { p.beginPath(); p.roundRect(x - w * 0.72, y - cell * 0.07, w * 1.44, cell * 0.14, 4); }, ['#fff0b4', '#d3ad55', '#70552a'], [x - w, y - 8, w * 2, 16], 2);
      }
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
    const skin = getSave().equippedUnitSkin;
    const key = `${kind}${tier}${blink}${skin}`;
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
    paintSkinned(k, kind, blink ? 3.62 : 0.6, skin);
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

  /** Boss thu nhỏ khi đường tiến quân ngắn (iPad ngang) để không chui dưới thanh máu. */
  const bossSize = () => Math.min(1.75, Math.max(1.05, (geo.boardTop - geo.laneTop - 50) / (geo.cell * 1.35)));

  function enemySprite(kind: EnemyArt, tint?: string) {
    const key = tint ? `${kind}:${tint}` : kind;
    let sprite = sprites.get(key);
    if (sprite) return sprite;
    const s = geo.cell;
    const boss = kind === 'ancient2' || !!ENEMY_SPECS[kind as Enemy['kind']].boss;
    const big = boss ? bossSize() : kind === 'crablet' || kind === 'shard' ? 0.55 : kind === 'hammerShark' || kind === 'hermit' ? 0.98 : 0.86;
    const [el, k] = surface(s * big * 1.5, s * big * 1.5, dpr);
    k.translate(s * big * 0.75, s * big * 1.28);
    k.scale((s * big) / 100, (s * big) / 100);
    const webp = getSprite('units', kind);
    if (webp) k.drawImage(webp, -50, -100, 100, 100);
    else ENEMY_PAINTERS[kind](k);
    if (tint) {
      // Phủ màu chỉ lên phần đã vẽ.
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalCompositeOperation = 'source-atop';
      k.fillStyle = tint;
      k.fillRect(0, 0, el.width, el.height);
    }
    sprites.set(key, (sprite = el));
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

  function tentacles(x: number, y: number, s: number, now: number, mutant: boolean) {
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const k = i % 3;
      const wave = Math.sin(now * 3 + i * 1.7) * s * 0.18;
      const x1 = x + side * s * (0.55 + k * 0.28);
      const y1 = y - s * (0.55 - k * 0.3) + wave;
      for (const [width, color] of [[s * 0.2, mutant ? '#14604f' : '#3c1470'], [s * 0.1, mutant ? '#4fe0b4' : '#a659e0']] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(x + side * s * 0.3, y - s * 0.4);
        c.quadraticCurveTo(x + side * s * (0.75 + k * 0.1), y - s * (0.1 - k * 0.12) - wave, x1, y1);
        c.stroke();
      }
    }
  }

  function inkDrop(x: number, y: number, r: number) {
    solid(c, (k) => {
      k.beginPath();
      k.moveTo(x, y - r * 1.5);
      k.bezierCurveTo(x + r * 1.3, y, x + r, y + r, x, y + r);
      k.bezierCurveTo(x - r, y + r, x - r * 1.3, y, x, y - r * 1.5);
    }, ['#f1c8ff', '#8a3fd8', '#3c1478'], [x - r, y - r * 1.5, r * 2, r * 2.5], 1.5);
    c.fillStyle = 'rgba(255,255,255,.85)';
    ellipse(x - r * 0.35, y - r * 0.1, r * 0.22, r * 0.34)(c);
    c.fill();
  }

  function brokenShield(x: number, y: number, r: number) {
    stoneShield(x, y, r);
    c.strokeStyle = '#ff5a4a';
    c.lineWidth = r * 0.28;
    c.beginPath();
    c.moveTo(x - r * 0.2, y - r);
    c.lineTo(x + r * 0.25, y - r * 0.2);
    c.lineTo(x - r * 0.15, y + r * 0.3);
    c.lineTo(x + r * 0.15, y + r);
    c.stroke();
  }

  function drawEnemy(e: Enemy, now: number, battle: Battle) {
    const s = geo.cell * persp(e.y);
    const k = s / geo.cell;
    const spec = ENEMY_SPECS[e.kind];
    const art: EnemyArt = e.kind === 'ancient' && e.phase === 2 ? 'ancient2' : e.kind;
    const sprite = enemySprite(art);
    const w = sprite.width / dpr;
    const h = sprite.height / dpr;
    // Cua Hoàng Đế: còn mai (chưa dính mực) thì rực đỏ cam, dính mực thì sẫm và nứt.
    const shelled = e.kind === 'emperor' && !e.slow;
    const cracked = e.kind === 'emperor' && e.slow > 0;
    const x = sx(e.x, e.y) + (cracked ? Math.sin(now * 46) * s * 0.025 : 0);
    // Boss cao: không cho đầu chui lên thanh máu Boss và HUD.
    const floor = spec.boss ? geo.laneTop + (geo.boardTop - geo.laneTop < 170 ? 36 : 46) + s * bossSize() * 0.98 : -Infinity;
    const y = Math.max(floor, sy(e.y) + s * 0.32);
    const dashing = !!spec.dash && !spec.boss && !e.slow && e.age > 2.2;
    const lunge = Math.max(0, 1 - (battle.time - e.attackedAt) / 0.2) * s * 0.14;
    const u = spec.boss ? s * (bossSize() / 1.75) : s;
    const floaty = e.kind === 'jelly' || e.kind === 'octoLord';
    const hop = e.freeze > 0 ? 0 : Math.abs(Math.sin(now * (floaty ? 3 : spec.boss ? 4 : 7) + e.id)) * s * (floaty ? 0.14 : 0.05);
    // vùng bóng đổ khi quái bơi vào
    contactShadow(c, x + 4, y, s * spec.size * 1.3, s * spec.size * 0.45, 0.42);
    // quầng sáng nhận diện: Boss biến dị, pha 2, và quái ở vực tối
    const halo = e.mutant ? '120,255,190' : e.phase === 2 ? '255,80,170' : chapterOf(battle.level.id) === 5 ? '130,235,255' : null;
    if (halo) glow(x, y - s * spec.size, s * spec.size * 1.9, halo, spec.boss ? 0.5 + Math.sin(now * 4) * 0.15 : 0.3);
    if (shelled) glow(x, y - u * 0.75, u * 1.6, '255,110,30', 0.75 + Math.sin(now * 5) * 0.15);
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
    if (e.kind === 'octoLord') tentacles(x, y - hop, u, now, e.mutant);
    c.save();
    c.translate(x, y - hop + lunge);
    c.rotate(e.freeze > 0 ? 0 : Math.sin(now * 6 + e.id) * 0.05);
    c.globalAlpha = Math.min(1, e.age / 0.5);
    const sw = w * k;
    const sh = h * k;
    const paint = (image: HTMLCanvasElement, grow = 1) => c.drawImage(image, (-sw * grow) / 2, -sh * grow * 0.853, sw * grow, sh * grow);
    // Lớp mai cứng: bóng đỏ cam phình ra quanh thân.
    if (shelled) paint(enemySprite(art, '#ff7a1e'), 1.09);
    paint(sprite);
    if (cracked) {
      c.globalAlpha = 0.45;
      paint(enemySprite(art, '#2a0a4a'));
      c.globalAlpha = 1;
    }
    if (e.mutant) {
      c.globalAlpha = 0.28;
      paint(enemySprite(art, '#2dffa0'));
      c.globalAlpha = 1;
    }
    if (battle.time - e.hitAt < 0.08) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.55;
      paint(sprite);
    }
    c.restore();
    if (cracked) {
      for (const [i, [dx0, dy0, dx1, dy1]] of [[-0.55, -1.15, -0.1, -0.55], [0.5, -1.1, 0.12, -0.7], [-0.05, -1.3, 0.05, -0.85]].entries())
        zigzag(x + dx0 * s, y + dy0 * s, x + dx1 * s, y + dy1 * s, e.id * 7 + i + Math.floor(now * 8) % 2, 1.6, 'rgba(255,50,60,.85)');
      for (let i = 0; i < 6; i++) {
        const p = (now * 1.8 + i / 6) % 1;
        const a = i * 1.9 + e.id;
        sparkle(c, x + Math.cos(a) * u * (0.5 + p * 0.6), y - u * 0.75 + Math.sin(a) * u * (0.4 + p * 0.5), u * 0.08 * (1 - p), 1 - p);
      }
      inkDrop(x + u * 0.8, y - u * 1.35, u * 0.17);
    }
    if (shelled) {
      c.strokeStyle = `rgba(255,205,120,${0.7 + Math.sin(now * 6) * 0.25})`;
      c.lineWidth = 3.5;
      ellipse(x, y - u * 0.75, u * 1.15, u * 0.95)(c);
      c.stroke();
      stoneShield(x + u * 0.82, y - u * 1.38, u * 0.22);
    }
    if (e.guard > 0) {
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 4;
      ellipse(x, y - u * 0.8, u * (1.1 + e.guard * 0.3), u * (0.95 + e.guard * 0.25))(c);
      c.stroke();
    }
    if (e.freeze > 0 || e.slow > 0) {
      c.fillStyle = e.freeze > 0 ? 'rgba(190,240,255,.5)' : 'rgba(150,90,230,.45)';
      ellipse(x, y - s * 0.04, s * spec.size * 1.1, s * 0.11)(c);
      c.fill();
      if (e.freeze > 0) sparkle(c, x + s * 0.2, y - s * 0.6, s * 0.12, 0.95);
    }
    if (spec.boss) return;
    const top = y - s * (e.kind === 'crablet' || e.kind === 'shard' ? 0.55 : 0.98);
    if (e.hp < e.maxHp) bar(x, top, s * 0.56, 5, e.hp / e.maxHp, '#ffb3a6', '#ea3d55');
    // Vỏ Ốc Mượn Hồn: thanh giáp xám; vỡ rồi thì hiện khiên nứt đỏ.
    if (e.maxShield > 0) {
      if (e.shield > 0) {
        bar(x, top - 7, s * 0.56, 4, e.shield / e.maxShield, '#ffffff', '#8fb0c4');
        stoneShield(x - s * 0.4, top, s * 0.15);
      } else brokenShield(x - s * 0.4, top, s * 0.15);
    } else if (isArmored(e)) stoneShield(x - s * 0.4, top + 3, s * 0.14);
  }

  function glow(x: number, y: number, r: number, rgb: string, alpha: number) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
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
    const skinFx = getSave().equippedMergeFx;
    if (e.type === 'whale') {
      c.globalAlpha = 1;
      drawWhale(p);
    } else if (e.type === 'item') {
      drawItem(e, p);
    } else if (e.type === 'evolve') {
      const at = cellPos(e.cell);
      c.globalCompositeOperation = 'lighter';
      glow(at.x, at.y - s * 0.3, s * (0.5 + p * 0.7), '255,235,130', fade * 0.8);
      for (let i = 0; i < 7; i++) sparkle(c, at.x + Math.sin(i * 2.4) * s * 0.45, at.y - p * s * (0.5 + (i % 3) * 0.3), s * 0.14 * fade + 1, fade);
      paintFx(c, skinFx, at.x, at.y - s * 0.2, s, p, fx.seed);
    } else if (e.type === 'beam') {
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
      c.globalAlpha *= 0.65;
      const x = sx(e.x, e.y), y = sy(e.y);
      const r = e.radius * s * (0.45 + 0.55 * Math.min(1, p * 3));
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(110,40,190,.62)');
      g.addColorStop(0.65, 'rgba(150,70,220,.4)');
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
    } else if (e.type === 'shellBreak') {
      const x = sx(e.x, e.y), y = sy(e.y) - s * 0.2;
      const rand = rng(fx.seed);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + rand();
        const d = s * (0.2 + p * (0.5 + rand() * 0.5));
        const r = s * (0.05 + rand() * 0.07) * (1 - p * 0.5);
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7 + p * p * s * 0.6;
        solid(c, ellipse(px, py, r, r * 0.75, a), ['#e8dccd', '#9c8f86', '#4a3f52'], [px - r, py - r, r * 2, r * 2], 1);
      }
      brokenShield(x, y - s * 0.55 - p * s * 0.3, s * 0.2);
    } else if (e.type === 'inkSpray') {
      const x0 = sx(e.x, e.y), y0 = sy(e.y) - s * 0.5;
      for (const cell of e.cells) {
        const to = cellPos(cell);
        const x = x0 + (to.x - x0) * p, y = y0 + (to.y - y0) * p - Math.sin(p * Math.PI) * s;
        solid(c, ellipse(x, y, s * 0.16, s * 0.16), ['#5a3a86', '#24103c', '#0c0518'], [x - s * 0.16, y - s * 0.16, s * 0.32, s * 0.32], 2);
      }
    } else if (e.type === 'wipe') {
      const at = cellPos(e.cell);
      burst(at.x, at.y, p, at.size * 0.8, fx.seed, 16);
      sparkle(c, at.x, at.y - p * s * 0.3, s * 0.3, fade);
    } else if (e.type === 'phase' || e.type === 'stunWave' || e.type === 'pulse') {
      c.globalCompositeOperation = 'lighter';
      const whole = e.type === 'pulse';
      const x = whole ? geo.cx : sx(e.x, e.y);
      const y = whole ? sy(ROWS) : sy(e.y);
      const color = e.type === 'phase' ? '255,70,160' : e.type === 'stunWave' ? '255,235,90' : '255,150,190';
      for (let i = 0; i < 3; i++) {
        const q = Math.max(0, p - i * 0.14);
        c.strokeStyle = `rgba(${color},${fade})`;
        c.lineWidth = 10 - i * 3;
        ellipse(x, y, s * (0.4 + q * (whole ? 6 : 3.4)), s * (0.25 + q * (whole ? 4.5 : 2.2)))(c);
        c.stroke();
      }
      if (e.type === 'phase') {
        c.globalAlpha = Math.max(0, 0.55 - p);
        c.fillStyle = '#ff5ab0';
        c.fillRect(0, 0, W, H);
      }
    } else if (e.type === 'gateHit') {
      c.fillStyle = 'rgba(255,80,90,.45)';
      ellipse(sx(e.x, ROWS), sy(ROWS) + s * 0.6, s * (0.3 + p), s * 0.2)(c);
      c.fill();
    }
    // Skin hiệu ứng: nở thêm khi ghép và khi hạ quái.
    if (skinFx !== 'bubble') {
      c.globalAlpha = 1;
      if (e.type === 'merge') {
        const at = cellPos(e.cell);
        paintFx(c, skinFx, at.x, at.y - s * 0.25, s * (1 + e.tier * 0.06), p, fx.seed);
      } else if (e.type === 'death') paintFx(c, skinFx, sx(e.x, e.y), sy(e.y) - s * 0.2, s * 0.6, p, fx.seed);
    }
    c.restore();
  }

  /** Đạo cụ: vòng sáng tại điểm dùng; Búa nện xuống, Khiên bừng trước Cổng. */
  function drawItem(e: Extract<BattleEvent, { type: 'item' }>, p: number) {
    const s = geo.cell;
    const x = sx(e.x, e.y);
    const y = sy(e.y);
    const fade = 1 - p;
    const rgb = { hammer: '255,190,120', star: '255,235,130', charge: '200,150,255', shield: '120,255,230' }[e.item];
    c.globalAlpha = 1;
    glow(x, y, s * (0.8 + p * 1.2), rgb, fade * 0.7);
    c.strokeStyle = `rgba(${rgb},${fade})`;
    c.lineWidth = 6 * fade + 1;
    const r = e.item === 'hammer' ? 1.6 : e.item === 'shield' ? 2.6 : 0.8;
    ellipse(x, y, s * r * (0.3 + 0.7 * Math.min(1, p * 2.4)), s * r * 0.6 * (0.3 + 0.7 * Math.min(1, p * 2.4)))(c);
    c.stroke();
    if (e.item !== 'hammer') return;
    const swing = Math.min(1, p * 4);
    c.save();
    c.globalAlpha = Math.min(1, fade * 2.5);
    c.translate(x + s * 0.5, y - s * 0.2);
    c.rotate(0.9 - swing * 1.7);
    solid(c, (k) => { k.beginPath(); k.roundRect(-s * 0.08, -s * 1.1, s * 0.16, s * 1.05, s * 0.08); }, ['#fff3da', '#d79a58', '#7c4a20'], [-s * 0.08, -s * 1.1, s * 0.16, s * 1.05], 2);
    solid(c, (k) => { k.beginPath(); k.roundRect(-s * 0.48, -s * 1.38, s * 0.96, s * 0.5, s * 0.16); }, ['#ffd2b0', '#ff6a86', '#8d2250'], [-s * 0.48, -s * 1.38, s * 0.96, s * 0.5], 3);
    for (const dx of [-0.3, 0, 0.3]) pearl(c, dx * s, -s * 1.13, s * 0.085);
    c.restore();
    if (p > 0.22)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const d = s * (0.4 + (p - 0.22) * 2.4);
        solid(c, ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, s * 0.09 * fade + 1, s * 0.07 * fade + 1), ['#fff', '#b8e3df', '#27506e'], [x + Math.cos(a) * d - 6, y + Math.sin(a) * d * 0.6 - 5, 12, 10], 0);
      }
  }

  /** Cá Voi Xanh bơi ngang màn hình, kéo theo sóng và bọt. */
  function drawWhale(p: number) {
    const L = Math.min(W * 0.92, 420);
    const x = -L * 0.65 + (W + L * 1.3) * p;
    const y = geo.laneTop + (geo.boardTop - geo.laneTop) * 0.72 + Math.sin(p * 9) * 12;
    const wave = Math.sin(p * 26);
    c.fillStyle = `rgba(40,150,230,${0.3 * Math.sin(Math.PI * p)})`;
    c.fillRect(0, 0, W, H);
    // sóng quét phía trước đầu
    c.strokeStyle = `rgba(220,255,255,${0.75 * (1 - p * 0.6)})`;
    for (let i = 0; i < 3; i++) {
      c.lineWidth = 8 - i * 2;
      c.beginPath();
      c.arc(x + L * (0.3 + i * 0.09), y, L * (0.2 + i * 0.09), -1.1, 1.1);
      c.stroke();
    }
    c.save();
    c.translate(x, y);
    c.scale(L / 300, L / 300);
    contactShadow(c, 0, 92, 130, 26, 0.3);
    const skin = ['#bfe9ff', '#2f86d6', '#123a7c'] as const;
    // đuôi
    for (const side of [-1, 1])
      solid(c, ellipse(-150, side * 22 + wave * 14 - 6, 36, 15, side * 0.7 + wave * 0.12), skin, [-186, -44 + wave * 14, 72, 76], 3);
    solid(c, (k) => {
      k.beginPath();
      k.moveTo(-145, wave * 14 - 14);
      k.bezierCurveTo(-90, -28, -40, -76, 50, -68);
      k.bezierCurveTo(125, -60, 156, -26, 150, 6);
      k.bezierCurveTo(146, 46, 90, 66, 20, 62);
      k.bezierCurveTo(-55, 58, -100, 22, -145, wave * 14 + 6);
      k.closePath();
    }, skin, [-145, -76, 300, 142], 8);
    // bụng sáng
    solid(c, (k) => {
      k.beginPath();
      k.moveTo(147, 14);
      k.bezierCurveTo(128, 56, 60, 64, -10, 58);
      k.bezierCurveTo(-50, 52, -76, 34, -98, 18);
      k.bezierCurveTo(-20, 34, 80, 34, 147, 14);
    }, ['#ffffff', '#d9f4ff', '#7fb8dc'], [-98, 14, 245, 50], 0);
    c.strokeStyle = 'rgba(30,90,150,.35)';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(130 - i * 8, 26 + i * 8);
      c.quadraticCurveTo(70, 34 + i * 9, 0, 30 + i * 8);
      c.stroke();
    }
    solid(c, ellipse(20, 58, 44, 17, 0.55 + wave * 0.15), skin, [-24, 41, 88, 34], 3);
    gloss(c, 40, -46, 58, 13, -0.05);
    // mắt và má
    solid(c, ellipse(105, -8, 11, 12), ['#fff', '#eaf6ff', '#a9cbe0'], [94, -20, 22, 24], 0);
    solid(c, ellipse(107, -6, 7, 8), ['#41608c', '#132a4c', '#07162c'], [100, -14, 14, 16], 0);
    pearl(c, 104, -10, 2.6);
    c.fillStyle = 'rgba(255,120,170,.45)';
    ellipse(100, 14, 12, 7)(c);
    c.fill();
    // cột nước
    for (let i = 0; i < 9; i++) pearl(c, 70 + Math.sin(i * 2) * (6 + i * 3), -74 - i * 8 - wave * 4, 6 - i * 0.5);
    c.restore();
    for (let i = 0; i < 26; i++) {
      const bx = x - L * 0.45 - ((i * 47) % 260);
      const by = y + Math.sin(i * 1.7 + p * 14) * 60;
      pearl(c, bx, by, 2 + (i % 4) * 1.4);
    }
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

  /** Tảo bẹ đung đưa (Ch.2), dòng nước đôi (Ch.4), phù du phát quang (Ch.5). */
  function ambience(chapter: number, now: number) {
    const { laneTop, boardTop, cell } = geo;
    c.save();
    if (chapter === 2) {
      c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        const x = (side < 0 ? 0 : W) - side * (6 + (i >> 1) * cell * 0.17);
        const base = boardTop + cell * (0.4 + (i >> 1) * 0.55);
        const height = cell * (3.6 - (i >> 1) * 0.45);
        const sway = Math.sin(now * 0.9 + i) * cell * 0.22;
        c.strokeStyle = i < 4 ? 'rgba(20,120,80,.8)' : 'rgba(64,170,100,.75)';
        c.lineWidth = cell * 0.09;
        c.beginPath();
        c.moveTo(x, base);
        c.bezierCurveTo(x + sway, base - height * 0.35, x - sway, base - height * 0.65, x + sway * 1.3, base - height);
        c.stroke();
        c.fillStyle = 'rgba(110,205,120,.7)';
        for (let j = 1; j < 6; j++) {
          const t = j / 6;
          ellipse(x + Math.sin(t * 5 + i) * sway * 0.7 - side * cell * 0.08, base - height * t, cell * 0.14, cell * 0.05, side * (0.6 + Math.sin(now + j) * 0.2))(c);
          c.fill();
        }
      }
    } else if (chapter === 4) {
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(215,245,255,.45)';
      for (const column of [0.5, COLS - 0.5])
        for (let i = 0; i < 6; i++) {
          const t = (now * 0.35 + i / 6 + column) % 1;
          const y = SPAWN_Y * (1 - t);
          c.lineWidth = 2.5 * Math.sin(t * Math.PI);
          c.beginPath();
          c.moveTo(sx(column - 0.28, y), sy(y));
          c.quadraticCurveTo(sx(column + Math.sin(now * 2 + i) * 0.35, y + 0.3), sy(y + 0.3), sx(column + 0.28, y + 0.55), sy(y + 0.55));
          c.stroke();
        }
    } else if (chapter === 5) {
      c.globalCompositeOperation = 'lighter';
      const rand = rng(61);
      for (let i = 0; i < 46; i++) {
        const x = (rand() * W + Math.sin(now * 0.5 + i) * 14 + W) % W;
        const y = ((rand() * H - now * (5 + (i % 5) * 3)) % H + H) % H;
        const rgb = ['200,120,255', '90,255,215', '255,130,170'][i % 3];
        const pulse = 0.45 + Math.sin(now * 2 + i * 1.7) * 0.35;
        const r = 1 + rand() * 2.4;
        c.fillStyle = `rgba(${rgb},${pulse * 0.22})`;
        ellipse(x, y, r * 3.2, r * 3.2)(c);
        c.fill();
        c.fillStyle = `rgba(${rgb},${pulse})`;
        ellipse(x, y, r, r)(c);
        c.fill();
      }
      // dải phát quang dọc mép thềm
      for (const x of [sx(0, 0) - cell * 0.3, sx(COLS, 0) + cell * 0.3])
        for (let i = 0; i < 4; i++) glow(x, laneTop + ((boardTop - laneTop) * (i + 0.5)) / 4, cell * 0.45, i % 2 ? '255,110,190' : '80,255,220', 0.22 + Math.sin(now * 1.6 + i) * 0.1);
    }
    c.restore();
  }

  /** Mũi tên dòng xoáy ở đầu hai luồng sườn, hiện trước và lúc mới vào đợt. */
  function flankMarks(battle: Battle, now: number) {
    if (!flanking(battle) || !(battle.phase === 'prep' || (battle.phase === 'battle' && battle.waveTime < 3.5))) return;
    const s = geo.cell;
    for (const column of [0.9, COLS - 0.9]) {
      const y = SPAWN_Y * 0.62;
      const x = sx(column, y);
      c.save();
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = 'rgba(160,250,255,.9)';
      c.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.ellipse(x, sy(y), s * (0.34 - i * 0.13), s * (0.17 - i * 0.06), 0, now * 4 + i * 3, now * 4 + i * 3 + 4.4);
        c.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const t = (now * 1.2 + i / 3) % 1;
        const cy = sy(y) + s * (0.28 + t * 0.8);
        c.globalAlpha = Math.sin(t * Math.PI);
        for (const [width, color] of [[7, 'rgba(4,60,90,.6)'], [3.5, '#fff27a']] as const) {
          c.strokeStyle = color;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(x - s * 0.19, cy);
          c.lineTo(x, cy + s * 0.14);
          c.lineTo(x + s * 0.19, cy);
          c.stroke();
        }
      }
      c.restore();
    }
  }

  /** Vết mực đen che ô: quân vẫn đánh, chạm/vuốt để lau. */
  function inkStains(battle: Battle, now: number) {
    battle.cells.forEach((cell, i) => {
      if (cell.ink <= 0) return;
      const p = cellPos(i);
      const rand = rng(i * 13 + 5);
      c.save();
      c.globalAlpha = Math.min(0.93, cell.ink / 1.5);
      c.fillStyle = '#1c0a33';
      ellipse(p.x, p.y - p.size * 0.08, p.size * 0.42, p.size * 0.34)(c);
      c.fill();
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU + rand();
        const d = p.size * (0.34 + rand() * 0.18);
        ellipse(p.x + Math.cos(a) * d, p.y - p.size * 0.08 + Math.sin(a) * d * 0.8, p.size * (0.08 + rand() * 0.09), p.size * (0.07 + rand() * 0.07))(c);
        c.fill();
      }
      gloss(c, p.x - p.size * 0.16, p.y - p.size * 0.24, p.size * 0.16, p.size * 0.08, -0.5, 0.5);
      // bong bóng nhấp nháy mời chạm vào lau
      sparkle(c, p.x + p.size * 0.18, p.y - p.size * 0.16, p.size * (0.09 + Math.sin(now * 6 + i) * 0.04), 0.95);
      c.restore();
    });
  }

  function water(battle: Battle, now: number) {
    const low = battle.tide === 'low';
    const chapter = chapterOf(battle.level.id);
    const theme = THEMES[chapter];
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(W * (0.08 + i * 0.28), -30);
      c.rotate(-0.3 + Math.sin(now * 0.35 + i * 2) * 0.06);
      const g = c.createLinearGradient(0, 0, 0, H * 0.7);
      g.addColorStop(0, low ? 'rgba(255,214,130,.3)' : `rgba(${theme.rays},${battle.tide === 'high' ? 0.36 : 0.24})`);
      g.addColorStop(1, `rgba(${theme.rays},0)`);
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
    c.strokeStyle = low ? 'rgba(255,205,110,.3)' : `rgba(${theme.caustic},${battle.tide === 'high' ? 0.34 : 0.16})`;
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
    const key = `${W}x${H}:${getSave().equippedBoardSkin}:${battle.level.id}:${battle.cells.map((cell) => cell.type[0]).join('')}`;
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
    ambience(chapterOf(battle.level.id), now);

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

    inkStains(battle, now);
    flankMarks(battle, now);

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
    /** Toạ độ thế giới → điểm trên canvas. */
    project: (x: number, y: number) => ({ x: sx(x, y), y: sy(y) }),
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
