import type { UnitKind } from '../game/reefTypes.ts';
import { getSprite } from './spriteLoader.ts';

/**
 * Nghệ thuật 2.5D vẽ hoàn toàn bằng Canvas 2D: không viền mực, khối được tạo bằng
 * gradient nguồn sáng trên-trái (~40°), viền phản quang xanh ngọc và bóng tiếp xúc mềm.
 */
export type Ctx = CanvasRenderingContext2D;
type Path = (c: Ctx) => void;
type Pt = [number, number];
/** [vùng sáng, màu gốc, vùng tối] */
export type Tone = readonly [string, string, string];

/** Bốn thủ lĩnh gốc: đứng ở màn chính và làm mẫu xem trước skin trong Shop. */
export const UNIT_IDS = ['turtle', 'lobster', 'octopus', 'seahorse'] as const;
export type UnitId = UnitKind;

const TAU = Math.PI * 2;
export const RIM = 'rgba(140,255,240,.55)';

export const ellipse = (x: number, y: number, rx: number, ry: number, rot = 0): Path => (c) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
};

/** Tô một khối: gradient cầu lệch trên-trái + rim light nước ở mép dưới-phải. */
export function solid(c: Ctx, path: Path, tone: Tone, box: [number, number, number, number], rim = 3) {
  const [x, y, w, h] = box;
  const r = Math.max(w, h);
  const g = c.createRadialGradient(x + w * 0.3, y + h * 0.22, r * 0.02, x + w * 0.42, y + h * 0.4, r * 0.82);
  g.addColorStop(0, tone[0]);
  g.addColorStop(0.45, tone[1]);
  g.addColorStop(1, tone[2]);
  path(c);
  c.fillStyle = g;
  c.fill();
  if (rim > 0) {
    c.save();
    path(c);
    c.clip();
    // Nét vẽ lệch lên trái: chỉ mép dưới-phải còn lại bên trong khối.
    c.translate(-rim * 0.7, -rim * 0.8);
    path(c);
    c.strokeStyle = RIM;
    c.lineWidth = rim;
    c.stroke();
    c.restore();
  }
}

export function gloss(c: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.6, alpha = 0.8) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const g = c.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  ellipse(0, 0, rx, ry)(c);
  c.fill();
  c.restore();
}

export function contactShadow(c: Ctx, x: number, y: number, rx: number, ry: number, alpha = 0.34) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(5,45,70,${alpha})`);
  g.addColorStop(0.6, `rgba(5,45,70,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(5,45,70,0)');
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

/** Đa giác bo mượt thuôn dần dọc theo đường cong (xúc tu, đuôi, thân). */
function taper(points: Pt[], w0: number, w1: number): Path {
  const bez = (t: number): Pt => {
    let p = points;
    while (p.length > 1) p = p.slice(1).map((q, i) => [p[i][0] + (q[0] - p[i][0]) * t, p[i][1] + (q[1] - p[i][1]) * t]);
    return p[0];
  };
  return (c) => {
    const N = 22;
    const left: Pt[] = [];
    const right: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = bez(Math.max(0, t - 0.02));
      const b = bez(Math.min(1, t + 0.02));
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / len;
      const ny = (b[0] - a[0]) / len;
      const [x, y] = bez(t);
      const w = (w0 + (w1 - w0) * t) / 2;
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
    }
    c.beginPath();
    c.moveTo(...left[0]);
    left.forEach((p) => c.lineTo(...p));
    const end = bez(1);
    const last = left[N];
    const a0 = Math.atan2(last[1] - end[1], last[0] - end[0]);
    c.arc(end[0], end[1], w1 / 2, a0, a0 - Math.PI, true);
    right.reverse().forEach((p) => c.lineTo(...p));
    const start = bez(0);
    const first = right[right.length - 1];
    const a1 = Math.atan2(first[1] - start[1], first[0] - start[0]);
    c.arc(start[0], start[1], w0 / 2, a1, a1 - Math.PI, true);
    c.closePath();
  };
}

function eye(c: Ctx, x: number, y: number, r: number, blink: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, blink);
  solid(c, ellipse(0, 0, r, r * 1.12), ['#ffffff', '#f4fbff', '#b9d8e8'], [-r, -r, r * 2, r * 2], 0);
  solid(c, ellipse(r * 0.08, r * 0.12, r * 0.74, r * 0.86), ['#41608c', '#132a4c', '#07162c'], [-r, -r, r * 2, r * 2], 0);
  c.fillStyle = '#fff';
  ellipse(-r * 0.2, -r * 0.3, r * 0.3, r * 0.3)(c);
  c.fill();
  ellipse(r * 0.34, r * 0.42, r * 0.14, r * 0.14)(c);
  c.fill();
  c.restore();
}

function face(c: Ctx, x: number, y: number, gap: number, r: number, t: number) {
  const blink = t % 3.7 > 3.55 ? 0.15 : 1;
  eye(c, x - gap, y, r, blink);
  eye(c, x + gap, y, r, blink);
  c.fillStyle = 'rgba(255,90,130,.38)';
  for (const side of [-1, 1]) {
    ellipse(x + side * (gap + r * 1.05), y + r * 1.2, r * 0.6, r * 0.34)(c);
    c.fill();
  }
  c.beginPath();
  c.moveTo(x - r * 0.55, y + r * 1.25);
  c.quadraticCurveTo(x, y + r * 2.25, x + r * 0.55, y + r * 1.25);
  c.quadraticCurveTo(x, y + r * 1.6, x - r * 0.55, y + r * 1.25);
  c.fillStyle = '#7d2440';
  c.fill();
}

// ───────────────────────── Bốn thủ lĩnh (hộp 100×100, đáy tại y=0) ─────────────────────────

/** Rùa Khiên Hổ Phách */
function turtle(c: Ctx, t: number) {
  const skin: Tone = ['#d6ffb0', '#63cf77', '#17775f'];
  const paddle = Math.sin(t * 2.2) * 0.12;
  // chân chèo sau + trước
  solid(c, ellipse(-28, -12, 14, 9, -0.5 + paddle), skin, [-42, -21, 28, 18]);
  solid(c, ellipse(30, -12, 14, 9, 0.5 - paddle), skin, [16, -21, 28, 18]);
  // mai hổ phách
  const shell: Path = (k) => {
    k.beginPath();
    k.moveTo(-42, -30);
    k.bezierCurveTo(-44, -86, 44, -86, 42, -30);
    k.bezierCurveTo(30, -10, -30, -10, -42, -30);
  };
  solid(c, shell, ['#ffe9a3', '#f4a62a', '#9a4a12'], [-42, -76, 84, 62], 5);
  c.save();
  shell(c);
  c.clip();
  for (const [x, y, r] of [[-2, -62, 14], [-27, -50, 11], [24, -51, 11], [-35, -31, 9], [34, -32, 9]] as const) {
    const hex: Path = (k) => {
      k.beginPath();
      for (let i = 0; i < 6; i++) k.lineTo(x + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r * 0.82);
      k.closePath();
    };
    c.save();
    c.translate(1.4, 1.8);
    hex(c);
    c.fillStyle = 'rgba(120,50,0,.35)';
    c.fill();
    c.restore();
    solid(c, hex, ['#fff0b8', '#ffbc3d', '#c56a16'], [x - r, y - r, r * 2, r * 2], 0);
  }
  c.restore();
  gloss(c, -20, -63, 15, 7);
  // đầu
  solid(c, ellipse(0, -28, 25, 22), skin, [-25, -50, 50, 44]);
  gloss(c, -10, -43, 9, 4);
  face(c, 0, -32, 10, 6.2, t);
  // khiên ngọc trước ngực
  const shield: Path = (k) => {
    k.beginPath();
    k.moveTo(14, -24);
    k.quadraticCurveTo(28, -18, 42, -24);
    k.quadraticCurveTo(43, -2, 28, 5);
    k.quadraticCurveTo(13, -2, 14, -24);
  };
  solid(c, shield, ['#fff6c9', '#ffc94d', '#b5661a'], [14, -24, 29, 29], 3.5);
  solid(c, ellipse(28, -11, 6, 7), ['#e9fffb', '#4ee0d0', '#0d7f8c'], [22, -18, 12, 14], 0);
  gloss(c, 25.5, -14, 2.6, 1.6);
}

/** Tôm Hùm Càng Búa */
function lobster(c: Ctx, t: number) {
  const body: Tone = ['#ffc0a0', '#f4563f', '#99192f'];
  const swing = Math.sin(t * 2.6) * 0.09;
  // râu
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 8, -56);
    c.quadraticCurveTo(side * 14, -92 + Math.sin(t * 2 + side) * 3, side * 36, -84);
    c.strokeStyle = '#ff8a6b';
    c.lineWidth = 2.6;
    c.stroke();
  }
  // chân nhỏ
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++)
      solid(c, taper([[side * 10, -18], [side * (24 + i * 4), -16 + i * 3], [side * (22 + i * 5), -2 + i]], 7, 3), body, [side * 10 - 14, -22, 32, 22], 0);
  // đuôi + đốt thân
  for (const side of [-1, 0, 1]) solid(c, ellipse(side * 11, -5, 8, 11, side * -0.7), body, [side * 11 - 9, -16, 18, 22]);
  solid(c, ellipse(0, -15, 17, 12), body, [-17, -27, 34, 24]);
  solid(c, ellipse(0, -25, 20, 13), body, [-20, -38, 40, 26]);
  // đầu ngực
  solid(c, ellipse(0, -44, 25, 22), body, [-25, -66, 50, 44], 4);
  gloss(c, -11, -58, 10, 4.5);
  face(c, 0, -46, 10, 6.3, t);
  // càng búa
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 21, -30);
    c.scale(side, 1);
    c.rotate(swing * side - 0.12);
    solid(c, taper([[0, 0], [10, 6], [15, -9]], 10, 9), body, [-4, -14, 24, 22], 0);
    const head: Path = (k) => {
      k.beginPath();
      k.roundRect(4, -37, 33, 29, [12, 14, 9, 9]);
    };
    solid(c, head, ['#ffd2b0', '#ff6a47', '#a81d35'], [4, -37, 33, 29], 4.5);
    solid(c, (k) => { k.beginPath(); k.roundRect(8, -41, 25, 8, 4); }, ['#fff3d0', '#ffcf7a', '#c07a2e'], [8, -41, 25, 8], 0);
    c.beginPath();
    c.moveTo(20, -30);
    c.quadraticCurveTo(24, -22, 36, -22);
    c.strokeStyle = 'rgba(120,10,35,.45)';
    c.lineWidth = 2.4;
    c.stroke();
    gloss(c, 14, -29, 7, 3.6);
    c.restore();
  }
}

