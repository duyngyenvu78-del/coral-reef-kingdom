/** Thế Giới Phục Hồi: mỗi chương thắng thắp sáng một công trình quanh Cổng Ngọc Trai. Toạ độ theo chân cổng.
 *  Chương 1–5 đứng quanh và sau cổng; chương 6–10 là hàng đài nhỏ ở tiền cảnh. */
import { anemone, contactShadow, CORAL, ellipse, gloss, pearl, solid, sparkle, type Ctx, type Tone } from './reefArt.ts';
import { getSprite } from './spriteLoader.ts';
import { BUILDINGS, type BuildingId } from '../game/landmarks.ts';

export { BUILDINGS, restoredOf, type BuildingId } from '../game/landmarks.ts';

const TAU = Math.PI * 2;
const STONE: Tone = ['#f4fffc', '#a9dcd6', '#3f7f96'];
const GOLD: Tone = ['#fff6c4', '#ffc247', '#a85f14'];
const AMBER: Tone = ['#ffe9b0', '#f7a02c', '#94450e'];
const ROSE: Tone = ['#ffe4ee', '#f59ab8', '#8d3f7e'];

/** Công trình từ chỉ số này trở đi đứng ở tiền cảnh. */
export const FRONT_FROM = 5;
export const FRONT_SCALE = 0.75;

/** Khung bao (rộng, cao) và chân đặt của từng công trình, dùng cho cảnh và ảnh thu nhỏ. */
export const BUILDING_BOX: Record<BuildingId, { x: number; y: number; w: number; h: number }> = {
  lighthouse: { x: -150, y: -58, w: 72, h: 188 },
  anemoneGarden: { x: 0, y: 16, w: 100, h: 56 },
  conchMonument: { x: 152, y: -58, w: 80, h: 168 },
  triumphArch: { x: 0, y: -40, w: 250, h: 196 },
  palace: { x: 0, y: -110, w: 220, h: 162 },
  ventForge: { x: -148, y: 126, w: 66, h: 84 },
  iceSpire: { x: -74, y: 134, w: 66, h: 84 },
  wreckMemorial: { x: 0, y: 138, w: 66, h: 84 },
  stormBeacon: { x: 74, y: 134, w: 66, h: 84 },
  jadeShrine: { x: 148, y: 126, w: 66, h: 84 },
};

type Restored = boolean[];

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** Khối trụ thuôn, sáng từ trên-trái. */
function column(c: Ctx, x: number, y: number, bottom: number, top: number, h: number, tone: Tone) {
  const g = c.createLinearGradient(x - bottom / 2, 0, x + bottom / 2, 0);
  g.addColorStop(0, tone[1]);
  g.addColorStop(0.28, tone[0]);
  g.addColorStop(1, tone[2]);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - bottom / 2, y);
  c.lineTo(x - top / 2, y - h);
  c.lineTo(x + top / 2, y - h);
  c.lineTo(x + bottom / 2, y);
  c.ellipse(x, y, bottom / 2, bottom * 0.14, 0, 0, Math.PI);
  c.fill();
}

function dome(c: Ctx, x: number, y: number, r: number, tone: Tone) {
  solid(c, (k) => {
    k.beginPath();
    k.moveTo(x - r, y);
    k.bezierCurveTo(x - r * 1.15, y - r * 0.9, x - r * 0.25, y - r * 1.05, x, y - r * 1.55);
    k.bezierCurveTo(x + r * 0.25, y - r * 1.05, x + r * 1.15, y - r * 0.9, x + r, y);
    k.quadraticCurveTo(x, y + r * 0.3, x - r, y);
  }, tone, [x - r, y - r * 1.5, r * 2, r * 1.6], 2.5);
  gloss(c, x - r * 0.4, y - r * 0.7, r * 0.22, r * 0.32, 0.5);
}

function window_(c: Ctx, x: number, y: number, w: number) {
  glow(c, x, y - w, w * 2.6, '255,225,130', 0.55);
  c.fillStyle = '#fff1a8';
  c.beginPath();
  c.roundRect(x - w / 2, y - w * 2, w, w * 2, [w / 2, w / 2, 1, 1]);
  c.fill();
}

