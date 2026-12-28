/** Biểu tượng màn chờ: vòng hào quang, bệ ngọc hai tầng, vỏ sò ngọc. Phần tĩnh vẽ một lần, mỗi khung chỉ thêm ánh sáng. */
import { contactShadow, ellipse, gloss, pearl, reducedMotion, RIM, solid, sparkle, type Ctx } from './reefArt.ts';

const TAU = Math.PI * 2;
/** Khung bao theo đơn vị thiết kế, gốc ở tâm biểu tượng. */
const BOX = { x: -150, y: -160, w: 300, h: 300 };
const PEARL = { y: -6, r: 33 };

function ring(k: Ctx) {
  const cy = -30;
  const halo = k.createRadialGradient(0, cy, 20, 0, cy, 130);
  halo.addColorStop(0, 'rgba(255,252,225,.95)');
  halo.addColorStop(0.45, 'rgba(150,255,235,.55)');
  halo.addColorStop(1, 'rgba(90,230,235,0)');
  k.fillStyle = halo;
  k.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
  const band = k.createLinearGradient(-80, cy - 90, 80, cy + 90);
  band.addColorStop(0, '#ffffff');
  band.addColorStop(0.42, '#8ff1e2');
  band.addColorStop(1, '#14788f');
  const circle = (r: number, width: number, style: string | CanvasGradient, from = 0, to = TAU) => {
    k.beginPath();
    k.arc(0, cy, r, from, to);
    k.lineWidth = width;
    k.strokeStyle = style;
    k.stroke();
  };
  circle(112, 2, 'rgba(255,255,255,.55)');
  circle(96, 13, band);
  circle(91, 2.5, RIM, -0.2, Math.PI * 0.7);
  circle(100.5, 2.5, 'rgba(255,255,255,.9)', Math.PI * 1.05, Math.PI * 1.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    pearl(k, Math.cos(a) * 96, cy + Math.sin(a) * 96, i % 3 ? 4 : 6.5);
  }
}

/** Một tầng bệ tròn nhìn chếch: thân trụ sáng bên trái, mặt trên bắt sáng. */
function drum(k: Ctx, y: number, rx: number, ry: number, depth: number) {
  const side = k.createLinearGradient(-rx, 0, rx, 0);
  side.addColorStop(0, '#c9fff2');
  side.addColorStop(0.45, '#43c4bd');
  side.addColorStop(1, '#0e5572');
  k.beginPath();
  k.ellipse(0, y + depth, rx, ry, 0, 0, Math.PI);
  k.ellipse(0, y, rx, ry, 0, Math.PI, 0, true);
  k.closePath();
  k.fillStyle = side;
  k.fill();
  k.beginPath();
  k.ellipse(0, y + depth - 1.5, rx - 2, ry - 1, 0, 0.1, Math.PI * 0.8);
  k.strokeStyle = RIM;
  k.lineWidth = 3;
  k.stroke();
  solid(k, ellipse(0, y, rx, ry), ['#ffffff', '#d5f7ee', '#6fb9bd'], [-rx, y - ry, rx * 2, ry * 2], 3);
}

/** Mảnh vỏ điệp phía sau: quạt mép lượn sóng, có gân nổi toả từ bản lề. */
function scallop(k: Ctx) {
  const hinge = 44;
  const point = (i: number, r: number): [number, number] => {
    const a = Math.PI * (1.01 + (i / 8) * 0.98);
    return [Math.cos(a) * r * 1.06, hinge + Math.sin(a) * r];
  };
  const fan = (r: number) => (c: Ctx) => {
    c.beginPath();
    c.moveTo(0, hinge + 6);
    c.lineTo(...point(0, r));
    for (let i = 0; i < 8; i++) c.quadraticCurveTo(...point(i + 0.5, r * 1.16), ...point(i + 1, r));
    c.closePath();
  };
  // lớp sau thẫm tạo cạnh dày
  k.save();
  k.translate(3, -5);
  solid(k, fan(80), ['#f08ab8', '#b8447f', '#5f2462'], [-92, -50, 184, 100], 0);
  k.restore();
  solid(k, fan(78), ['#fff0f5', '#ff94bb', '#a53f7c'], [-90, -48, 180, 98], 3.5);
  k.lineCap = 'round';
  for (let i = 1; i < 8; i++) {
    const [x, y] = point(i, 74);
    for (const [dx, width, color] of [[2, 3.5, 'rgba(140,40,100,.35)'], [-1.5, 3, 'rgba(255,255,255,.6)']] as const) {
      k.beginPath();
      k.moveTo(dx, hinge - 4);
      k.lineTo(x + dx, y);
      k.lineWidth = width;
      k.strokeStyle = color;
      k.stroke();
    }
  }
}

