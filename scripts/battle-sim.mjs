// Mô phỏng toàn bộ các màn và Vực Thẳm bằng đúng engine của game.
// Dùng: node scripts/battle-sim.mjs [số_lượt]
import { applyItem, createBattle, startWave, starsFor, step, summon, whaleRescue } from '../src/game/reefEngine.ts';
import { MAX_LEVEL, upgradeCost, ITEM_PRICES, SKINS } from '../src/game/shopCatalog.ts';
import { settle } from '../src/game/rewards.ts';
import { ENDLESS, FINAL_STAGE, LEVELS, nextStage } from '../src/game/reefWaves.ts';
import { play } from './bots.mjs';
import { abyssWaves, NEW_UNITS, SQUADS, strength, swaps } from './loadouts.mjs';

const RUNS = Number(process.argv[2] ?? 30);
const LIMIT = 400000;
const started = Date.now();
const seed = (run) => run * 7919 + 13;
const pct = (n) => `${Math.round(n * 100)}%`.padStart(4);

function measure(level, style, runs = RUNS) {
  const acc = { wins: 0, hp: 0, stars: 0, earned: 0, spent: 0, smart: 0, summons: 0, tier: 0, stuck: 0 };
  for (let run = 0; run < runs; run++) {
    const b = play(level, seed(run), style);
    if (b.phase !== 'won' && b.phase !== 'lost') acc.stuck++;
    if (b.phase === 'won') {
      acc.wins++;
      acc.hp += b.gateHp / level.gateHp;
      acc.stars += starsFor(b);
    }
    for (const k of ['earned', 'spent', 'smart', 'summons']) acc[k] += b.stats[k];
    acc.tier += b.stats.maxTier;
  }
  return { ...acc, rate: acc.wins / runs };
}

const rows = LEVELS.map((level) => ({
  id: level.id,
  good: measure(level, 'good'),
  casual: measure(level, 'casual'),
  nomerge: measure(level, 'nomerge'),
}));

// Màn Boss khi đội hình thiếu một quân khắc chế.
const BOSSES = ['2-5', '3-5', '4-5', '5-5'];
for (const id of BOSSES) {
  const level = LEVELS.find((l) => l.id === id);
  const full = level.units;
  const row = rows.find((r) => r.id === id);
  for (const missing of ['lobster', 'octopus']) {
    level.units = full.filter((k) => k !== missing);
    row[missing] = measure(level, 'good').rate;
  }
  level.units = full;
}

/** Chương 6–10: người chơi tới đây đã nâng cấp dần (cấp quân kỳ vọng theo chương). */
const DEEP_LV = { 6: 2, 7: 3, 8: 3, 9: 4, 10: 4 };
const deep = rows.filter((r) => Number(r.id.split('-')[0]) > 5).map((r) => {
  const level = LEVELS.find((l) => l.id === r.id);
  const lv = DEEP_LV[r.id.split('-')[0]];
  const build = { levels: { turtle: lv, lobster: lv, octopus: lv, seahorse: lv }, pearlSack: false, quickStaff: false };
  let good = 0, casual = 0, stuck = 0;
  for (let run = 0; run < RUNS; run++)
    for (const style of ['good', 'casual']) {
      const b = play(level, seed(run), style, 20, build);
      if (b.phase === 'won') style === 'good' ? good++ : casual++;
      else if (b.phase !== 'lost') stuck++;
    }
  return { id: r.id, lv, good: good / RUNS, casual: casual / RUNS, stuck };
});

console.log(`${RUNS} lượt/màn · giỏi = xếp đội hình + chiêu + lau mực · thường = chỉ ghép/triệu hồi\n`);
console.log('màn   giỏi  thường  không ghép  cổng(giỏi)  sao  ngọc kiếm/tiêu  smart  cấp  thiếu Tôm  thiếu Mực');
for (const r of rows) {
  const g = r.good;
  console.log(
    `${r.id}  ${pct(g.rate)}   ${pct(r.casual.rate)}       ${pct(r.nomerge.rate)}        ${g.wins ? pct(g.hp / g.wins) : '  —'}    ${g.wins ? (g.stars / g.wins).toFixed(1) : ' — '}   ${String(Math.round(g.earned / RUNS)).padStart(5)}/${String(Math.round(g.spent / RUNS)).padEnd(5)}   ${(g.smart / RUNS).toFixed(1)}  C${(g.tier / RUNS).toFixed(1)}` +
      (r.lobster === undefined ? '' : `     ${pct(r.lobster)}       ${pct(r.octopus)}`),
  );
}