/** Bạch Tuộc Mực Tím */
function octopus(c: Ctx, t: number) {
  const skin: Tone = ['#f0cdff', '#a765ee', '#4a2394'];
  const arms: [number, number, number, number][] = [[-14, -40, -2, 0], [14, 40, -2, 1.4], [-11, -30, 4, 2.2], [11, 30, 4, 3.1], [-4, -13, 6, 4], [4, 13, 6, 5]];
  for (const [sx, ex, ey, phase] of arms) {
    const wave = Math.sin(t * 2.4 + phase) * 5;
    const dir = Math.sign(ex);
    solid(
      c,
      taper([[sx, -28], [ex * 0.7, -10 + wave], [ex, ey + 2], [ex + dir * 11, ey - 9 + wave]], 15, 5),
      skin,
      [Math.min(sx, ex) - 12, -34, Math.abs(ex - sx) + 26, 42],
      2.5,
    );
  }
  for (const [x, y] of [[-27, -4], [27, -4], [-18, 2], [18, 2], [-35, -8], [35, -8]]) {
    c.fillStyle = 'rgba(255,190,235,.8)';
    ellipse(x, y, 2.6, 2)(c);
    c.fill();
  }
  const head: Path = (k) => {
    k.beginPath();
    k.moveTo(-31, -38);
    k.bezierCurveTo(-38, -94, 38, -94, 31, -38);
    k.bezierCurveTo(26, -18, -26, -18, -31, -38);
  };
  solid(c, head, skin, [-33, -82, 66, 62], 5);
  gloss(c, -15, -68, 12, 7);
  for (const [x, y, r] of [[12, -70, 4], [20, -62, 2.6], [5, -76, 2.2]]) {
    c.fillStyle = 'rgba(255,215,255,.55)';
    ellipse(x, y, r, r)(c);
    c.fill();
  }
  face(c, 0, -45, 12, 7, t);
  // giọt mực tím phát sáng
  const bob = Math.sin(t * 3) * 3;
  const drop: Path = (k) => {
    k.beginPath();
    k.moveTo(36, -78 + bob);
    k.bezierCurveTo(48, -62 + bob, 44, -54 + bob, 36, -54 + bob);
    k.bezierCurveTo(28, -54 + bob, 24, -62 + bob, 36, -78 + bob);
  };
  solid(c, drop, ['#ffd9ff', '#c04cff', '#5a149c'], [26, -78 + bob, 20, 24], 2);
  gloss(c, 32, -63 + bob, 3, 2);
}

/** Cá Ngựa Tia Sáng */
function seahorse(c: Ctx, t: number) {
  const gold: Tone = ['#fffac0', '#ffc22e', '#c2620f'];
  const sway = Math.sin(t * 2) * 2.5;
  // vây lưng trong suốt
  const fin: Path = (k) => {
    k.beginPath();
    k.moveTo(-10, -48);
    k.bezierCurveTo(-42, -58 + sway, -40, -22 - sway, -11, -24);
    k.closePath();
  };
  solid(c, fin, ['rgba(220,255,250,.95)', 'rgba(70,220,215,.85)', 'rgba(20,130,160,.8)'], [-36, -54, 28, 30], 2);
  c.strokeStyle = 'rgba(255,255,255,.55)';
  c.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(-11, -40 + i * 4);
    c.lineTo(-31, -48 + i * 8);
    c.stroke();
  }
  // đuôi cuộn
  solid(c, taper([[-1, -28], [10, -6], [-6, 8], [-22, -2], [-10, -12], [-3, -6]], 18, 4.5), gold, [-20, -30, 34, 34], 3);
  // thân + cổ
  solid(c, taper([[0, -62], [-12, -44], [16, -38], [-1, -22]], 24, 17), gold, [-16, -66, 34, 48], 3.5);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.ellipse(5, -43 + i * 6.5, 8 - i, 3, 0.15, 0.1, Math.PI - 0.1);
    c.strokeStyle = 'rgba(255,248,200,.85)';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.stroke();
  }
  // mào tia sáng
  for (const [x, y, rot, len] of [[-15, -86, -0.85, 15], [-3, -93, -0.15, 17], [10, -90, 0.45, 13]] as const)
    solid(c, ellipse(x, y, 4.5, len / 2 + 2, rot), ['#fffef0', '#ffe066', '#ee8c14'], [x - 8, y - 10, 16, 20], 0);
  // mõm + đầu
  solid(c, taper([[8, -64], [24, -60], [36, -56]], 14, 9), gold, [6, -71, 34, 22], 2.5);
  solid(c, ellipse(0, -68, 23, 21), gold, [-23, -89, 46, 42], 4);
  gloss(c, -10, -80, 9, 4.5);
  const blink = t % 4.3 > 4.15 ? 0.15 : 1;
  eye(c, -5, -69, 7, blink);
  eye(c, 11, -69, 6, blink);
  c.fillStyle = 'rgba(255,90,110,.4)';
  ellipse(-12, -59, 4.5, 2.6)(c);
  c.fill();
}

// ───────────────────────── Sáu quân mở theo chương ─────────────────────────

/** Hải Quỳ Ngọc Hồng: thân cốc, chùm xúc tu đầu ngọc, búp ngọc trai. */
function anemoneUnit(c: Ctx, t: number) {
  const skin: Tone = ['#ffe6f2', '#ff9cc8', '#b0427f'];
  const tip: Tone = ['#ffffff', '#ffd0e8', '#e0679f'];
  const arms = [[-38, -52], [-30, -70], [-16, -79], [0, -83], [16, -79], [30, -70], [38, -52]];
  arms.forEach(([x, y], i) => {
    const sway = Math.sin(t * 2.2 + i * 0.9) * 3;
    solid(c, taper([[x * 0.35, -34], [x * 0.8, (y - 34) / 2], [x + sway, y]], 13, 8), skin, [x - 10, y - 4, 20, -y - 26], 2);
    solid(c, ellipse(x + sway, y, 5.5, 5.5), tip, [x + sway - 6, y - 6, 12, 12], 1);
  });
  // đế bám
  solid(c, ellipse(0, -5, 31, 8), ['#ffd9ea', '#e47fae', '#7d2f63'], [-31, -13, 62, 16]);
  const body: Path = (k) => {
    k.beginPath();
    k.moveTo(-27, -48);
    k.bezierCurveTo(-30, -20, -22, -4, 0, -4);
    k.bezierCurveTo(22, -4, 30, -20, 27, -48);
    k.quadraticCurveTo(0, -36, -27, -48);
  };
  solid(c, body, skin, [-29, -50, 58, 46], 4);
  gloss(c, -14, -32, 6, 9);
  face(c, 0, -27, 10, 6, t);
  pearl(c, 0, -49, 7);
  sparkle(c, 31, -76 + Math.sin(t * 3) * 2, 6, 0.95);
}

/** Cá Nóc Băng Gai: cầu băng tuyết, gai pha lê toả quanh. */
function puffer(c: Ctx, t: number) {
  const ice: Tone = ['#ffffff', '#9fdcf4', '#2f6f9e'];
  const puff = 1 + Math.sin(t * 2.4) * 0.025;
  c.save();
  c.translate(0, -38);
  c.scale(puff, puff);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    const at = (d: number, off: number): Pt => [Math.cos(a + off) * d, Math.sin(a + off) * d * 0.95];
    solid(c, (k) => { k.beginPath(); k.moveTo(...at(28, -0.2)); k.lineTo(...at(47, 0)); k.lineTo(...at(28, 0.2)); k.closePath(); }, ['#ffffff', '#cdf3ff', '#4a93c4'], [Math.cos(a) * 36 - 11, Math.sin(a) * 34 - 11, 22, 22], 1);
  }
  for (const s of [-1, 1]) solid(c, ellipse(s * 34, 8, 11, 7, s * 0.5 + Math.sin(t * 6) * 0.2 * s), ice, [s * 34 - 11, 1, 22, 14], 1.5);
  solid(c, ellipse(0, 0, 34, 32), ice, [-34, -32, 68, 64], 5);
  solid(c, ellipse(0, 14, 23, 15), ['#ffffff', '#f2fbff', '#a8cfe4'], [-23, -1, 46, 30], 0);
  gloss(c, -15, -19, 11, 6);
  face(c, 0, -6, 12, 7, t);
  c.restore();
  sparkle(c, -30, -74, 5, 0.9);
}