function lighthouse(c: Ctx) {
  contactShadow(c, 8, 4, 40, 11, 0.45);
  column(c, 0, 0, 52, 46, 14, STONE);
  column(c, 0, -14, 40, 24, 112, ['#ffffff', '#d6f3f6', '#5c97b8']);
  for (const [y, w] of [[-44, 36], [-80, 31]]) column(c, 0, y, w, w - 3, 13, ROSE);
  window_(c, 0, -56, 9);
  column(c, 0, -126, 38, 38, 8, GOLD);
  // lồng đèn pha lê
  glow(c, 0, -150, 58, '170,255,250', 0.75);
  solid(c, ellipse(0, -148, 13, 16), ['#ffffff', '#9ffbf0', '#1ba6b8'], [-13, -164, 26, 32], 2);
  gloss(c, -5, -155, 4, 6, 0.3);
  dome(c, 0, -164, 17, AMBER);
  pearl(c, 0, -192, 5);
}

/** Một khóm hải quỳ phát quang, đung đưa theo `sway`. */
function glowAnemone(c: Ctx, x: number, y: number, r: number, tone: Tone, rgb: string, sway: number) {
  glow(c, x, y - r * 0.6, r * 2.2, rgb, 0.5);
  c.save();
  c.translate(x, y);
  c.transform(1, 0, sway, 1, 0, 0);
  anemone(c, 0, 0, r, tone);
  for (let i = 0; i < 9; i += 2) {
    const a = -Math.PI * (0.08 + (i / 8) * 0.84);
    sparkle(c, Math.cos(a) * r, -r * 0.25 + Math.sin(a) * r * 0.95, 4, 0.95);
  }
  c.restore();
}

export function anemoneGarden(c: Ctx, t: number, spread = 1) {
  const clumps: [number, number, number, Tone, string][] = [
    [-168, -2, 24, CORAL.pink, '255,120,190'],
    [170, 4, 27, CORAL.teal, '90,255,225'],
    [-138, 16, 16, CORAL.violet, '190,140,255'],
    [134, 20, 17, CORAL.gold, '255,210,90'],
  ];
  clumps.forEach(([x, y, r, tone, rgb], i) => glowAnemone(c, x * spread, y, r, tone, rgb, Math.sin(t * 1.4 + i * 1.7) * 0.12));
}

function conch(c: Ctx) {
  contactShadow(c, 8, 4, 40, 11, 0.45);
  column(c, 0, 0, 56, 48, 16, STONE);
  column(c, 0, -16, 28, 20, 62, ['#fff6ea', '#f3cfae', '#96633f']);
  column(c, 0, -78, 36, 36, 8, GOLD);
  glow(c, 0, -118, 62, '255,190,80', 0.55);
  // vỏ ốc xoắn: các vòng nhỏ dần lên đỉnh
  for (let i = 0; i < 6; i++) {
    const r = 30 - i * 4.4;
    const y = -102 - i * 12;
    const x = Math.sin(i * 0.9) * 5;
    solid(c, ellipse(x, y, r, r * 0.6, -0.25), AMBER, [x - r, y - r * 0.6, r * 2, r * 1.2], 2.5);
    gloss(c, x - r * 0.35, y - r * 0.25, r * 0.3, r * 0.14);
  }
  solid(c, ellipse(-13, -96, 12, 8, -0.5), ['#fff4e8', '#ffb0a0', '#a84a58'], [-25, -104, 24, 16], 1.5);
  pearl(c, 3, -174, 6);
}

/** Đèn lồng san hô treo trên hai trụ cổng. */
export function lanterns(c: Ctx, t: number) {
  for (const [x, y, p] of [[-128, -104, 0], [128, -104, 2], [-100, -138, 4], [100, -138, 1]] as const) {
    const sway = Math.sin(t * 1.5 + p) * 3;
    c.strokeStyle = 'rgba(255,236,190,.8)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, y - 16);
    c.lineTo(x + sway, y);
    c.stroke();
    glow(c, x + sway, y + 8, 26, '255,190,80', 0.6 + Math.sin(t * 3 + p) * 0.12);
    solid(c, ellipse(x + sway, y + 8, 8, 10), ['#fff6c9', '#ff9d4c', '#b33d2a'], [x + sway - 8, y - 2, 16, 20], 2);
    solid(c, ellipse(x + sway, y - 1, 5, 3), GOLD, [x + sway - 5, y - 4, 10, 6], 0);
  }
}