// Vực Thẳm: kiểm 20 sóng theo yêu cầu, chạy tiếp tới 40 để chắc chắn không chơi được vô hạn.
console.log('\nVực Thẳm Vô Tận (dừng ở 40 sóng)');
const endless = {};
for (const style of ['good', 'casual']) {
  const reached = [];
  let stuck = 0;
  for (let run = 0; run < Math.ceil(RUNS / 5); run++) {
    const b = play(ENDLESS, seed(run), style, 40);
    if (b.phase !== 'lost' && b.wave < 40) stuck++;
    reached.push(b.wave);
  }
  reached.sort((a, c) => a - c);
  endless[style] = { min: reached[0], median: reached[reached.length >> 1], max: reached.at(-1), stuck };
  console.log(`  ${style === 'good' ? 'giỏi  ' : 'thường'}: số sóng vượt được — thấp nhất ${reached[0]}, trung vị ${endless[style].median}, cao nhất ${reached.at(-1)}, kẹt ${stuck}`);
}

const by = (id) => rows.find((r) => r.id === id);

console.log('\nChương 6–10 với cấp quân kỳ vọng (thắng bot giỏi / thường)');
for (const r of deep) console.log(`  ${r.id.padEnd(4)} Lv.${r.lv}  ${pct(r.good)} / ${pct(r.casual)}`);

// ── Nâng cấp vĩnh viễn và đặc quyền ProMax ──
const boost = (lv, perks = false) => ({ levels: { turtle: lv, lobster: lv, octopus: lv, seahorse: lv }, pearlSack: perks, quickStaff: perks });
const BUILDS = [['Lv.1', boost(1)], ['Lv.5', boost(5)], ['Lv.10', boost(10)], ['Lv.1+perk', boost(1, true)], ['Lv.10+perk', boost(10, true)]];
let broken = 0;
function trial(level, style, build, runs, waves = 40) {
  let wins = 0, hp = 0, earned = 0, reached = [];
  for (let run = 0; run < runs; run++) {
    const b = play(level, seed(run), style, waves, build);
    if (![b.gateHp, b.pearls, b.charge, b.stats.earned, ...b.enemies.map((e) => e.hp)].every(Number.isFinite)) broken++;
    if (b.phase === 'won') (wins++, (hp += b.gateHp / level.gateHp));
    earned += b.stats.earned;
    reached.push(b.wave);
  }
  reached.sort((a, c) => a - c);
  return { rate: wins / runs, hp: wins ? hp / wins : 0, earned: Math.round(earned / runs), median: reached[reached.length >> 1], max: reached.at(-1) };
}
console.log('\nNâng cấp (thắng bot giỏi/thường · máu cổng bot giỏi · ngọc kiếm trong trận)');
const growth = {};
for (const id of ['1-3', '2-5', '3-5', '5-5']) {
  const level = LEVELS.find((l) => l.id === id);
  growth[id] = {};
  for (const [name, build] of BUILDS) {
    const good = trial(level, 'good', build, RUNS);
    const casual = trial(level, 'casual', build, RUNS);
    growth[id][name] = { good, casual };
    console.log(`  ${id}  ${name.padEnd(10)} ${pct(good.rate)}/${pct(casual.rate)}   cổng ${pct(good.hp)}   ngọc ${good.earned}`);
  }
}
const abyss = {};
for (const [name, build] of BUILDS) {
  abyss[name] = trial(ENDLESS, 'good', build, Math.ceil(RUNS / 5));
  console.log(`  Vực  ${name.padEnd(10)} trung vị ${abyss[name].median} sóng, cao nhất ${abyss[name].max}`);
}

// Đạo cụ và Cá Voi Xanh chạy giữa trận không sinh NaN / kẹt.
const smoke = createBattle(LEVELS.find((l) => l.id === '2-5'), 5, false, boost(10, true));
for (let i = 0; i < 6; i++) summon(smoke);
startWave(smoke);
for (let i = 0; i < 300; i++) step(smoke, 1 / 30);
const used = ['charge', 'star', 'hammer'].map((item) => applyItem(smoke, item, { cell: smoke.cells.findIndex((c) => c.unit), x: smoke.enemies[0]?.x, y: smoke.enemies[0]?.y }));
smoke.gateHp = 0;
step(smoke, 1 / 30);
const rescued = whaleRescue(smoke) && smoke.phase === 'battle' && smoke.gateHp === Math.round(smoke.level.gateHp * 0.4) && !whaleRescue(smoke);
for (let i = 0; i < 3000 && smoke.phase === 'battle'; i++) step(smoke, 1 / 30);
const itemsOk = used.every(Boolean) && rescued && Number.isFinite(smoke.gateHp) && smoke.enemies.every((e) => Number.isFinite(e.hp));