/** Sao Biển Tinh Hỏa: sao năm cánh bo tròn màu san hô, đốm lửa. */
function starfish(c: Ctx, t: number) {
  const coral: Tone = ['#ffe0b8', '#ff8a4c', '#b33a2a'];
  const spin = Math.sin(t * 1.8) * 0.07;
  const star: Path = (k) => {
    const at = (i: number): Pt => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + spin;
      const d = i % 2 ? 23 : 47;
      return [Math.cos(a) * d, -42 + Math.sin(a) * d * 0.94];
    };
    k.beginPath();
    k.moveTo(...at(1));
    for (let i = 2; i <= 10; i += 2) k.bezierCurveTo(...at(i), ...at(i), ...at(i + 1));
    k.closePath();
  };
  solid(c, star, coral, [-46, -88, 92, 90], 5);
  gloss(c, -12, -60, 8, 5);
  for (const [x, y] of [[0, -74], [0, -66], [-33, -52], [33, -52], [-22, -16], [22, -16]]) pearl(c, x, y, 2.8);
  face(c, 0, -46, 10, 6.4, t);
  for (const [x, y, s] of [[34, -76, 9], [-37, -74, 6]]) {
    const flick = Math.sin(t * 5 + x) * 2;
    solid(c, (k) => { k.beginPath(); k.moveTo(x, y - s * 1.6 - flick); k.bezierCurveTo(x + s * 1.3, y - s * 0.2, x + s * 0.7, y + s * 0.7, x, y + s * 0.7); k.bezierCurveTo(x - s * 0.7, y + s * 0.7, x - s * 1.3, y - s * 0.2, x, y - s * 1.6 - flick); }, ['#fffbe0', '#ffc22e', '#e0561a'], [x - s, y - s * 1.6, s * 2, s * 2.3], 0);
  }
}

/** Tôm Tít Tia Chớp: đốt giáp xanh điện ánh bạc, mắt cuống, hai càng chuỳ. */
function mantisShrimp(c: Ctx, t: number) {
  const blue: Tone = ['#d8f4ff', '#2f9be8', '#14417f'];
  const silver: Tone = ['#ffffff', '#c4d8ea', '#56708f'];
  const jab = Math.max(0, Math.sin(t * 5)) * 3;
  for (const side of [-1, 0, 1]) solid(c, ellipse(side * 13, -6, 8, 11, side * -0.7), side ? silver : blue, [side * 13 - 9, -17, 18, 22], 2);
  solid(c, ellipse(0, -16, 18, 11), blue, [-18, -27, 36, 22]);
  solid(c, ellipse(0, -27, 21, 12), silver, [-21, -39, 42, 24]);
  solid(c, ellipse(0, -43, 24, 20), blue, [-24, -63, 48, 40], 4);
  gloss(c, -10, -55, 9, 4);
  c.lineCap = 'round';
  c.strokeStyle = '#9fe6ff';
  for (const side of [-1, 1]) {
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(side * 6, -60);
    c.quadraticCurveTo(side * 26, -92, side * 44, -74 + Math.sin(t * 3 + side) * 3);
    c.stroke();
    solid(c, taper([[side * 9, -56], [side * 13, -68]], 7, 6), silver, [side * 11 - 6, -72, 12, 18], 1);
    eye(c, side * 14, -70, 8, t % 3.9 > 3.75 ? 0.15 : 1);
    // càng chuỳ
    solid(c, taper([[side * 18, -34], [side * 40, -28], [side * 34, -16 - jab]], 10, 8), silver, [side * 30 - 16, -38, 32, 26], 1.5);
    solid(c, ellipse(side * 32, -13 - jab, 11, 10), ['#ffffff', '#57d6ff', '#1b5fb0'], [side * 32 - 11, -23 - jab, 22, 20], 3);
  }
  c.fillStyle = '#10335f';
  c.beginPath();
  c.moveTo(-6, -40);
  c.quadraticCurveTo(0, -31, 6, -40);
  c.quadraticCurveTo(0, -37, -6, -40);
  c.fill();
  solid(c, (k) => { k.beginPath(); k.moveTo(3, -31); k.lineTo(-7, -17); k.lineTo(-1, -17); k.lineTo(-4, -6); k.lineTo(8, -21); k.lineTo(2, -21); k.closePath(); }, ['#fffde0', '#ffe04a', '#e08a0c'], [-7, -31, 15, 25], 0);
}

/** Cá Mao Tiên Từ Trường: vây tia xoè phát sáng màu chàm, thân sọc. */
function lionfish(c: Ctx, t: number) {
  const indigo: Tone = ['#d8d4ff', '#6258d8', '#241c6e'];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.86 + (i / 8) * 1.28);
    const sway = Math.sin(t * 2.4 + i) * 0.04;
    const x = Math.cos(a + sway) * 47;
    const y = -40 + Math.sin(a + sway) * 47;
    solid(c, taper([[x * 0.3, -40 + (y + 40) * 0.3], [x, y]], 12, 3), ['#e6fdff', '#7a8cff', '#33248c'], [Math.min(0, x) - 4, Math.min(-40, y) - 4, Math.abs(x) + 8, Math.abs(y + 40) + 8], 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgba(110,255,240,.8)';
    ellipse(x, y, 3, 3)(c);
    c.fill();
    c.restore();
  }
  for (const s of [-1, 1]) solid(c, ellipse(s * 29, -17, 13, 8, s * 0.6 + Math.sin(t * 5) * 0.15 * s), ['#e6fdff', '#57c8e8', '#1f4f9a'], [s * 29 - 13, -25, 26, 16], 1.5);
  solid(c, ellipse(0, -6, 12, 7), indigo, [-12, -13, 24, 14], 1.5);
  const body = ellipse(0, -37, 29, 28);
  solid(c, body, indigo, [-29, -65, 58, 56], 4.5);
  c.save();
  body(c);
  c.clip();
  c.strokeStyle = 'rgba(160,255,245,.6)';
  c.lineWidth = 3.5;
  for (const x of [-22, 22]) {
    c.beginPath();
    c.ellipse(x * 1.5, -37, 17, 34, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
  gloss(c, -12, -54, 9, 5);
  face(c, 0, -40, 11, 6.6, t);
  pearl(c, 0, -60, 4);
}

/** Ốc Anh Vũ Pháo Ngọc: vỏ xoắn trắng kem viền vàng, nòng pháo ngọc. */
function nautilus(c: Ctx, t: number) {
  const cream: Tone = ['#fffef4', '#f6e3c0', '#a98a5c'];
  const gold: Tone = ['#fff6c4', '#ffc247', '#a85f14'];
  const shell = ellipse(-6, -46, 36, 34);
  solid(c, shell, cream, [-42, -80, 72, 68], 5);
  c.save();
  shell(c);
  c.clip();
  c.strokeStyle = '#d98b45';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = -2.9 + i * 0.55;
    c.beginPath();
    c.moveTo(-6, -46);
    c.quadraticCurveTo(-6 + Math.cos(a - 0.35) * 24, -46 + Math.sin(a - 0.35) * 24, -6 + Math.cos(a) * 42, -46 + Math.sin(a) * 40);
    c.stroke();
  }
  c.restore();
  solid(c, ellipse(-8, -47, 9, 9), gold, [-17, -56, 18, 18], 2);
  // nòng pháo chếch lên phải
  const kick = Math.max(0, Math.sin(t * 2.2)) * 2;
  c.save();
  c.translate(17 - kick, -52 + kick);
  c.rotate(-0.55);
  solid(c, (k) => { k.beginPath(); k.roundRect(0, -10, 28, 20, 6); }, cream, [0, -10, 28, 20], 2);
  solid(c, (k) => { k.beginPath(); k.roundRect(24, -13, 9, 26, 4); }, gold, [24, -13, 9, 26], 1.5);
  pearl(c, 38, 0, 7);
  c.restore();
  // xúc tu + đầu
  for (const x of [-16, -5, 7, 18]) solid(c, taper([[x * 0.6 + 6, -20], [x + 6, -8], [x * 1.3 + 6, -3 + Math.sin(t * 3 + x) * 2]], 9, 4), ['#fff0e0', '#ffb89a', '#b8604a'], [x - 8, -22, 30, 22], 0);
  solid(c, ellipse(7, -27, 23, 18), ['#fff6ec', '#ffcdb0', '#b5705a'], [-16, -45, 46, 36], 3.5);
  face(c, 7, -30, 9, 5.8, t);
}

const PAINTERS: Record<UnitId, (c: Ctx, t: number) => void> = { turtle, lobster, octopus, seahorse, anemone: anemoneUnit, puffer, starfish, mantis: mantisShrimp, lionfish, nautilus };

/** Dáng tĩnh trong hộp 100×100 (đáy tại y=0), dùng để cache sprite trên bàn chiến đấu. */
export const paintUnit = (c: Ctx, id: UnitId, t: number) => PAINTERS[id](c, t);

/** Vẽ một thủ lĩnh, đáy tại (x, y), rộng cỡ `size`; có nhịp thở và bơi nhún. */
export function drawUnit(c: Ctx, id: UnitId, x: number, y: number, size: number, t: number, sprite?: HTMLImageElement, custom?: (c: Ctx, t: number) => void) {
  const phase = Math.max(0, (UNIT_IDS as readonly UnitId[]).indexOf(id)) * 1.7;
  const bob = Math.sin(t * 1.8 + phase);
  const breathe = Math.sin(t * 2.6 + phase) * 0.022;
  const lift = (bob + 1) * size * 0.028;
  contactShadow(c, x + size * 0.05, y + size * 0.03, size * (0.46 - (bob + 1) * 0.02), size * 0.12, 0.42);
  c.save();
  c.translate(x, y - lift);
  c.scale((size / 100) * (1 + breathe), (size / 100) * (1 - breathe));
  if (custom) custom(c, t + phase);
  else if (sprite) c.drawImage(sprite, -50, -100, 100, 100);
  else PAINTERS[id](c, t + phase);
  c.restore();
}

// ───────────────────────── Cảnh vật ─────────────────────────

export function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export const CORAL: Record<'pink' | 'orange' | 'violet' | 'teal' | 'gold', Tone> = {
  pink: ['#ffc4d8', '#ff6a9a', '#a82a63'],
  orange: ['#ffd9a8', '#ff8a4c', '#b33d2a'],
  violet: ['#e3c8ff', '#9d6be8', '#4c2e9a'],
  teal: ['#c5fff0', '#2fc9b4', '#0d6478'],
  gold: ['#fff2b8', '#ffc247', '#b5661a'],
};