function arch(c: Ctx) {
  contactShadow(c, 10, 4, 140, 18, 0.35);
  for (const side of [-1, 1]) {
    column(c, side * 104, 0, 34, 26, 128, ['#eafff4', '#8fc7bd', '#356d80']);
    column(c, side * 104, -128, 40, 40, 10, GOLD);
    dome(c, side * 104, -140, 15, ['#d9fff4', '#3fcab4', '#11666f']);
  }
  const vault = (w: number, tone: Tone, r: number) => {
    const g = c.createLinearGradient(-r, -r - 130, r, -100);
    g.addColorStop(0, tone[0]);
    g.addColorStop(0.5, tone[1]);
    g.addColorStop(1, tone[2]);
    c.strokeStyle = g;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(0, -132, r, r * 0.62, 0, Math.PI, TAU);
    c.stroke();
  };
  vault(22, ['#eafff4', '#8fc7bd', '#356d80'], 104);
  vault(5, GOLD, 118);
  for (let i = 1; i < 6; i++) {
    const a = Math.PI * (1 + i / 6);
    const x = Math.cos(a) * 104;
    const y = -132 + Math.sin(a) * 64.5;
    glow(c, x, y, 14, '140,255,240', 0.7);
    solid(c, ellipse(x, y, 6, 7), ['#ffffff', '#6af0e0', '#0d7f8c'], [x - 6, y - 7, 12, 14], 1.5);
  }
}

function palace(c: Ctx) {
  const wall: Tone = ['#ffffff', '#f3d9f2', '#8a67b8'];
  glow(c, 0, -90, 150, '190,240,255', 0.3);
  for (const [x, w, h, r] of [[-86, 28, 74, 18], [86, 28, 74, 18], [-52, 34, 100, 23], [52, 34, 100, 23], [0, 52, 118, 34]] as const) {
    column(c, x, 0, w * 1.08, w, h, wall);
    column(c, x, -h, w + 8, w + 8, 7, GOLD);
    dome(c, x, -h - 7, r, x ? (Math.abs(x) > 60 ? ROSE : ['#d9fff4', '#3fcab4', '#11666f']) : ['#fff0c8', '#ff9fc0', '#8d3f9e']);
    window_(c, x, -h * 0.55, w * 0.2);
  }
  // vương miện trên đỉnh cung điện
  glow(c, 0, -190, 44, '255,230,140', 0.8);
  const crown = (k: Ctx) => {
    k.beginPath();
    k.moveTo(-17, -178);
    k.lineTo(-20, -202);
    k.lineTo(-9, -191);
    k.lineTo(0, -210);
    k.lineTo(9, -191);
    k.lineTo(20, -202);
    k.lineTo(17, -178);
    k.quadraticCurveTo(0, -172, -17, -178);
  };
  solid(c, crown, GOLD, [-20, -210, 40, 38], 2.5);
  for (const [x, y] of [[-20, -203], [0, -211], [20, -203]]) pearl(c, x, y, 3.6);
}

const BASALT: Tone = ['#d9b49a', '#8a5f58', '#3d3550'];
const ICE: Tone = ['#ffffff', '#9eeaf4', '#2f86b0'];
const JADE: Tone = ['#e4ffe9', '#4fcf9a', '#14705f'];
const PLUM: Tone = ['#ffd6fa', '#c163d8', '#522184'];

/** Bệ tròn chung của năm đài Chương 6–10. */
function plinth(c: Ctx, tone: Tone) {
  contactShadow(c, 6, 2, 38, 10, 0.45);
  column(c, 0, -2, 56, 50, 9, tone);
  column(c, 0, -11, 42, 38, 5, GOLD);
}

/** Lò Thủy Nhiệt: ba ống khói bazan phun ánh lửa và bọt. */
function ventForge(c: Ctx) {
  plinth(c, STONE);
  for (const [x, w, h] of [[-15, 17, 32], [15, 19, 40], [0, 24, 54]]) {
    column(c, x, -15, w, w * 0.62, h, BASALT);
    glow(c, x, -15 - h, w, '255,150,50', 0.85);
    solid(c, ellipse(x, -15 - h, w * 0.34, w * 0.14), ['#fff6c0', '#ff9a3c', '#c2401f'], [x - w * 0.34, -15 - h - w * 0.14, w * 0.68, w * 0.28], 0);
  }
  for (const [x, y, r] of [[3, -76, 4], [-4, -82, 2.5], [17, -64, 3], [-14, -56, 2.5]]) pearl(c, x, y, r);
}

function shard(c: Ctx, x: number, y: number, w: number, h: number, lean: number) {
  solid(c, (k) => {
    k.beginPath();
    k.moveTo(x - w / 2, y);
    k.lineTo(x - w * 0.42 + lean * 0.7, y - h * 0.72);
    k.lineTo(x + lean, y - h);
    k.lineTo(x + w * 0.45 + lean * 0.7, y - h * 0.68);
    k.lineTo(x + w / 2, y);
    k.quadraticCurveTo(x, y + w * 0.2, x - w / 2, y);
  }, ICE, [x - w, y - h, w * 2, h], 2);
  gloss(c, x - w * 0.16 + lean * 0.4, y - h * 0.55, w * 0.1, h * 0.22, 0);
}