// ── 10 quân: đội hình tự chọn ở Chương 6–10 (cấp kỳ vọng, chưa kể quân mở muộn hay sớm) ──
const SQUAD_RUNS = Math.max(4, Math.ceil(RUNS / 4));
const pair = (r) => `${pct(r.good)}/${pct(r.casual)}`;
const base = strength(null, SQUAD_RUNS);
console.log(`\nĐội hình Chương 6–10 (thắng bot giỏi/thường, ${SQUAD_RUNS} lượt) · 4 quân gốc ${pair(base)}`);
console.log('quân mới    thay Rùa    thay Tôm    thay Mực    thay Ngựa');
const units = NEW_UNITS.map((kind) => {
  const rows = swaps(kind).map((squad) => strength(squad, SQUAD_RUNS));
  console.log(`  ${kind.padEnd(9)} ${rows.map(pair).join('   ')}`);
  return { kind, rows };
});
const squads = Object.entries(SQUADS).map(([name, roster]) => {
  const r = strength(roster, SQUAD_RUNS);
  const deepAbyss = abyssWaves(roster, Math.ceil(RUNS / 5));
  console.log(`  ${name.padEnd(13)} ${pair(r)}  khó nhất ${r.worst.id} ${pct(r.worst.rate)}  Vực trung vị ${deepAbyss.median}, cao nhất ${deepAbyss.max}`);
  return { ...r, abyss: deepAbyss };
});
const squadStuck = [...units.flatMap((u) => u.rows), ...squads].reduce((n, r) => n + r.stuck, 0);

// ── Thu nhập thật để đối chiếu giá Shop (thắng lần đầu, sao lấy theo bot giỏi) ──
let wallet = { pearls: 120, shells: 5, stars: {}, chapterClearCount: {}, unlockedStage: '1-1', ftueDone: false };
console.log('\nVí cộng dồn (khởi đầu 120 ngọc, 5 vỏ sò; chưa tính video, nhiệm vụ)');
const after = {};
for (const r of rows) {
  const stars = r.good.wins ? Math.round(r.good.stars / r.good.wins) : 1;
  wallet = { ...wallet, ...settle(wallet, r.id, true, stars).patch };
  after[r.id] = { pearls: wallet.pearls, shells: wallet.shells };
  if (['1-2', '1-3', '1-5', '2-5', '3-5'].includes(r.id)) console.log(`  sau ${r.id}: ${wallet.pearls} ngọc, ${wallet.shells} vỏ sò`);
}
let total = { pearls: 0, shells: 0 };
for (let lv = 1; lv < MAX_LEVEL; lv++) (total.pearls += upgradeCost(lv).pearls), (total.shells += upgradeCost(lv).shells);
console.log(`  nâng 1 quân lên Lv.10: ${total.pearls} ngọc + ${total.shells} vỏ sò`);
const firstSkin = Math.min(...SKINS.filter((s) => s.price).map((s) => s.price.amount));
const chapter = (n, style) => rows.filter((r) => r.id.startsWith(`${n}-`)).reduce((sum, r) => sum + r[style].rate, 0) / 5;
const deepAverages = [6, 7, 8, 9, 10].map((n) => deep.filter((r) => r.id.startsWith(`${n}-`)).reduce((sum, r) => sum + r.casual, 0) / 5);
const averages = [1, 2, 3, 4, 5].map((n) => chapter(n, 'casual'));
console.log(`\nTỷ lệ thắng trung bình theo chương (bot thường): ${averages.map((a, i) => `Ch${i + 1} ${pct(a).trim()}`).join(' → ')}`);

console.log(`Chương 6–10 (bot thường, cấp kỳ vọng): ${deepAverages.map((a, i) => `Ch${i + 6} ${pct(a).trim()}`).join(' → ')}`);
console.log(`Ví sau ${FINAL_STAGE}: ${wallet.pearls} ngọc, ${wallet.shells} vỏ sò`);