/** San hô nhánh: mỗi nhánh vẽ 3 lớp (tối, giữa, gờ sáng) thành ống tròn. */
export function coralBranch(c: Ctx, x: number, y: number, h: number, tone: Tone, seed: number) {
  const rand = rng(seed + 7);
  const segs: [number, number, number, number, number][] = [];
  const grow = (px: number, py: number, angle: number, len: number, w: number, depth: number) => {
    const ex = px + Math.cos(angle) * len;
    const ey = py + Math.sin(angle) * len;
    segs.push([px, py, ex, ey, w]);
    if (depth <= 0) return;
    grow(ex, ey, angle - 0.35 - rand() * 0.35, len * 0.74, w * 0.74, depth - 1);
    grow(ex, ey, angle + 0.3 + rand() * 0.35, len * 0.7, w * 0.72, depth - 1);
  };
  grow(x, y, -Math.PI / 2 + (rand() - 0.5) * 0.3, h * 0.38, h * 0.17, 3);
  c.lineCap = 'round';
  for (const [dx, dy, k, color] of [[h * 0.012, h * 0.012, 1, tone[2]], [0, 0, 0.78, tone[1]], [-h * 0.018, -h * 0.012, 0.3, tone[0]]] as const) {
    c.strokeStyle = color;
    for (const [ax, ay, bx, by, w] of segs) {
      c.lineWidth = w * k;
      c.beginPath();
      c.moveTo(ax + dx, ay + dy);
      c.lineTo(bx + dx, by + dy);
      c.stroke();
    }
  }
}

export function brainCoral(c: Ctx, x: number, y: number, r: number, tone: Tone) {
  contactShadow(c, x + r * 0.2, y, r * 1.3, r * 0.34);
  const dome: Path = (k) => {
    k.beginPath();
    k.ellipse(x, y, r, r * 0.8, 0, Math.PI, TAU);
    k.quadraticCurveTo(x, y + r * 0.3, x - r, y);
  };
  solid(c, dome, tone, [x - r, y - r * 0.8, r * 2, r], r * 0.14);
  c.save();
  dome(c);
  c.clip();
  c.lineWidth = r * 0.07;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(x + i * r * 0.3, y + r * 0.2);
    c.bezierCurveTo(x + i * r * 0.42, y - r * 0.25, x + i * r * 0.08, y - r * 0.45, x + i * r * 0.2, y - r * 0.9);
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.stroke();
  }
  c.restore();
  gloss(c, x - r * 0.38, y - r * 0.5, r * 0.28, r * 0.14);
}

export function anemone(c: Ctx, x: number, y: number, r: number, tone: Tone) {
  contactShadow(c, x + r * 0.15, y, r * 1.2, r * 0.3);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.08 + (i / 8) * 0.84);
    const ex = x + Math.cos(a) * r;
    const ey = y - r * 0.25 + Math.sin(a) * r * 0.95;
    solid(c, taper([[x + Math.cos(a) * r * 0.25, y - r * 0.2], [ex * 0.6 + x * 0.4, ey - r * 0.1], [ex, ey]], r * 0.22, r * 0.17), tone, [ex - r * 0.3, ey - r * 0.3, r * 0.6, r * 0.7], r * 0.04);
  }
  solid(c, ellipse(x, y - r * 0.18, r * 0.5, r * 0.3), tone, [x - r * 0.5, y - r * 0.5, r, r * 0.6], r * 0.07);
}

export function rock(c: Ctx, x: number, y: number, w: number, h: number) {
  contactShadow(c, x + w * 0.1, y + h * 0.05, w * 0.72, h * 0.3);
  const shape: Path = (k) => {
    k.beginPath();
    k.moveTo(x - w / 2, y);
    k.bezierCurveTo(x - w * 0.52, y - h * 0.7, x - w * 0.18, y - h * 1.12, x + w * 0.08, y - h * 0.9);
    k.bezierCurveTo(x + w * 0.42, y - h * 0.95, x + w * 0.55, y - h * 0.35, x + w / 2, y);
    k.quadraticCurveTo(x, y + h * 0.22, x - w / 2, y);
  };
  solid(c, shape, ['#b8e3df', '#5f98a8', '#27506e'], [x - w / 2, y - h, w, h * 1.1], Math.max(1.5, w * 0.04));
}

export function pearl(c: Ctx, x: number, y: number, r: number) {
  solid(c, ellipse(x, y, r, r), ['#ffffff', '#f1ddf5', '#8d83c4'], [x - r, y - r, r * 2, r * 2], r * 0.22);
  gloss(c, x - r * 0.32, y - r * 0.42, r * 0.34, r * 0.22);
}

export function sparkle(c: Ctx, x: number, y: number, r: number, alpha: number) {
  c.fillStyle = `rgba(255,255,255,${alpha})`;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}

/** Trụ san hô vát khối ba mặt, đế tại (x, y). */
function pillar(c: Ctx, x: number, y: number, h: number) {
  const face3 = (pts: Pt[], from: string, to: string) => {
    const g = c.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    c.fillStyle = g;
    c.beginPath();
    pts.forEach((p) => c.lineTo(...p));
    c.closePath();
    c.fill();
  };
  contactShadow(c, x + 16, y + 4, 44, 14, 0.4);
  const top = y - h;
  face3([[x - 20, y - 4], [x - 16, top], [x - 7, top + 4], [x - 9, y + 2]], '#ffd5dd', '#ec7f9e');
  face3([[x - 9, y + 2], [x - 7, top + 4], [x + 9, top + 4], [x + 11, y + 2]], '#ff9db5', '#c94c7c');
  face3([[x + 11, y + 2], [x + 9, top + 4], [x + 16, top], [x + 20, y - 4]], '#c95a86', '#7d2b63');
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.fillRect(x - 9, top + 6, 1.6, h - 8);
  // vòng ngọc và đế
  for (const [dy, w] of [[0, 27], [-h * 0.52, 22], [-h, 25]] as const) {
    const band: Path = (k) => {
      k.beginPath();
      k.roundRect(x - w, y + dy - 6, w * 2, 12, 6);
    };
    solid(c, band, ['#fff6da', '#f5cd86', '#a9713f'], [x - w, y + dy - 6, w * 2, 12], 3);
  }
  solid(c, ellipse(x, top - 10, 19, 8), ['#e5fffa', '#59d8cb', '#13758a'], [x - 19, top - 18, 38, 16]);
  pearl(c, x, top - 23, 13);
}

export const GATE_GEMS: Pt[] = [];
/** Tâm ngọc trai lớn so với chân cổng (dùng cho quầng sáng động). */
export const GATE_PEARL: Pt = [0, -74];

/** Vỏ sò khổng lồ: nan quạt có khối, mép lượn, khảm ngọc. Gốc (0,0) là bản lề. */
function giantShell(c: Ctx, R: number) {
  const N = 11;
  const from = Math.PI * 0.95;
  const to = Math.PI * 2.05;
  const at = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r * 0.98];
  const fan = (r: number, bulge: number): Path => (k) => {
    k.beginPath();
    k.moveTo(-20, 8);
    for (let i = 0; i <= N; i++) {
      const a = from + ((to - from) * i) / N;
      if (i === 0) k.lineTo(...at(a, r));
      else k.quadraticCurveTo(...at(a - (to - from) / N / 2, r + bulge), ...at(a, r));
    }
    k.lineTo(20, 8);
    k.closePath();
  };
  c.save();
  c.translate(7, 6);
  fan(R, 20)(c);
  c.fillStyle = 'rgba(40,20,90,.28)';
  c.fill();
  c.restore();
  solid(c, fan(R, 20), ['#fff0f4', '#ff9fc0', '#9c4a9e'], [-R, -R, R * 2, R + 16], 6);
  for (let i = 0; i < N; i++) {
    const a0 = from + ((to - from) * i) / N;
    const a1 = from + ((to - from) * (i + 1)) / N;
    const mid = (a0 + a1) / 2;
    const rib: Path = (k) => {
      k.beginPath();
      k.moveTo(0, 0);
      k.lineTo(...at(a0 + 0.015, R - 3));
      k.quadraticCurveTo(...at(mid, R + 14), ...at(a1 - 0.015, R - 3));
      k.closePath();
    };
    const l = at(a0, R * 0.7);
    const r = at(a1, R * 0.7);
    const g = c.createLinearGradient(l[0], l[1], r[0], r[1]);
    g.addColorStop(0, 'rgba(255,255,255,.75)');
    g.addColorStop(0.45, 'rgba(255,205,225,.25)');
    g.addColorStop(1, 'rgba(120,40,140,.45)');
    rib(c);
    c.fillStyle = g;
    c.fill();
  }
  // lòng xà cừ
  const inner = c.createLinearGradient(-R * 0.6, -R * 0.7, R * 0.6, 0);
  inner.addColorStop(0, 'rgba(190,255,245,.95)');
  inner.addColorStop(0.5, 'rgba(255,232,245,.95)');
  inner.addColorStop(1, 'rgba(190,170,255,.95)');
  fan(R * 0.64, 9)(c);
  c.fillStyle = inner;
  c.fill();
  // cửa vòm vào vương quốc
  const arch: Path = (k) => {
    k.beginPath();
    k.moveTo(-R * 0.42, 10);
    k.lineTo(-R * 0.42, -R * 0.14);
    k.bezierCurveTo(-R * 0.42, -R * 0.68, R * 0.42, -R * 0.68, R * 0.42, -R * 0.14);
    k.lineTo(R * 0.42, 10);
    k.closePath();
  };
  const sea = c.createRadialGradient(0, -R * 0.2, 4, 0, -R * 0.2, R * 0.55);
  sea.addColorStop(0, '#d9fff8');
  sea.addColorStop(0.35, '#45d8dc');
  sea.addColorStop(1, '#0a4a82');
  arch(c);
  c.fillStyle = sea;
  c.fill();
  arch(c);
  c.strokeStyle = '#ffe6ad';
  c.lineWidth = 9;
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineWidth = 2.5;
  c.save();
  c.translate(-1.5, -2);
  arch(c);
  c.stroke();
  c.restore();
}

