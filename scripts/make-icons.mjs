// Sinh icon PNG cho PWA / Google Play từ public/favicon.svg bằng Chrome sẵn có. Dùng: npm run build && node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { run } from './cdp.mjs';

/** [file, cạnh, phủ kín nền?, tỷ lệ hình] — maskable chừa lề an toàn cho Android cắt tròn. */
const ICONS = [
  ['icon-192.png', 192, false, 1],
  ['icon-512.png', 512, false, 1],
  ['icon-maskable-512.png', 512, true, 0.74],
  ['apple-touch-icon.png', 180, true, 0.92],
];

await run(null, async ({ base, send, evaluate, step }) => {
  await send('Page.navigate', { url: `${base}favicon.svg` });
  await new Promise((r) => setTimeout(r, 300));
  for (const [file, size, bleed, scale] of ICONS) {
    await step(file, async () => {
      const url = await evaluate(`new Promise((done, fail) => {
        const img = new Image();
        img.onerror = () => fail(new Error('không đọc được SVG'));
        img.onload = () => {
          const el = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
          el.width = el.height = ${size};
          const c = el.getContext('2d');
          if (${bleed}) { c.fillStyle = '#06466a'; c.fillRect(0, 0, ${size}, ${size}); }
          const s = ${size} * ${scale};
          c.drawImage(img, (${size} - s) / 2, (${size} - s) / 2, s, s);
          done(el.toDataURL('image/png'));
        };
        img.src = '/favicon.svg';
      })`);
      const data = Buffer.from(url.split(',')[1], 'base64');
      writeFileSync(new URL(`../public/icons/${file}`, import.meta.url), data);
      return `${(data.length / 1024).toFixed(1)} KB`;
    });
  }
});