/** Tháp Băng Pha Lê. */
function iceSpire(c: Ctx) {
  plinth(c, ['#ffffff', '#c4eef2', '#4a8fae']);
  glow(c, 0, -48, 40, '170,245,255', 0.65);
  shard(c, -14, -15, 17, 38, -8);
  shard(c, 14, -15, 16, 44, 8);
  shard(c, 0, -15, 24, 66, 0);
  shard(c, -5, -13, 12, 22, -4);
  sparkle(c, 2, -79, 7, 0.95);
}

/** Đài Tưởng Niệm Tàu Đắm: bánh lái đồng trên mỏ neo. */
function wreckMemorial(c: Ctx) {
  plinth(c, ['#dcebd2', '#7fa993', '#2c4a40']);
  column(c, 0, -15, 14, 10, 24, ['#f0c9a0', '#a9704a', '#54321f']);
  glow(c, 0, -52, 36, '150,255,215', 0.5);
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    c.strokeStyle = Math.sin(a) + Math.cos(a) < 0 ? '#ffe6a0' : '#c98a2c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -52);
    c.lineTo(Math.cos(a) * 26, -52 + Math.sin(a) * 26);
    c.stroke();
    pearl(c, Math.cos(a) * 26, -52 + Math.sin(a) * 26, 2.6);
  }
  const rim = c.createLinearGradient(-20, -72, 20, -32);
  rim.addColorStop(0, GOLD[0]);
  rim.addColorStop(0.5, GOLD[1]);
  rim.addColorStop(1, GOLD[2]);
  c.strokeStyle = rim;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(0, -52, 18, 0, TAU);
  c.stroke();
  solid(c, ellipse(0, -52, 7, 7), JADE, [-7, -59, 14, 14], 1.5);
}

/** Đèn Sứa Bão Từ. */
function stormBeacon(c: Ctx) {
  plinth(c, ['#efe0ff', '#a892d8', '#43307a']);
  column(c, 0, -15, 16, 10, 24, PLUM);
  glow(c, 0, -56, 42, '255,140,250', 0.7);
  c.lineCap = 'round';
  c.strokeStyle = '#ffd0fa';
  c.lineWidth = 3;
  for (const x of [-15, -5, 5, 15]) {
    c.beginPath();
    c.moveTo(x, -50);
    c.quadraticCurveTo(x * 1.5, -40, x * 1.1, -31);
    c.stroke();
  }
  dome(c, 0, -50, 22, PLUM);
  window_(c, 0, -52, 7);
  c.strokeStyle = '#fff6a8';
  c.lineWidth = 2.2;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 24, -76);
    c.lineTo(side * 29, -66);
    c.lineTo(side * 24, -64);
    c.lineTo(side * 30, -52);
    c.stroke();
  }
}

/** Bảo Tháp Điện Ngọc: hai tầng ngọc bích, mái vàng. */
function jadeShrine(c: Ctx) {
  plinth(c, ['#eafff4', '#8fc7bd', '#356d80']);
  glow(c, 0, -46, 42, '150,255,200', 0.45);
  column(c, 0, -15, 32, 28, 20, JADE);
  window_(c, 0, -19, 7);
  column(c, 0, -35, 48, 36, 6, GOLD);
  column(c, 0, -41, 22, 20, 15, JADE);
  window_(c, 0, -43, 5);
  column(c, 0, -56, 36, 24, 5, GOLD);
  dome(c, 0, -61, 12, ['#fff0c8', '#ffc247', '#a85f14']);
  pearl(c, 0, -82, 4.5);
}

const STATIC = { lighthouse, conchMonument: conch, triumphArch: arch, palace, ventForge, iceSpire, wreckMemorial, stormBeacon, jadeShrine };

/** Vẽ một công trình với chân tại (0,0); ưu tiên WebP nếu manifest.json có khai. */
export function paintBuilding(c: Ctx, id: BuildingId, t = 0) {
  const sprite = getSprite('buildings', id);
  const box = BUILDING_BOX[id];
  if (sprite) c.drawImage(sprite, -box.w / 2, -box.h, box.w, box.h);
  else if (id === 'anemoneGarden') {
    for (const [x, r, tone, rgb] of [[-24, 24, CORAL.pink, '255,120,190'], [26, 27, CORAL.teal, '90,255,225'], [2, 18, CORAL.violet, '190,140,255']] as const)
      glowAnemone(c, x, x === 2 ? 4 : -2, r, tone, rgb, Math.sin(t * 1.4 + x) * 0.12);
  } else STATIC[id](c);
}