/** Cổng Ngọc Trai Vương Quốc 2.5D. (0,0) = tâm thềm trên cát; rộng ~340, cao ~210. */
export function pearlGate(c: Ctx) {
  contactShadow(c, 18, 14, 200, 46, 0.42);
  // ảnh 3D cả cổng (tỷ lệ 2:1, chân cổng ở mép dưới)
  const art = getSprite('props', 'pearlGate');
  if (art) return void c.drawImage(art, -220, -190, 440, 220);
  c.save();
  c.translate(0, -40);
  giantShell(c, 122);
  c.restore();
  GATE_GEMS.length = 0;
  const colors: Tone[] = [CORAL.teal, CORAL.violet, CORAL.gold];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.04 + (i / 8) * 0.92);
    const x = Math.cos(a) * 99;
    const y = -40 + Math.sin(a) * 97;
    solid(c, ellipse(x, y, 7, 8.5, a + Math.PI / 2), colors[i % 3], [x - 8, y - 8, 16, 16], 2);
    gloss(c, x - 2.4, y - 3, 2.6, 1.8);
    GATE_GEMS.push([x, y]);
  }
  // thềm ngọc hai bậc
  const tier = (y: number, rx: number, ry: number, depth: number) => {
    const side = c.createLinearGradient(-rx, 0, rx, 0);
    side.addColorStop(0, '#a8ddd6');
    side.addColorStop(0.35, '#d9f3e6');
    side.addColorStop(1, '#4a8a98');
    c.beginPath();
    c.ellipse(0, y + depth, rx, ry, 0, 0, Math.PI);
    c.ellipse(0, y, rx, ry, 0, Math.PI, 0, true);
    c.closePath();
    c.fillStyle = side;
    c.fill();
    solid(c, ellipse(0, y, rx, ry), ['#ffffff', '#ecf6e4', '#9fcfc4'], [-rx, y - ry, rx * 2, ry * 2], 3);
  };
  tier(-24, 112, 26, 13);
  tier(-28, 82, 17, 6);
  for (const side of [-1, 1]) {
    coralBranch(c, side * 158, -6, 92, side < 0 ? CORAL.orange : CORAL.violet, side < 0 ? 3 : 11);
    pillar(c, side * 128, 0, 132);
    anemone(c, side * 104, 12, 18, side < 0 ? CORAL.teal : CORAL.pink);
  }
  // ngọc trai lớn trên bệ
  solid(c, ellipse(0, -46, 30, 10), ['#fff3cf', '#efc271', '#96602f'], [-30, -56, 60, 20]);
  pearl(c, GATE_PEARL[0], GATE_PEARL[1], 26);
}

// ───────────────────────── Đế huy hiệu và phụ kiện theo cấp ─────────────────────────

/** C1 ngọc nhạt → C2 xanh ngọc → C3 lam → C4 tím thạch anh → C5 vàng hổ phách. */
export const TIER_TONES: Tone[] = [
  ['#ffffff', '#cfeee6', '#7fb3ad'],
  ['#b9fff0', '#22cdb0', '#0c7a72'],
  ['#c4e4ff', '#2f8fe6', '#164a9c'],
  ['#edd2ff', '#9b55e0', '#512390'],
  ['#fff6b0', '#ffb21f', '#b35e08'],
];

export interface UnitBase {
  top: Tone;
  side: Tone;
  ring: string;
  glow?: boolean;
}

export const PEARL_BASE: UnitBase = { top: ['#ffffff', '#e6f0e4', '#92b4aa'], side: ['#a9cdc2', '#e2f2ea', '#46727a'], ring: 'rgba(255,255,255,.9)' };

/** Đỉnh đầu từng quân trong hộp 100×100, để đội vương miện đúng chỗ. */
export const UNIT_TOP: Record<UnitId, number> = { turtle: -74, lobster: -66, octopus: -80, seahorse: -88, anemone: -80, puffer: -76, starfish: -84, mantis: -76, lionfish: -82, nautilus: -80 };

/** Đế quân cờ dày: bóng xiên trên mặt ô, thành vát, mặt trên có gờ và vòng màu cấp. Mặt đế ở y=0. */
export function pedestal(c: Ctx, tier: number, r: number, base: UnitBase = PEARL_BASE) {
  const tone = TIER_TONES[tier - 1];
  const depth = r * 0.34;
  const ry = r * 0.44;
  contactShadow(c, r * 0.34, depth + ry * 0.45, r * 1.3, r * 0.56, 0.68);
  const drum = (top: number, bottom: number, rx: number, fill: CanvasGradient | string) => {
    c.beginPath();
    c.ellipse(0, bottom, rx, rx * 0.44, 0, 0, Math.PI);
    c.ellipse(0, top, rx, rx * 0.44, 0, Math.PI, 0, true);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const side = c.createLinearGradient(-r, 0, r, 0);
  side.addColorStop(0, base.side[0]);
  side.addColorStop(0.28, base.side[1]);
  side.addColorStop(1, base.side[2]);
  drum(0, depth, r, side);
  // chân đế tối (contact AO) và đai màu cấp
  drum(depth * 0.72, depth, r, 'rgba(8,10,35,.34)');
  drum(depth * 0.2, depth * 0.52, r, tone[1]);
  c.fillStyle = 'rgba(255,255,255,.45)';
  c.fillRect(-r * 0.72, depth * 0.2 + ry * 0.62, r * 0.3, depth * 0.3);
  solid(c, ellipse(0, 0, r, ry), base.top, [-r, -ry, r * 2, ry * 2], r * 0.09);
  c.beginPath();
  c.ellipse(0, r * 0.02, r * 0.76, ry * 0.74, 0, 0, TAU);
  c.fillStyle = 'rgba(10,20,45,.16)';
  c.fill();
  c.beginPath();
  c.ellipse(0, -r * 0.01, r * 0.72, ry * 0.68, 0, 0, TAU);
  c.save();
  c.strokeStyle = base.ring;
  c.lineWidth = r * 0.075;
  if (base.glow) {
    // đế tối: viền phát sáng cyan → magenta
    const ring = c.createLinearGradient(-r, 0, r, 0);
    ring.addColorStop(0, '#62f2ff');
    ring.addColorStop(1, '#ff62cc');
    c.strokeStyle = ring;
    c.shadowColor = base.ring;
    c.shadowBlur = r * 0.35;
  }
  c.stroke();
  c.restore();
}

function crystal(c: Ctx, x: number, y: number, h: number, tone: Tone, lean: number) {
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  const w = h * 0.34;
  const shape: Path = (k) => {
    k.beginPath();
    k.moveTo(0, -h);
    k.lineTo(w, -h * 0.62);
    k.lineTo(w * 0.7, 0);
    k.lineTo(-w * 0.7, 0);
    k.lineTo(-w, -h * 0.62);
    k.closePath();
  };
  solid(c, shape, tone, [-w, -h, w * 2, h], 2);
  c.fillStyle = 'rgba(255,255,255,.6)';
  c.beginPath();
  c.moveTo(0, -h);
  c.lineTo(-w, -h * 0.62);
  c.lineTo(-w * 0.2, -h * 0.55);
  c.fill();
  c.restore();
}

/** Cánh san hô của cấp 5. */
function coralWing(c: Ctx, side: number) {
  c.save();
  c.scale(side, 1);
  for (const [len, angle, w] of [[46, -1.05, 11], [50, -0.55, 12], [42, -0.05, 11], [30, 0.42, 9]]) {
    const x = 22 + Math.cos(angle) * len;
    const y = -40 + Math.sin(angle) * len;
    const path: Path = taper([[20, -38], [22 + Math.cos(angle - 0.25) * len * 0.6, -40 + Math.sin(angle - 0.25) * len * 0.6], [x, y]], w, w * 0.5);
    solid(c, path, ['#fff0c0', '#ff9d54', '#c23a62'], [Math.min(20, x) - 6, Math.min(-38, y) - 6, len, len], 2);
    pearl(c, x, y, w * 0.34);
  }
  c.restore();
}

/** Phụ kiện phía sau quân (hộp 100×100): vây C2, pha lê C3–C4, cánh và hào quang C5. */
export function tierBack(c: Ctx, tier: number) {
  if (tier >= 5) {
    const g = c.createRadialGradient(0, -50, 8, 0, -50, 70);
    g.addColorStop(0, 'rgba(255,244,170,.95)');
    g.addColorStop(0.55, 'rgba(255,184,40,.5)');
    g.addColorStop(1, 'rgba(255,170,20,0)');
    c.fillStyle = g;
    c.fillRect(-70, -120, 140, 140);
    for (const side of [-1, 1]) coralWing(c, side);
    return;
  }
  if (tier === 2)
    for (const s of [-1, 1])
      solid(c, (k) => { k.beginPath(); k.moveTo(s * 24, -48); k.quadraticCurveTo(s * 58, -66, s * 55, -34); k.quadraticCurveTo(s * 44, -36, s * 26, -24); k.closePath(); }, ['#e0fff6', '#2fd4b4', '#0c6a72'], [s * 40 - 18, -66, 36, 44], 2);
  if (tier >= 3) {
    const tone = TIER_TONES[tier - 1];
    for (const s of [-1, 1]) {
      crystal(c, s * 37, -14, tier >= 4 ? 62 : 52, tone, s * 0.38);
      crystal(c, s * 46, -6, tier >= 4 ? 44 : 30, tone, s * 0.85);
    }
    if (tier >= 4) crystal(c, 0, -64, 34, tone, 0);
  }
}

/** Giáp vai hai bên; `spike` thêm gai cho cấp 4–5. */
function pauldrons(c: Ctx, tone: Tone, r: number, spike: boolean) {
  for (const s of [-1, 1]) {
    const x = s * 33;
    if (spike)
      solid(c, (k) => { k.beginPath(); k.moveTo(x - s * 3, -32); k.lineTo(x + s * (r + 9), -46); k.lineTo(x + s * r, -24); k.closePath(); }, tone, [x - 18, -46, 36, 24], 1);
    solid(c, (k) => { k.beginPath(); k.ellipse(x, -24, r, r * 0.86, s * 0.45, Math.PI * 0.95, Math.PI * 2.05); k.quadraticCurveTo(x, -20, x - r, -24); }, tone, [x - r, -24 - r, r * 2, r * 1.4], 2.5);
    pearl(c, x + s * 1.5, -28, r * 0.24);
  }
}

/** Phụ kiện phía trước: giáp vai C2, khiên chạm C3, giáp tím và mạch năng lượng C4, vương miện C5. */
export function tierFront(c: Ctx, tier: number, top = -74) {
  if (tier === 1) return;
  const tone = TIER_TONES[tier - 1];
  pauldrons(c, tone, tier === 2 ? 11 : tier === 3 ? 13 : 16, tier >= 4);
  if (tier === 2) {
    solid(c, ellipse(0, -12, 9, 10), tone, [-9, -22, 18, 20], 2);
    gloss(c, -3, -16, 3.5, 2.2);
    return;
  }
  const chest: Path = (k) => {
    k.beginPath();
    k.moveTo(-17, -24);
    k.quadraticCurveTo(0, -18, 17, -24);
    k.quadraticCurveTo(17, -2, 0, 6);
    k.quadraticCurveTo(-17, -2, -17, -24);
  };
  solid(c, chest, tier === 5 ? TIER_TONES[4] : tone, [-17, -24, 34, 30], 3);
  c.save();
  c.translate(0, -11);
  c.scale(0.68, 0.68);
  c.translate(0, 11);
  c.strokeStyle = 'rgba(255,255,255,.8)';
  c.lineWidth = 2.4;
  chest(c);
  c.stroke();
  c.restore();
  pearl(c, 0, -11, 5.5);
  if (tier === 4) {
    // mạch năng lượng tím-hồng hai bên thân
    c.lineCap = 'round';
    for (const s of [-1, 1])
      for (const [w, color] of [[5, 'rgba(190,90,255,.6)'], [2, '#ffe6ff']] as const) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(s * 19, -20);
        c.lineTo(s * 30, -14);
        c.lineTo(s * 25, -8);
        c.lineTo(s * 39, 0);
        c.stroke();
      }
  }
  if (tier === 5) {
    const w = 23;
    const y = top + 9;
    const crown: Path = (k) => {
      k.beginPath();
      k.moveTo(-w, y);
      k.lineTo(-w * 1.15, y - w * 0.85);
      k.lineTo(-w * 0.5, y - w * 0.4);
      k.lineTo(0, y - w * 1.15);
      k.lineTo(w * 0.5, y - w * 0.4);
      k.lineTo(w * 1.15, y - w * 0.85);
      k.lineTo(w, y);
      k.quadraticCurveTo(0, y + w * 0.35, -w, y);
    };
    solid(c, crown, tone, [-w, y - w, w * 2, w], 2.5);
    for (const [x, dy] of [[-w * 1.15, -w * 0.85], [0, -w * 1.15], [w * 1.15, -w * 0.85]]) pearl(c, x, y + dy, w * 0.18);
    solid(c, ellipse(0, y - w * 0.2, w * 0.18, w * 0.22), ['#c4e4ff', '#2f8fe6', '#164a9c'], [-6, y - 12, 12, 12], 0);
  }
}