/** Mảnh vỏ dưới ôm lấy đáy viên ngọc. */
function cup(k: Ctx) {
  const lip = 17;
  const bowl = (c: Ctx) => {
    c.beginPath();
    c.moveTo(-58, lip);
    for (let i = 0; i < 6; i++) c.quadraticCurveTo(-58 + (i + 0.5) * (116 / 6), lip + 17, -58 + (i + 1) * (116 / 6), lip + 5 * Math.sin(((i + 1) / 6) * Math.PI));
    c.bezierCurveTo(52, 46, 30, 62, 0, 62);
    c.bezierCurveTo(-30, 62, -52, 46, -58, lip);
    c.closePath();
  };
  solid(k, bowl, ['#fff8fa', '#ffadc9', '#a8487c'], [-58, lip, 116, 46], 3.5);
  for (const x of [-34, -12, 12, 34]) {
    k.beginPath();
    k.moveTo(x * 0.45, 58);
    k.quadraticCurveTo(x * 0.9, 46, x, lip + 13);
    k.lineWidth = 2.5;
    k.strokeStyle = 'rgba(255,255,255,.65)';
    k.stroke();
  }
  solid(k, ellipse(0, 60, 24, 7), ['#fff3cf', '#efc271', '#96602f'], [-24, 53, 48, 14], 2);
}

function paintStatic(k: Ctx) {
  ring(k);
  contactShadow(k, 12, 108, 138, 30, 0.5);
  drum(k, 82, 112, 28, 18);
  for (const x of [-72, -36, 0, 36, 72]) pearl(k, x, 82 + 28 * Math.sqrt(1 - (x / 112) ** 2) + 9, 4.5);
  drum(k, 66, 80, 20, 14);
  contactShadow(k, 6, 62, 68, 15, 0.45);
  scallop(k);
  contactShadow(k, 4, PEARL.y + PEARL.r - 2, 30, 9, 0.4);
  pearl(k, 0, PEARL.y, PEARL.r);
  gloss(k, -11, PEARL.y - 15, 10, 6);
  cup(k);
}

export function createEmblem(area: { x: number; y: number; w: number; h: number }, dpr: number) {
  const s = Math.max(0.3, Math.min(area.w / 280, area.h / 275, 1.6));
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2 + 10 * s;
  const el = document.createElement('canvas');
  el.width = Math.ceil(BOX.w * s * dpr);
  el.height = Math.ceil(BOX.h * s * dpr);
  const k = el.getContext('2d')!;
  k.scale(s * dpr, s * dpr);
  k.translate(-BOX.x, -BOX.y);
  paintStatic(k);
  const calm = reducedMotion();
  let born = -1;

  return (c: Ctx, now: number) => {
    if (born < 0) born = now;
    const t = calm ? 0 : now - born;
    c.drawImage(el, cx + BOX.x * s, cy + BOX.y * s, BOX.w * s, BOX.h * s);
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    // vệt sáng quét chéo qua viên ngọc, lần đầu ngay khi mở
    const sweep = ((t + 2.05) % 2.2) / 0.85;
    if (!calm && sweep < 1) {
      c.save();
      ellipse(0, PEARL.y, PEARL.r, PEARL.r)(c);
      c.clip();
      c.translate(-70 + sweep * 140, PEARL.y);
      c.rotate(0.5);
      for (const [w, alpha] of [[22, 0.35], [9, 0.8]]) {
        c.fillStyle = `rgba(255,255,255,${alpha})`;
        c.fillRect(-w / 2, -50, w, 100);
      }
      c.restore();
    }
    // bọt nổi và hạt sáng
    for (const [x, y, r, phase] of [[-118, 20, 9, 0], [112, -18, 7, 2.1], [86, 46, 5, 4.2]]) {
      const by = y + Math.sin(t * 1.6 + phase) * 7;
      c.fillStyle = 'rgba(200,255,250,.3)';
      ellipse(x, by, r, r)(c);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)';
      c.lineWidth = 1.4;
      c.stroke();
      gloss(c, x - r * 0.3, by - r * 0.35, r * 0.4, r * 0.25);
    }
    for (const [x, y, r, phase] of [[-64, -108, 9, 0.6], [78, -92, 7, 2.6], [-12, PEARL.y - 14, 8, 4]]) {
      const glow = calm ? 0.8 : 0.45 + 0.5 * Math.abs(Math.sin(t * 2.2 + phase));
      sparkle(c, x, y, r * (0.7 + glow * 0.4), glow);
    }
    c.restore();
  };
}
