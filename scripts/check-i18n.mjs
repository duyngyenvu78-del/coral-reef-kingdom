// Kiểm chặt 12 file locale: key, chuỗi rỗng, biến {…}, câu sót tiếng Anh/Việt, nhãn quá dài. Dùng: npm run i18n
import { readdirSync } from 'node:fs';

setTimeout(() => process.exit(1), 30000).unref();
const dir = new URL('../src/i18n/locales/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'index.ts');
const load = async (f) => (await import(new URL(f, dir))).default;
const base = await load('en.ts');
const keys = Object.keys(base);
const vars = (s) => (s.match(/\{[^}]*\}?/g) ?? []).sort().join();

/** Bề rộng ước lượng theo "ký tự Latin": CJK tính đôi, dấu chồng của tiếng Thái không chiếm chỗ. */
const width = (s) => [...s.replace(/\p{Mn}/gu, '')].reduce((n, ch) => n + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uff60]/u.test(ch) ? 2 : 1), 0);
/** Nút và tab hẹp trên 375px: [mẫu key, bề rộng nên giữ]. Vượt thì chỉ cảnh báo, phải soát ảnh chụp. */
const LIMITS = [
  [/^shop\.tab\./, 11],
  [/^title\.(map|army|shop)$|^mission\.short$/, 10],
  [/^battle\.(summon|launch|recover)$/, 11],
  [/^btn\.(map|home)$|^battle\.(restart|retry)$/, 13],
  [/^shop\.(equip|equipped|exchange|open|unlock)$|^mission\.(claim|claimed)$|^army\.upgrade$/, 12],
];
/** Những giá trị giống hệt tiếng Anh một cách tự nhiên trong hệ chữ không Latin. */
const SAME_OK = new Set(['shop.promax', 'army.hp', 'army.level', 'lang.detected']);
const NON_LATIN = ['ja.ts', 'ko.ts', 'zh-CN.ts', 'zh-TW.ts', 'th.ts'];
/** Chữ chỉ tiếng Việt mới có: lọt vào ngôn ngữ khác là câu bị sót. */
const VIETNAMESE = /[ăơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

let failed = files.length !== 12;
let warnings = 0;
if (failed) console.log(`FAIL  cần 12 file locale, có ${files.length}`);

for (const file of files) {
  const messages = await load(file);
  const own = keys.filter((k) => k in messages);
  const problems = [
    ...keys.filter((k) => !(k in messages)).map((k) => `thiếu ${k}`),
    ...Object.keys(messages).filter((k) => !(k in base)).map((k) => `thừa ${k}`),
    ...own.filter((k) => !messages[k].trim()).map((k) => `rỗng ${k}`),
    ...own.filter((k) => vars(messages[k]) !== vars(base[k])).map((k) => `sai placeholder ${k}`),
    ...(file === 'vi.ts' ? [] : own.filter((k) => VIETNAMESE.test(messages[k])).map((k) => `sót tiếng Việt ${k}`)),
    ...(NON_LATIN.includes(file) ? own.filter((k) => messages[k] === base[k] && !SAME_OK.has(k)).map((k) => `chưa dịch ${k}`) : []),
  ];
  const long = own.filter((k) => LIMITS.some(([re, max]) => re.test(k) && width(messages[k]) > max));
  warnings += long.length;
  const same = file === 'en.ts' ? 0 : own.filter((k) => messages[k] === base[k]).length;
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${file.padEnd(9)} ${Object.keys(messages).length}/${keys.length} key${same ? `, ${same} giống tiếng Anh` : ''}${problems.length ? `: ${problems.join(', ')}` : ''}`);
  if (long.length) console.log(`      nhãn dài, cần soát ảnh: ${long.map((k) => `${k} "${messages[k]}"`).join(', ')}`);
  failed ||= problems.length > 0;
}
console.log(`\n${failed ? 'FAIL' : 'PASS'} · ${warnings} cảnh báo độ dài`);
process.exit(failed ? 1 : 0);
