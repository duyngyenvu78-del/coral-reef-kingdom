// Mô phỏng 10 màn bằng đúng engine của game. Dùng: node scripts/battle-sim.mjs [số_lượt]
import {
  canMerge, castSkill, chooseBlessing, createBattle, drop, freeCells, sell, starsFor, startWave, step, summon, summonCost,
} from '../src/game/reefEngine.ts';
import { LEVELS } from '../src/game/reefWaves.ts';
import { COLS } from '../src/game/reefTypes.ts';

const RUNS = Number(process.argv[2] ?? 60);
const DT = 1 / 20;
const deadline = Date.now() + 30000;

/** Hàng ưa thích của mỗi loại: đỡ đòn phía trên, bắn xa phía dưới. */
const ROW_PREF = { turtle: [1, 2, 0, 3], lobster: [2, 1, 3, 0], octopus: [3, 2, 1, 0], seahorse: [3, 2, 1, 0] };

function mergeOnce(b) {
  for (let i = 0; i < b.cells.length; i++)
    for (let j = 0; j < b.cells.length; j++) if (canMerge(b, i, j)) return drop(b, i, j) === 'merged';
  return false;
}

/** Xếp đội hình: trải đều cột, đúng hàng. */
function arrange(b) {
  const units = b.cells.flatMap((c, i) => (c.unit ? [{ id: c.unit.id, kind: c.unit.kind, tier: c.unit.tier }] : []));
  units.sort((a, c) => c.tier - a.tier);
  const load = Array(COLS).fill(0);
  const taken = new Set();
  for (const u of units) {
    let best = -1;
    let score = Infinity;
    for (let i = 0; i < b.cells.length; i++) {
      if (taken.has(i) || b.cells[i].type !== 'normal') continue;
      const col = i % COLS;
      const s = load[col] * 10 + ROW_PREF[u.kind].indexOf(Math.floor(i / COLS)) * 2 + Math.abs(col - 2) * 0.1;
      if (s < score) [best, score] = [i, s];
    }
    taken.add(best);
    load[best % COLS] += u.tier;
    const from = b.cells.findIndex((c) => c.unit?.id === u.id);
    if (from !== best && !canMerge(b, from, best)) drop(b, from, best);
  }
}

const PRIORITY = ['armorHammer', 'haste', 'waveCrit', 'wideInk', 'bounceRay', 'frostBubble', 'coralArmor', 'fastCharge', 'gateHeal', 'pearlRain'];

/**
 * good: ghép, xếp đội hình, dùng Quyền Trượng, chọn thẻ có ưu tiên.
 * casual: ghép và triệu hồi, không xếp, không dùng chiêu, chọn thẻ ngẫu nhiên.
 * nomerge: chỉ triệu hồi.
 */
function play(level, seed, style) {
  const b = createBattle(level, seed);
  let think = 0;
  let fulls = 0;
  for (let tick = 0; tick < 20 * 60 * 20; tick++) {
    b.events.length = 0;
    if (b.phase === 'won' || b.phase === 'lost') break;
    if (b.phase === 'blessing') {
      const pick = style === 'good' ? PRIORITY.find((id) => b.offers.includes(id)) : b.offers[Math.floor(b.rng() * b.offers.length)];
      chooseBlessing(b, pick);
      continue;
    }
    if (b.phase === 'prep') {
      for (let n = 0; n < 40; n++) {
        if (b.pearls >= summonCost(b) && freeCells(b).length) summon(b);
        else if (style === 'nomerge' || !mergeOnce(b)) break;
      }
      if (style !== 'nomerge') while (mergeOnce(b));
      if (!freeCells(b).length) fulls++;
      if (style === 'good') {
        arrange(b);
        const shell = b.cells.findIndex((c) => c.type === 'shell_econ');
        if (!freeCells(b).length && shell >= 0 && b.wave >= level.waves.length - 1) sell(b, shell);
      }
      startWave(b);
      continue;
    }
    step(b, DT);
    think -= DT;
    if (think > 0) continue;
    // Người thật thao tác khoảng một lần mỗi giây.
    think = style === 'good' ? 1 : 1.8;
    if (b.pearls >= summonCost(b) && freeCells(b).length) summon(b);
    else if (style !== 'nomerge') mergeOnce(b);
    if (style === 'good' && b.charge >= 100 && b.enemies.length) {
      const lead = b.enemies.reduce((a, c) => (c.y > a.y ? c : a));
      if (b.gateHp < level.gateHp * 0.55) castSkill(b, 'shield', 0, 0);
      else if (lead.y > 1 || b.enemies.length >= 6) castSkill(b, 'vortex', lead.x, lead.y);
    }
  }
  return { b, fulls };
}