const stuck = deep.reduce((n, r) => n + r.stuck, 0) + rows.reduce((n, r) => n + r.good.stuck + r.casual.stuck + r.nomerge.stuck, 0) + endless.good.stuck + endless.casual.stuck;
const checks = [
  ['1-1 → 1-3 thắng ≥90% (cả bot thường)', ['1-1', '1-2', '1-3'].every((id) => by(id).good.rate >= 0.9 && by(id).casual.rate >= 0.9)],
  ['độ khó tăng dần theo chương (bot thường)', averages.every((a, i) => i === 0 || a <= averages[i - 1] + 0.02)],
  ['cả 50 màn đều thắng được kể cả chưa nâng cấp (bot giỏi ≥50%)', rows.length === 50 && rows.every((r) => r.good.rate >= 0.5)],
  ['Ch6–10 cấp kỳ vọng: bot giỏi ≥70%, không màn thường nào quá dễ (bot thường ≤85%)', deep.every((r) => r.good >= 0.7 && r.casual <= 0.85)],
  ['Ch6–10 khó dần theo chương (chênh ngược ≤5%)', deepAverages.every((a, i) => i === 0 || a <= deepAverages[i - 1] + 0.05)],
  ['Boss 6-5 → 10-5: không ghép gần như thua (≤10%), khó hơn trung bình chương', [6, 7, 8, 9, 10].every((n) => by(`${n}-5`).nomerge.rate <= 0.1 && deep.find((r) => r.id === `${n}-5`).casual <= deepAverages[n - 6])],
  ['10-5 → Vực Thẳm Vô Tận; 5-5 đi tiếp 6-1', nextStage(FINAL_STAGE) === '' && nextStage('5-5') === '6-1' && settle({ ...wallet, abyssUnlocked: false }, FINAL_STAGE, true, 1).patch.abyssUnlocked && !settle({ ...wallet, abyssUnlocked: false }, '5-5', true, 1).patch.abyssUnlocked],
  ['Boss 2-5/3-5/4-5/5-5: không ghép thì gần như thua (≤10%)', BOSSES.every((id) => by(id).nomerge.rate <= 0.1)],
  ['Boss: chơi thường không dễ (≤70%), chơi giỏi vẫn thắng được', BOSSES.every((id) => by(id).casual.rate <= 0.7 && by(id).good.rate >= 0.5)],
  ['Boss: thiếu Tôm Hùm hoặc Mực thì khó hơn rõ (ít nhất một bên giảm ≥20%)', BOSSES.every((id) => by(id).good.rate - Math.min(by(id).lobster, by(id).octopus) >= 0.19)],
  ['Vực Thẳm: bot giỏi vượt được 20 sóng, và không ai chơi được tới 40', endless.good.median >= 20 && endless.good.max < 40],
  ['0 trận bị kẹt', stuck === 0],
  ['Lv.1 cho kết quả y như trước khi có nâng cấp', ['1-3', '2-5', '3-5', '5-5'].every((id) => growth[id]['Lv.1'].good.rate === by(id).good.rate && growth[id]['Lv.1'].casual.rate === by(id).casual.rate)],
  ['Lv.10 mạnh hơn Lv.1 (không màn nào yếu đi quá 7%, cổng/sóng cao hơn)', ['1-3', '2-5', '3-5', '5-5'].every((id) => growth[id]['Lv.10'].good.rate >= growth[id]['Lv.1'].good.rate - 0.07 && growth[id]['Lv.10'].casual.rate >= growth[id]['Lv.1'].casual.rate - 0.07) && abyss['Lv.10'].median > abyss['Lv.1'].median && abyss['Lv.10'].max < 40],
  ['đặc quyền ProMax chạy đúng, không NaN', broken === 0 && growth['1-3']['Lv.1+perk'].good.earned >= growth['1-3']['Lv.1'].good.earned],
  ['đạo cụ + Cá Voi Xanh giữa trận không lỗi', itemsOk],
  ['không quân mới nào quá yếu: ở ô hợp nhất, đội không kém 4 quân gốc quá 8%', units.every((u) => Math.max(...u.rows.map((r) => r.good)) >= base.good - 0.08)],
  ['không quân mới nào phá game: bot thường không hơn 4 quân gốc quá 20%', units.every((u) => u.rows.every((r) => r.casual <= base.casual + 0.2))],
  ['đội tự chọn: bot giỏi trung bình ≥60%, không kẹt, Vực Thẳm vẫn dưới 40 sóng', squads.every((r) => r.good >= 0.6 && r.abyss.max < 40) && squadStuck === 0],
  ['sau 3 màn đầu mua được đạo cụ đầu và skin đầu', after['1-3'].pearls >= ITEM_PRICES.charge[0].price.amount && after['1-3'].shells >= firstSkin && after['1-3'].shells >= SKINS.find((s) => s.id === 'pearlBay').price.amount],
  [`chạy xong trong 60s (${((Date.now() - started) / 1000).toFixed(1)}s)`, Date.now() - started < LIMIT],
];
console.log('');
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
