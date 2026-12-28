// Khớp 100% key + placeholder giữa 12 file locale. Dùng: npm run i18n
import { readdirSync } from 'node:fs';

setTimeout(() => process.exit(1), 30000).unref();
const dir = new URL('../src/i18n/locales/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'index.ts');
const load = async (f) => (await import(new URL(f, dir))).default;
const base = await load('en.ts');
const keys = Object.keys(base);
const vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
let failed = files.length !== 12;
if (failed) console.log(`FAIL  cần 12 file locale, có ${files.length}`);

for (const file of files) {
  const messages = await load(file);
  const problems = [
    ...keys.filter((k) => !(k in messages)).map((k) => `thiếu ${k}`),
    ...Object.keys(messages).filter((k) => !(k in base)).map((k) => `thừa ${k}`),
    ...keys.filter((k) => k in messages && !messages[k].trim()).map((k) => `rỗng ${k}`),
    ...keys.filter((k) => k in messages && vars(messages[k]) !== vars(base[k])).map((k) => `sai placeholder ${k}`),
  ];
  const same = file === 'en.ts' ? 0 : keys.filter((k) => messages[k] === base[k]).length;
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${file.padEnd(9)} ${Object.keys(messages).length}/${keys.length} key${same ? `, ${same} giống tiếng Anh` : ''}${problems.length ? `: ${problems.join(', ')}` : ''}`);
  failed ||= problems.length > 0;
}
process.exit(failed ? 1 : 0);
