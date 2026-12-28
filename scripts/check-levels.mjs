// Xác nhận Chương 6–10 không chép màn: 25 địa hình, 25 tổ hợp sóng, 25 cảnh phụ khác nhau. Dùng: node scripts/check-levels.mjs
import { CHAPTERS, LEVELS, stagesOf } from '../src/game/reefWaves.ts';
import { SCENES } from '../src/render/scenes.ts';

setTimeout(() => process.exit(1), 30000).unref();
const deep = LEVELS.slice(25);
const cells = (list) => [...list].sort((a, b) => a - b).join('.');
const layout = (l) => JSON.stringify([cells(l.rocks ?? []), cells(l.shells), l.lanes ?? '', !!l.flank, (l.zones ?? []).map((z) => [z.kind, z.period ?? 0, z.sets.map(cells)]).sort()]);
/** Tổ hợp và nhịp sóng, bỏ qua máu quái. */
const waves = (l) => JSON.stringify([l.waves.map((w) => w.map((s) => [s.kind, s.count, s.every, s.after ?? 0])), l.rush ?? 1]);
const recipe = (l) => [...new Set(l.waves.flat().map((s) => s.kind))].sort().join('+') + ' ' + l.waves.map((w) => w.reduce((n, s) => n + s.count, 0)).join('/');
const scene = (l) => {
  const { seed, ...look } = SCENES[l.id] ?? {};
  return JSON.stringify(look);
};

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? `: ${detail}` : ''}`);
};
const unique = (name, key) => {
  const seen = new Map();
  const clashes = [];
  for (const l of deep) {
    const k = key(l);
    if (seen.has(k)) clashes.push(`${seen.get(k)}=${l.id}`);
    else seen.set(k, l.id);
  }
  check(`${name}: ${seen.size}/25 khác nhau`, seen.size === 25, clashes.join(', '));
};

check('10 chương × 5 màn = 50', CHAPTERS.length === 10 && LEVELS.length === 50 && CHAPTERS.every((n) => stagesOf(n).length === 5));
unique('Địa hình ô', layout);
unique('Sóng quái và nhịp', waves);
unique('Tổ hợp quái + số lượng', recipe);
unique('Cảnh phụ (không tính hạt giống)', scene);
check('không trùng địa hình với màn 1–25', deep.every((l) => !LEVELS.slice(0, 25).some((o) => layout(o) === layout(l))));
check('hai màn liền nhau khác cả ba lớp', deep.every((l, i) => i === 0 || [layout, waves, scene].every((key) => key(l) !== key(deep[i - 1]))));
// Vị trí Mini-Boss ra lần đầu và số đợt: không chương nào chép khuôn chương khác.
const rhythm = (n) => stagesOf(n).map((id) => {
  const l = LEVELS.find((x) => x.id === id);
  return `${l.waves.length}${l.waves.findIndex((w) => w.some((s) => s.count < 4 && s.every === 9))}`;
}).join(' ');
const patterns = [6, 7, 8, 9, 10].map(rhythm);
check('nhịp 5 màn (số đợt + đợt có Mini-Boss) khác nhau giữa các chương', new Set(patterns).size === 5, patterns.join(' | '));
check('ô vùng hợp lệ, không đè đá/vỏ sò', deep.every((l) => (l.zones ?? []).every((z) => z.sets.flat().every((i) => i >= 0 && i < 20 && (z.kind === 'whirl' ? i % 5 < 4 && i < 15 : !(l.rocks ?? []).includes(i) && !l.shells.includes(i))))),
  deep.flatMap((l) => (l.zones ?? []).flatMap((z) => z.sets.flat().filter((i) => z.kind !== 'whirl' && ((l.rocks ?? []).includes(i) || l.shells.includes(i))).map((i) => `${l.id}:${z.kind}@${i}`))).join(', '));
process.exit(failed ? 1 : 0);