// ───────────────────────── Quái biển (hộp 100×100, đáy tại y=0) ─────────────────────────

function angryEyes(c: Ctx, x: number, y: number, gap: number, r: number) {
  for (const s of [-1, 1]) {
    eye(c, x + s * gap, y, r, 1);
    c.beginPath();
    c.moveTo(x + s * (gap + r * 1.2), y - r * 1.7);
    c.lineTo(x + s * (gap - r * 0.9), y - r * 0.75);
    c.strokeStyle = 'rgba(70,10,50,.75)';
    c.lineWidth = r * 0.55;
    c.lineCap = 'round';
    c.stroke();
  }
}

function crabBody(c: Ctx, tone: Tone, clawTone: Tone, claw: number) {
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      solid(c, taper([[s * 18, -24 + i * 6], [s * (42 + i * 2), -30 + i * 10], [s * (44 - i * 3), -6 + i * 4]], 10, 3), tone, [s * 30 - 18, -32, 36, 34], 0);
  for (const s of [-1, 1]) {
    solid(c, taper([[s * 24, -36], [s * 40, -40], [s * 38, -56]], 11, 10), clawTone, [s * 34 - 12, -60, 24, 28], 0);
    c.save();
    c.translate(s * 39, -62);
    c.scale(s * claw, claw);
    const pincer: Path = (k) => {
      k.beginPath();
      k.ellipse(3, -4, 15, 17, 0.3, -Math.PI * 0.32, Math.PI * 1.55);
      k.lineTo(3, -5);
      k.closePath();
    };
    solid(c, pincer, clawTone, [-12, -21, 32, 34], 3.5);
    gloss(c, -2, -10, 6, 3);
    c.restore();
  }
  solid(c, ellipse(0, -32, 34, 26), tone, [-34, -58, 68, 52], 5);
  gloss(c, -15, -48, 13, 6);
}

function crab(c: Ctx) {
  const tone: Tone = ['#ffc1dd', '#d8487e', '#701c55'];
  for (const [x, y, rot] of [[-22, -52, -0.55], [0, -58, 0], [22, -52, 0.55]] as const)
    crystal(c, x, y + 4, 20, ['#fff0c8', '#ffb457', '#b05220'], rot);
  crabBody(c, tone, tone, 1);
  angryEyes(c, 0, -34, 12, 6.5);
}

function stoneCrab(c: Ctx) {
  const tone: Tone = ['#e3f4ee', '#7fa3a6', '#32525f'];
  crabBody(c, ['#bfe9e0', '#4f8a90', '#1f4455'], tone, 1.1);
  for (const [x, y, rx, ry] of [[-18, -48, 17, 13], [14, -52, 19, 15], [0, -40, 16, 12]] as const) {
    solid(c, ellipse(x, y, rx, ry, x * 0.02), tone, [x - rx, y - ry, rx * 2, ry * 2], 3);
    gloss(c, x - rx * 0.4, y - ry * 0.45, rx * 0.35, ry * 0.25);
  }
  for (const [x, y] of [[-24, -56], [20, -62], [4, -50]]) solid(c, ellipse(x, y, 6, 4), ['#d9ffb0', '#6fbf5a', '#2b6b3a'], [x - 6, y - 4, 12, 8], 0);
  angryEyes(c, 0, -24, 11, 6);
}

function swordfish(c: Ctx) {
  const tone: Tone = ['#d4f4ff', '#3f9fe0', '#1b4392'];
  // Bơi chúc đầu xuống phía Cổng: đuôi trên, mũi kiếm dưới.
  solid(c, (k) => { k.beginPath(); k.moveTo(0, -76); k.lineTo(-26, -100); k.quadraticCurveTo(0, -88, 26, -100); k.closePath(); }, tone, [-26, -100, 52, 26], 2);
  for (const s of [-1, 1])
    solid(c, (k) => { k.beginPath(); k.moveTo(s * 18, -62); k.quadraticCurveTo(s * 50, -62, s * 40, -34); k.quadraticCurveTo(s * 30, -46, s * 16, -42); k.closePath(); }, ['#c9fff4', '#2bc0c8', '#11638a'], [s * 30 - 22, -64, 44, 32], 2);
  solid(c, (k) => { k.beginPath(); k.moveTo(-7, -24); k.lineTo(0, 6); k.lineTo(7, -24); k.closePath(); }, ['#ffffff', '#b9d3ee', '#55749f'], [-7, -24, 14, 30], 1.5);
  solid(c, ellipse(0, -50, 24, 32), tone, [-24, -82, 48, 64], 5);
  solid(c, ellipse(0, -42, 13, 19), ['#ffffff', '#d5f1ff', '#8fc0e0'], [-13, -61, 26, 38], 0);
  gloss(c, -12, -68, 6, 11, 0.3);
  angryEyes(c, 0, -46, 11, 6);
}

function jelly(c: Ctx) {
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 12;
    const tone: Tone = i % 2 ? ['#fff7b8', '#ffd23c', '#c47a10'] : ['#f3d6ff', '#b56cf2', '#5b2a9c'];
    solid(c, taper([[x, -42], [x + (i % 2 ? 10 : -10), -28], [x - (i % 2 ? 6 : -6), -14], [x + (i % 2 ? 5 : -5), -1]], 8, 3), tone, [x - 10, -44, 20, 44], 0);
  }
  const dome: Path = (k) => {
    k.beginPath();
    k.moveTo(-36, -44);
    k.bezierCurveTo(-40, -104, 40, -104, 36, -44);
    for (let i = 3; i >= -3; i -= 2) k.quadraticCurveTo(i * 12 + 6, -34, i * 12 - 12, -43);
    k.closePath();
  };
  solid(c, dome, ['rgba(255,236,255,.97)', 'rgba(196,132,246,.93)', 'rgba(96,48,168,.93)'], [-36, -90, 72, 52], 5);
  gloss(c, -15, -72, 13, 8);
  for (const [x, y] of [[14, -76], [22, -64], [2, -82]]) pearl(c, x, y, 3.5);
  angryEyes(c, 0, -56, 11, 6);
}

function emperor(c: Ctx) {
  const tone: Tone = ['#ffc49a', '#e8412f', '#7c0f2c'];
  const aura = c.createRadialGradient(0, -44, 20, 0, -44, 66);
  aura.addColorStop(0, 'rgba(255,140,40,.55)');
  aura.addColorStop(1, 'rgba(255,80,20,0)');
  c.fillStyle = aura;
  c.fillRect(-70, -112, 140, 130);
  crabBody(c, tone, ['#ffd7a8', '#ff6a32', '#96162a'], 1.45);
  for (const [x, y, rx] of [[-20, -42, 10], [20, -42, 10], [0, -50, 12]] as const)
    solid(c, ellipse(x, y, rx, rx * 0.7), ['#ffdcae', '#f7803a', '#a62d22'], [x - rx, y - rx, rx * 2, rx * 2], 2);
  angryEyes(c, 0, -27, 12, 6.5);
  c.save();
  c.translate(0, 30);
  tierFront(c, 5);
  c.restore();
}