const results = [];
for (const style of ['good', 'casual', 'nomerge']) {
  for (const level of LEVELS) {
    const acc = { wins: 0, hp: 0, stars: 0, earned: 0, spent: 0, summons: 0, smart: 0, tier: 0, stuck: 0, time: 0 };
    for (let run = 0; run < RUNS; run++) {
      const { b } = play(level, run * 7919 + 13, style);
      if (b.phase !== 'won' && b.phase !== 'lost') acc.stuck++;
      if (b.phase === 'won') {
        acc.wins++;
        acc.hp += b.gateHp / level.gateHp;
        acc.stars += starsFor(b);
      }
      for (const k of ['earned', 'spent', 'summons', 'smart']) acc[k] += b.stats[k];
      acc.tier += b.stats.maxTier;
      acc.time += b.time;
    }
    results.push({ style, id: level.id, ...acc });
  }
}

const pct = (n) => `${Math.round(n * 100)}%`.padStart(4);
let stuck = 0;
for (const style of ['good', 'casual', 'nomerge']) {
  console.log(`\nBot "${style}" · ${RUNS} lượt/màn\nmàn   thắng  cổng  sao   ngọc kiếm/tiêu  smart/triệu hồi  cấp cao nhất  giây đánh  kẹt`);
  for (const r of results.filter((x) => x.style === style)) {
    stuck += r.stuck;
    console.log(
      `${r.id}  ${pct(r.wins / RUNS)}  ${r.wins ? pct(r.hp / r.wins) : '  — '}  ${r.wins ? (r.stars / r.wins).toFixed(1) : ' — '}   ${String(Math.round(r.earned / RUNS)).padStart(5)}/${String(Math.round(r.spent / RUNS)).padEnd(5)}     ${(r.smart / RUNS).toFixed(1).padStart(4)}/${(r.summons / RUNS).toFixed(1).padEnd(5)}        C${(r.tier / RUNS).toFixed(1)}       ${String(Math.round(r.time / RUNS)).padStart(4)}      ${r.stuck}`,
    );
  }
}

/** 2-5 khi chỉ được dùng một phần đội hình: đo vai trò khắc chế của Tôm Hùm và Bạch Tuộc. */
const boss = LEVELS.find((l) => l.id === '2-5');
const full = boss.units;
console.log('\n2-5 (bot "good") khi thiếu quân khắc chế:');
const without = {};
for (const missing of ['lobster', 'octopus']) {
  boss.units = full.filter((k) => k !== missing);
  let wins = 0;
  for (let run = 0; run < RUNS; run++) if (play(boss, run * 7919 + 13, 'good').b.phase === 'won') wins++;
  without[missing] = wins / RUNS;
  console.log(`  không có ${missing}: thắng ${pct(wins / RUNS)}`);
}
boss.units = full;

const rate = (style, id) => results.find((r) => r.style === style && r.id === id).wins / RUNS;
const checks = [
  ['1-1 → 1-3 thắng ≥90% (cả bot thường)', ['1-1', '1-2', '1-3'].every((id) => rate('good', id) >= 0.9 && rate('casual', id) >= 0.9)],
  ['độ khó tăng dần 1-4 → 2-4 (bot thường, sai số 10%)', ['1-5', '2-1', '2-2', '2-3', '2-4'].every((id, i) => rate('casual', id) <= rate('casual', ['1-4', '1-5', '2-1', '2-2', '2-3'][i]) + 0.1)],
  ['2-5 thắng được khi chơi tốt (40–90%)', rate('good', '2-5') >= 0.4 && rate('good', '2-5') <= 0.9],
  ['2-5 không ghép thì gần như thua (≤10%)', rate('nomerge', '2-5') <= 0.1],
  ['2-5 thiếu Tôm Hùm hoặc Bạch Tuộc thì thắng ≤55%', without.lobster <= 0.55 && without.octopus <= 0.55],
  ['0 trận bị kẹt', stuck === 0],
  [`chạy xong trong 30s (${((Date.now() - deadline + 30000) / 1000).toFixed(1)}s)`, Date.now() < deadline],
];
console.log('');
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