/** Lớp đứng phía sau cổng (vẽ một lần). Gọi khi gốc toạ độ ở chân cổng. */
export function paintKingdomBack(c: Ctx, on: Restored) {
  for (const i of [4, 3, 0, 2]) {
    if (!on[i]) continue;
    const id = BUILDINGS[i];
    c.save();
    c.translate(BUILDING_BOX[id].x, BUILDING_BOX[id].y);
    paintBuilding(c, id);
    c.restore();
  }
}

/** Vẽ ảnh thu nhỏ (thẻ chương, bảng xem nhanh): bệ cát và bóng tiếp xúc như ở màn chính. */
export function paintBuildingThumb(c: Ctx, id: BuildingId, w: number, h: number) {
  const box = BUILDING_BOX[id];
  const k = Math.min(w / (box.w + 16), h / (box.h + 24));
  c.translate(w / 2, h - 8 * k - 1);
  c.scale(k, k);
  c.fillStyle = '#d8cf9e';
  c.beginPath();
  c.ellipse(0, 1, box.w * 0.6, box.w * 0.13, 0, 0, TAU);
  c.fill();
  contactShadow(c, box.w * 0.08, 0, box.w * 0.52, box.w * 0.11, 0.6);
  paintBuilding(c, id);
}

/** Hàng đài Chương 6–10 ở tiền cảnh. `floor` là mép dưới khung cảnh (đơn vị so với chân cổng): màn thấp thì cả hàng được nâng lên. */
export function paintKingdomFront(c: Ctx, on: Restored, floor: number) {
  const lift = Math.max(0, Math.max(...BUILDINGS.slice(FRONT_FROM).map((id) => BUILDING_BOX[id].y)) - floor);
  BUILDINGS.forEach((id, i) => {
    if (i < FRONT_FROM || !on[i]) return;
    const { x, y } = BUILDING_BOX[id];
    c.save();
    c.translate(x, y - lift);
    c.scale(FRONT_SCALE, FRONT_SCALE);
    paintBuilding(c, id);
    c.restore();
  });
}

/** Phần chuyển động phía trước cổng: chùm đèn, đèn lồng, vườn hải quỳ, đàn cá vàng, cực quang. */
export function animateKingdom(c: Ctx, t: number, on: Restored) {
  if (on[4]) {
    // cực quang dưới biển
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const rgb = ['90,255,210', '190,140,255', '255,170,220'][i];
      c.strokeStyle = `rgba(${rgb},${0.2 + Math.sin(t * 0.9 + i * 2) * 0.07})`;
      c.lineWidth = 16 - i * 3;
      c.lineCap = 'round';
      c.beginPath();
      c.ellipse(0, -150, 150 + i * 14 + Math.sin(t * 0.7 + i) * 5, 110 + i * 12, 0, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
    }
    c.restore();
    sparkle(c, -6, -308, 8 + Math.sin(t * 3) * 3, 0.9);
    sparkle(c, 22, -292, 5 + Math.cos(t * 2.4) * 2, 0.8);
  }
  if (on[0]) {
    const { x, y } = BUILDING_BOX.lighthouse;
    c.save();
    c.globalCompositeOperation = 'screen';
    c.translate(x, y - 148);
    c.rotate(-0.5 + Math.sin(t * 0.55) * 0.55);
    for (const dir of [-1, 1]) {
      const g = c.createLinearGradient(0, 0, dir * 230, 0);
      g.addColorStop(0, 'rgba(210,255,250,.5)');
      g.addColorStop(1, 'rgba(210,255,250,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(dir * 230, -30);
      c.lineTo(dir * 230, 30);
      c.lineTo(0, 4);
      c.fill();
    }
    c.restore();
  }
  if (on[2]) lanterns(c, t);
  if (on[1]) anemoneGarden(c, t);
  if (on[3])
    for (let i = 0; i < 11; i++) {
      const a = t * 0.45 + (i * TAU) / 11;
      const x = Math.cos(a) * (158 + (i % 3) * 12);
      const y = -112 + Math.sin(a) * 46 + Math.sin(t * 3 + i) * 4;
      const dir = Math.sin(a) > 0 ? -1 : 1;
      solid(c, ellipse(x, y, 7, 4), GOLD, [x - 7, y - 4, 14, 8], 1);
      c.fillStyle = '#ffb52e';
      c.beginPath();
      c.moveTo(x - dir * 5, y);
      c.lineTo(x - dir * 12, y - 5 + Math.sin(t * 9 + i) * 1.5);
      c.lineTo(x - dir * 12, y + 5 + Math.sin(t * 9 + i) * 1.5);
      c.fill();
      if (i % 3 === 0) sparkle(c, x + 2, y - 3, 4, 0.9);
    }
}