/** Vỏ xoắn bằng đá: các vòng chồng lệch nhau, nứt nẻ. */
function spiralShell(c: Ctx, tone: Tone, crack: string) {
  for (const [x, y, rx, ry] of [[4, -48, 40, 34], [12, -60, 29, 25], [19, -71, 20, 17], [25, -80, 11, 10]] as const) {
    solid(c, ellipse(x, y, rx, ry, -0.35), tone, [x - rx, y - ry, rx * 2, ry * 2], 4);
    gloss(c, x - rx * 0.4, y - ry * 0.45, rx * 0.3, ry * 0.22);
  }
  c.strokeStyle = crack;
  c.lineWidth = 2.5;
  c.lineCap = c.lineJoin = 'round';
  for (const line of [[[-28, -54], [-16, -46], [-21, -36], [-10, -28]], [[30, -54], [20, -46], [26, -36]], [[-4, -76], [2, -64], [-6, -58]]]) {
    c.beginPath();
    line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
}

function hermit(c: Ctx) {
  spiralShell(c, ['#f0e6d6', '#9c8f86', '#4a3f52'], 'rgba(55,35,60,.75)');
  const flesh: Tone = ['#ffd9a8', '#f08a3c', '#8a3418'];
  for (const s of [-1, 1]) {
    solid(c, taper([[s * 12, -20], [s * 34, -18], [s * 40, -2]], 9, 3), flesh, [s * 26 - 16, -24, 32, 24], 0);
    solid(c, ellipse(s * 30, -18, 13, 11, s * 0.5), flesh, [s * 30 - 13, -29, 26, 22], 3);
  }
  solid(c, ellipse(0, -24, 22, 17), flesh, [-22, -41, 44, 34], 3);
  angryEyes(c, 0, -26, 9, 5.5);
}

function hammerShark(c: Ctx) {
  const tone: Tone = ['#dbe7f5', '#6f8bb5', '#2b3a63'];
  solid(c, (k) => { k.beginPath(); k.moveTo(0, -80); k.lineTo(-24, -102); k.quadraticCurveTo(0, -92, 24, -102); k.closePath(); }, tone, [-24, -102, 48, 24], 2);
  for (const s of [-1, 1])
    solid(c, (k) => { k.beginPath(); k.moveTo(s * 22, -66); k.quadraticCurveTo(s * 58, -58, s * 52, -30); k.quadraticCurveTo(s * 36, -46, s * 16, -38); k.closePath(); }, tone, [s * 36 - 24, -68, 48, 40], 2);
  solid(c, ellipse(0, -54, 27, 34), tone, [-27, -88, 54, 68], 5);
  solid(c, (k) => { k.beginPath(); k.moveTo(-8, -80); k.quadraticCurveTo(6, -106, 14, -74); k.closePath(); }, tone, [-8, -102, 22, 28], 2);
  solid(c, (k) => { k.beginPath(); k.roundRect(-48, -32, 96, 24, 12); }, tone, [-48, -32, 96, 24], 4);
  gloss(c, -14, -68, 7, 13, 0.3);
  for (const s of [-1, 1]) {
    eye(c, s * 39, -20, 6.5, 1);
    c.strokeStyle = 'rgba(70,10,50,.75)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(s * 47, -31);
    c.lineTo(s * 30, -25);
    c.stroke();
  }
  solid(c, (k) => { k.beginPath(); k.moveTo(-14, -12); for (let i = 0; i < 4; i++) { k.lineTo(-10.5 + i * 7, -5); k.lineTo(-7 + i * 7, -12); } k.closePath(); }, ['#ffffff', '#e8f2ff', '#9fb4d4'], [-14, -12, 28, 8], 0);
}

function shard(c: Ctx) {
  const tone: Tone = ['#d9c9bd', '#7d6a70', '#3a2b40'];
  solid(c, (k) => { k.beginPath(); k.moveTo(-36, -18); k.lineTo(-22, -68); k.lineTo(4, -88); k.lineTo(34, -56); k.lineTo(28, -10); k.lineTo(-10, -2); k.closePath(); }, tone, [-36, -88, 70, 86], 5);
  c.strokeStyle = 'rgba(255,150,60,.95)';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-18, -58);
  c.lineTo(0, -44);
  c.lineTo(-6, -24);
  c.lineTo(12, -16);
  c.stroke();
}

function volcano(c: Ctx) {
  spiralShell(c, ['#c9b2a6', '#6e4f5c', '#2c1830'], 'rgba(255,140,50,.95)');
  for (const [x, y] of [[-16, -76], [6, -88], [34, -70]]) crystal(c, x, y + 8, 18, ['#fff0c0', '#ff8a2a', '#a82c10'], x / 90);
  const flesh: Tone = ['#ffc49a', '#d2463a', '#5e0f28'];
  for (const s of [-1, 1]) {
    solid(c, taper([[s * 16, -22], [s * 42, -26], [s * 48, -6]], 13, 6), flesh, [s * 32 - 20, -32, 40, 30], 0);
    solid(c, ellipse(s * 44, -18, 17, 14, s * 0.5), flesh, [s * 44 - 17, -32, 34, 28], 3.5);
  }
  solid(c, ellipse(0, -24, 27, 20), flesh, [-27, -44, 54, 40], 4);
  angryEyes(c, 0, -27, 11, 6.5);
}

/** Chỉ phần đầu; xúc tu uốn lượn được vẽ động trên sân. */
function octoLord(c: Ctx) {
  const tone: Tone = ['#e7c2ff', '#7b35b8', '#2c0e56'];
  solid(c, (k) => { k.beginPath(); k.moveTo(-36, -20); k.bezierCurveTo(-58, -108, 58, -108, 36, -20); k.quadraticCurveTo(0, -2, -36, -20); k.closePath(); }, tone, [-44, -92, 88, 86], 6);
  gloss(c, -18, -70, 14, 9);
  for (const [x, y, r] of [[18, -72, 6], [28, -56, 4], [6, -82, 3.5]]) solid(c, ellipse(x, y, r, r), ['#ffd9f4', '#e36ac0', '#7a1f66'], [x - r, y - r, r * 2, r * 2], 0);
  angryEyes(c, 0, -38, 15, 9);
  for (const [x, y] of [[-20, -80], [0, -88], [20, -80]]) crystal(c, x, y + 8, 16, ['#fff0c8', '#ffb457', '#b05220'], x / 60);
}

function ancientBody(c: Ctx, tone: Tone, plate: Tone | null, glow: string) {
  const aura = c.createRadialGradient(0, -48, 16, 0, -48, 66);
  aura.addColorStop(0, `rgba(${glow},.6)`);
  aura.addColorStop(1, `rgba(${glow},0)`);
  c.fillStyle = aura;
  c.fillRect(-70, -116, 140, 134);
  for (const s of [-1, 1]) {
    solid(c, taper([[s * 20, -46], [s * 58, -52], [s * 52, -14], [s * 62, -4]], 17, 4), tone, [s * 40 - 26, -58, 52, 56], 0);
    solid(c, taper([[s * 20, -70], [s * 36, -92], [s * 50, -98]], 11, 3), ['#fff6d8', '#ffc46b', '#8a4a20'], [s * 36 - 16, -100, 32, 32], 0);
  }
  solid(c, ellipse(0, -46, 36, 40), tone, [-36, -86, 72, 80], 6);
  if (plate)
    for (const [x, y, rx, ry] of [[-20, -66, 16, 13], [20, -66, 16, 13], [0, -78, 17, 13], [-27, -40, 11, 14], [27, -40, 11, 14]] as const) {
      solid(c, ellipse(x, y, rx, ry, x * 0.015), plate, [x - rx, y - ry, rx * 2, ry * 2], 3);
      gloss(c, x - rx * 0.35, y - ry * 0.4, rx * 0.3, ry * 0.22);
    }
  else {
    c.strokeStyle = `rgba(${glow},.95)`;
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[-24, -70, -8, -56], [22, -68, 12, -52], [0, -80, 2, -62], [-28, -34, -14, -22], [28, -36, 16, -20]]) {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
  }
  angryEyes(c, 0, -40, 14, 8.5);
  solid(c, (k) => { k.beginPath(); k.moveTo(-18, -22); for (let i = 0; i < 4; i++) { k.lineTo(-13.5 + i * 9, -12); k.lineTo(-9 + i * 9, -22); } k.closePath(); }, ['#ffffff', '#f4ecff', '#b7a6d8'], [-18, -22, 36, 10], 0);
  for (const [x, y] of [[0, -58], [-12, -96], [12, -96]]) pearl(c, x, y, 5);
}

const ancient = (c: Ctx) => ancientBody(c, ['#a8fff0', '#1f8f9e', '#0b2f5a'], ['#f2fbff', '#86b7d4', '#2d4f7c'], '90,255,230');
const ancient2 = (c: Ctx) => ancientBody(c, ['#ffc0e8', '#c22f9c', '#3a0a5e'], null, '255,90,190');

export type EnemyArt = 'crab' | 'stoneCrab' | 'swordfish' | 'jelly' | 'emperor' | 'crablet' | 'hermit' | 'hammerShark' | 'shard' | 'volcano' | 'octoLord' | 'ancient' | 'ancient2'
  | 'magmaCrab' | 'furnace' | 'iceUrchin' | 'glacier' | 'anchorEel' | 'wreckKing' | 'stormRay' | 'jellyEmperor' | 'abyssGuard' | 'primordial';
// ── Chương 6–10: mượn thân quái sẵn có, đổi màu và đeo phụ kiện riêng cho từng loại ──

