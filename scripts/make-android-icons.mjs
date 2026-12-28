// Sinh icon launcher + ảnh splash Android từ public/icons/ bằng Chrome sẵn có.
// Dùng: npm run build:android && node scripts/make-android-icons.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { run } from './cdp.mjs';

const RES = new URL('../android/app/src/main/res/', import.meta.url);
/** Cạnh icon thường (48dp) và lớp foreground adaptive (108dp) theo mật độ. */
const DENSITIES = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
const SEA = '#04263f';

await run(null, async ({ base, send, evaluate, step }) => {
  await send('Page.navigate', { url: `${base}icons/icon-512.png` });
  await new Promise((r) => setTimeout(r, 300));
  /** Vẽ icon `src` (cạnh `side`) giữa khung w×h; fill = màu nền, circle = cắt tròn. */
  const draw = async (file, src, w, h, side, fill = '', circle = false) => {
    const url = await evaluate(`new Promise((done, fail) => {
      const img = new Image();
      img.onerror = () => fail(new Error('không đọc được ${src}'));
      img.onload = () => {
        const el = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
        el.width = ${w}; el.height = ${h};
        const c = el.getContext('2d');
        c.imageSmoothingQuality = 'high';
        if (${circle}) { c.beginPath(); c.arc(${w / 2}, ${h / 2}, ${w / 2}, 0, 7); c.clip(); }
        if ('${fill}') { c.fillStyle = '${fill}'; c.fillRect(0, 0, ${w}, ${h}); }
        c.drawImage(img, ${(w - side) / 2}, ${(h - side) / 2}, ${side}, ${side});
        done(el.toDataURL('image/png'));
      };
      img.src = '/icons/${src}';
    })`);
    writeFileSync(new URL(file, RES), Buffer.from(url.split(',')[1], 'base64'));
  };

  await step('launcher', async () => {
    for (const [d, [icon, fore]] of Object.entries(DENSITIES)) {
      await draw(`mipmap-${d}/ic_launcher.png`, 'icon-512.png', icon, icon, icon);
      await draw(`mipmap-${d}/ic_launcher_round.png`, 'icon-maskable-512.png', icon, icon, icon, '', true);
      // Android chỉ hiện 72/108 lớp foreground; phần còn lại là lề cho mặt nạ.
      await draw(`mipmap-${d}/ic_launcher_foreground.png`, 'icon-maskable-512.png', fore, fore, Math.round((fore * 72) / 108));
    }
  });
  await step('splash', async () => {
    const files = readdirSync(RES).filter((d) => d.startsWith('drawable') && existsSync(new URL(`${d}/splash.png`, RES)));
    for (const dir of files) {
      const png = readFileSync(new URL(`${dir}/splash.png`, RES));
      const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)]; // kích thước trong header PNG
      await draw(`${dir}/splash.png`, 'icon-512.png', w, h, Math.round(Math.min(w, h) * 0.36), SEA);
    }
    return `${files.length} ảnh`;
  });
});