/** Phủ màu lên phần đã vẽ của thân gốc (vẽ ở canvas riêng nên không lem ra phụ kiện). */
function tinted(c: Ctx, paint: (k: Ctx) => void, color: string, alpha: number) {
  const el = document.createElement('canvas');
  const { a, d, e, f } = c.getTransform();
  el.width = c.canvas.width;
  el.height = c.canvas.height;
  const k = el.getContext('2d')!;
  k.setTransform(a, 0, 0, d, e, f);
  paint(k);
  k.setTransform(1, 0, 0, 1, 0, 0);
  // đổi sắc độ nhưng giữ sáng tối của thân gốc, rồi cắt lại theo đúng hình gốc
  const flat = document.createElement('canvas');
  flat.width = el.width;
  flat.height = el.height;
  const g = flat.getContext('2d')!;
  g.drawImage(el, 0, 0);
  g.globalCompositeOperation = 'color';
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fillRect(0, 0, el.width, el.height);
  g.globalCompositeOperation = 'destination-in';
  g.globalAlpha = 1;
  g.drawImage(el, 0, 0);
  k.clearRect(0, 0, el.width, el.height);
  k.drawImage(flat, 0, 0);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(el, 0, 0);
  c.restore();
}
const spikes = (c: Ctx, tone: Tone, list: [number, number, number, number][]) => {
  for (const [x, y, h, lean] of list) crystal(c, x, y, h, tone, lean);
};
const halo = (c: Ctx, rgb: string) => {
  const g = c.createRadialGradient(0, -48, 14, 0, -48, 64);
  g.addColorStop(0, `rgba(${rgb},.55)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-68, -114, 136, 132);
};
const stroke = (c: Ctx, color: string, w: number, pts: [number, number][]) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const FIRE: Tone = ['#fff0c0', '#ff8a2a', '#a82c10'];
const FROST: Tone = ['#ffffff', '#8ff0ee', '#2a7ea8'];
const SPARK: Tone = ['#ffffff', '#ffe45c', '#b07a10'];
const ROYAL: Tone = ['#fff6c4', '#ffc247', '#a85f14'];

function anchorShape(c: Ctx, x: number, y: number, s: number) {
  for (const [color, w] of [['#1d4f52', 7], ['#7fc4a6', 3.5]] as const) {
    stroke(c, color, w * s, [[x, y - 22 * s], [x, y + 8 * s]]);
    stroke(c, color, w * s, [[x - 8 * s, y - 14 * s], [x + 8 * s, y - 14 * s]]);
    stroke(c, color, w * s, [[x - 14 * s, y - 2 * s], [x - 8 * s, y + 9 * s], [x, y + 11 * s], [x + 8 * s, y + 9 * s], [x + 14 * s, y - 2 * s]]);
  }
}
function crown(c: Ctx, y: number, w: number) {
  solid(c, (k) => {
    k.beginPath();
    k.moveTo(-w, y);
    for (let i = 0; i <= 4; i++) k.lineTo(-w + (i * w) / 2, y - (i % 2 ? 6 : 20));
    k.lineTo(w, y);
    k.closePath();
  }, ROYAL, [-w, y - 20, w * 2, 20], 2);
  pearl(c, 0, y - 23, 5);
}

function magmaCrab(c: Ctx) {
  halo(c, '255,130,40');
  spikes(c, FIRE, [[-26, -46, 26, -0.6], [0, -54, 32, 0], [26, -46, 26, 0.6]]);
  tinted(c, stoneCrab, '#8a4a3a', 0.45);
  for (const pts of [[[-20, -52], [-8, -42], [-14, -30]], [[18, -56], [10, -44], [20, -34]], [[-2, -40], [4, -30]]] as [number, number][][]) stroke(c, '#ffb03a', 3.5, pts);
  angryEyes(c, 0, -24, 11, 6);
}
function furnace(c: Ctx) {
  halo(c, '255,110,30');
  for (const [x, h] of [[-30, 26], [-6, 34], [24, 30]]) {
    solid(c, (k) => { k.beginPath(); k.roundRect(x - 8, -86 - h / 2, 16, h, 4); }, ['#b4c8c6', '#566c74', '#1d2b3a'], [x - 8, -86 - h / 2, 16, h], 2);
    solid(c, ellipse(x, -86 - h / 2, 8, 4), FIRE, [x - 8, -90 - h / 2, 16, 8], 0);
  }
  tinted(c, volcano, '#3c6478', 0.55);
  solid(c, ellipse(0, -56, 14, 14), FIRE, [-14, -70, 28, 28], 2);
  angryEyes(c, 0, -27, 11, 6.5);
}
function iceUrchin(c: Ctx) {
  halo(c, '150,255,240');
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * (0.9 + (i / 12) * 1.2);
    crystal(c, Math.cos(a) * 24, -38 + Math.sin(a) * 24, 28, FROST, a + Math.PI / 2);
  }
  solid(c, ellipse(0, -36, 28, 26), ['#e8ffff', '#4fc0cc', '#135a80'], [-28, -62, 56, 52], 4);
  angryEyes(c, 0, -36, 10, 6);
}
function glacier(c: Ctx) {
  halo(c, '130,220,255');
  spikes(c, FROST, [[-36, -66, 30, -0.55], [-16, -82, 30, -0.2], [16, -82, 30, 0.2], [36, -66, 30, 0.55]]);
  tinted(c, emperor, '#35c4ee', 0.95);
  spikes(c, FROST, [[0, -66, 34, 0]]);
  angryEyes(c, 0, -27, 12, 6.5);
}
function anchorEel(c: Ctx) {
  const tone: Tone = ['#cfeccb', '#4f9d86', '#173f48'];
  solid(c, taper([[-34, -96], [18, -80], [-20, -52], [2, -28]], 8, 26), tone, [-40, -100, 66, 80], 3);
  solid(c, ellipse(2, -24, 22, 20), tone, [-20, -44, 44, 40], 4);
  for (const [x, y] of [[-12, -72], [-2, -54]]) solid(c, ellipse(x, y, 5, 5), ROYAL, [x - 5, y - 5, 10, 10], 0);
  angryEyes(c, 2, -28, 9, 5.5);
  anchorShape(c, 30, -34, 1.1);
}
function wreckKing(c: Ctx) {
  halo(c, '255,200,100');
  solid(c, (k) => { k.beginPath(); k.moveTo(-34, -56); k.lineTo(-24, -96); k.lineTo(26, -96); k.lineTo(36, -56); k.closePath(); }, ['#c4cfc8', '#6b7f7c', '#2a3c46'], [-34, -96, 70, 40], 3);
  stroke(c, '#2a3c46', 3, [[-30, -70], [32, -70]]);
  stroke(c, '#2a3c46', 3, [[-27, -83], [29, -83]]);
  tinted(c, emperor, '#2f9a80', 0.92);
  for (const x of [-44, 44]) anchorShape(c, x, -74, 0.85);
  solid(c, ellipse(0, -76, 8, 10), ['#fff8d0', '#ffd262', '#b8741a'], [-8, -86, 16, 20], 2);
  angryEyes(c, 0, -27, 12, 6.5);
}
function stormRay(c: Ctx) {
  halo(c, '255,230,90');
  const tone: Tone = ['#f3d6ff', '#8a52e0', '#2a1478'];
  solid(c, taper([[0, -62], [6, -90], [-8, -104]], 9, 2), tone, [-12, -106, 24, 46], 0);
  solid(c, (k) => { k.beginPath(); k.moveTo(0, -8); k.quadraticCurveTo(-18, -28, -54, -58); k.quadraticCurveTo(-24, -72, 0, -70); k.quadraticCurveTo(24, -72, 54, -58); k.quadraticCurveTo(18, -28, 0, -8); k.closePath(); }, tone, [-54, -72, 108, 66], 4);
  for (const s of [-1, 1]) stroke(c, '#ffe45c', 3, [[s * 44, -57], [s * 30, -52], [s * 34, -46], [s * 18, -40]]);
  angryEyes(c, 0, -46, 10, 6);
}
function jellyEmperor(c: Ctx) {
  halo(c, '255,90,210');
  c.save();
  c.scale(1.12, 1.02);
  tinted(c, jelly, '#ff3fb4', 0.6);
  c.restore();
  crown(c, -84, 24);
  for (const s of [-1, 1]) spikes(c, SPARK, [[s * 34, -70, 18, s * 0.7]]);
  angryEyes(c, 0, -57, 12, 6.5);
}
function abyssGuard(c: Ctx) {
  halo(c, '140,130,255');
  tinted(c, hermit, '#4a3ac0', 0.8);
  solid(c, (k) => { k.beginPath(); k.moveTo(-42, -52); k.lineTo(-18, -52); k.lineTo(-20, -24); k.lineTo(-30, -12); k.lineTo(-40, -24); k.closePath(); }, ROYAL, [-42, -52, 24, 40], 2);
  stroke(c, '#7d4f14', 4, [[34, -4], [34, -78]]);
  spikes(c, ['#e8e2ff', '#7f72ea', '#27207a'], [[34, -76, 24, 0]]);
  angryEyes(c, 0, -26, 9, 5.5);
}
function primordial(c: Ctx) {
  halo(c, '255,210,110');
  for (const s of [-1, 1]) spikes(c, ['#e8e2ff', '#7f72ea', '#27207a'], [[s * 40, -74, 34, s * 0.55], [s * 52, -50, 26, s * 0.95]]);
  ancientBody(c, ['#b8b0ff', '#4a3cb0', '#160f52'], ['#fff6c4', '#dca43c', '#6e440f'], '255,215,130');
  crown(c, -86, 26);
}

export const ENEMY_PAINTERS: Record<EnemyArt, (c: Ctx) => void> = {
  magmaCrab, furnace, iceUrchin, glacier, anchorEel, wreckKing, stormRay, jellyEmperor, abyssGuard, primordial,
  crab, stoneCrab, swordfish, jelly, emperor, crablet: crab, hermit, hammerShark, shard, volcano, octoLord, ancient, ancient2,
};

/** Người chơi bật "Giảm chuyển động" trong hệ điều hành. */
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
