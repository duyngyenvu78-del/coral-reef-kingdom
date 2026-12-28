// Người chơi máy dùng cho battle-sim.mjs, chạy trên đúng engine của game.
import {
  canMerge, castSkill, chooseBlessing, createBattle, drop, flanking, freeCells, inZone, sell, startWave, step, summon, summonCost, wipe,
} from '../src/game/reefEngine.ts';
import { waveSpawns } from '../src/game/reefWaves.ts';
import { COLS } from '../src/game/reefTypes.ts';

const DT = 1 / 20;

/** Hàng ưa thích của mỗi loại: đỡ đòn phía trên, bắn xa phía dưới. */
const ROW_PREF = { turtle: [1, 2, 0, 3], lobster: [2, 1, 3, 0], octopus: [3, 2, 1, 0], seahorse: [3, 2, 1, 0], anemone: [2, 3, 1, 0], puffer: [1, 2, 0, 3], starfish: [3, 2, 1, 0], mantis: [2, 1, 3, 0], lionfish: [2, 3, 1, 0], nautilus: [3, 2, 1, 0] };

function mergeOnce(b) {
  for (let i = 0; i < b.cells.length; i++)
    for (let j = 0; j < b.cells.length; j++) if (canMerge(b, i, j)) return drop(b, i, j) === 'merged';
  return false;
}

const rockAbove = (b, i) => {
  for (let j = i - COLS; j >= 0; j -= COLS) if (b.cells[j].type === 'rock') return true;
  return false;
};

/** Xếp đội hình: trải đều cột (hoặc dồn hai sườn), đúng hàng, Cá Ngựa tránh đứng sau Đá Ngầm. */
function arrange(b) {
  const units = b.cells.flatMap((c, i) => (c.unit && !inZone(b, i, 'chain') ? [{ id: c.unit.id, kind: c.unit.kind, tier: c.unit.tier }] : []));
  units.sort((a, c) => c.tier - a.tier);
  const load = Array(COLS).fill(0);
  const taken = new Set();
  const sides = flanking(b);
  for (const u of units) {
    let best = -1;
    let score = Infinity;
    for (let i = 0; i < b.cells.length; i++) {
      if (taken.has(i) || b.cells[i].type !== 'normal' || b.cells[i].ink > 0 || inZone(b, i, 'chain')) continue;
      const col = i % COLS;
      const edge = sides ? Math.abs(Math.abs(col - 2) - 1.5) * 8 : Math.abs(col - 2) * 0.1;
      const blind = u.kind === 'seahorse' && rockAbove(b, i) ? 25 : 0;
      const hazard = (inZone(b, i, 'ice') ? 6 : 0) + (inZone(b, i, 'spark') ? 5 : 0) + (inZone(b, i, 'vent') && u.kind !== 'turtle' ? 5 : 0) - (inZone(b, i, 'power') ? 4 : 0);
      const s = load[col] * 10 + ROW_PREF[u.kind].indexOf(Math.floor(i / COLS)) * 2 + edge + blind + hazard;
      if (s < score) [best, score] = [i, s];
    }
    if (best < 0) continue;
    taken.add(best);
    load[best % COLS] += u.tier;
    const from = b.cells.findIndex((c) => c.unit?.id === u.id);
    if (from !== best && !canMerge(b, from, best)) drop(b, from, best);
  }
}

const PRIORITY = [
  'armorHammer', 'haste', 'waveCrit', 'quakeHammer', 'forkRay', 'wideInk', 'bounceRay', 'frostBubble', 'bigVortex', 'coralArmor',
  'tideCall', 'gateFrost', 'fastCharge', 'counterSpike', 'twinShell', 'gateHeal', 'pearlRain',
];

/**
 * good: ghép, xếp đội hình, dùng Quyền Trượng, lau mực, chọn thẻ có ưu tiên.
 * casual: ghép và triệu hồi, không xếp, không dùng chiêu, không lau mực, chọn thẻ ngẫu nhiên.
 * nomerge: chỉ triệu hồi.
 */
export function play(level, seed, style, maxWaves = 20, boost, roster) {
  const b = createBattle(level, seed, false, boost, roster);
  let think = 0;
  for (let tick = 0; tick < 20 * 60 * 40; tick++) {
    b.events.length = 0;
    if (b.phase === 'won' || b.phase === 'lost') break;
    if (level.endless && b.wave >= maxWaves) break;
    if (b.phase === 'blessing') {
      const pick = style === 'good' ? PRIORITY.find((id) => b.offers.includes(id)) : b.offers[Math.floor(b.rng() * b.offers.length)];
      chooseBlessing(b, pick ?? b.offers[0]);
      continue;
    }
    if (b.phase === 'prep') {
      for (let n = 0; n < 40; n++) {
        if (b.pearls >= summonCost(b) && freeCells(b).length) summon(b);
        else if (style === 'nomerge' || !mergeOnce(b)) break;
      }
      if (style !== 'nomerge') while (mergeOnce(b));
      if (style === 'good') {
        arrange(b);
        const shell = b.cells.findIndex((c) => c.type === 'shell_econ');
        if (!freeCells(b).length && shell >= 0 && !level.endless && b.wave >= level.waves.length - 1) sell(b, shell);
      }
      startWave(b);
      continue;
    }
    step(b, DT);
    think -= DT;
    if (think > 0) continue;
    // Người thật thao tác khoảng một lần mỗi giây.
    think = style === 'good' ? 1 : 1.8;
    if (style === 'good') b.cells.forEach((c, i) => c.ink > 0 && wipe(b, i));
    if (b.pearls >= summonCost(b) && freeCells(b).length) summon(b);
    else if (style !== 'nomerge') mergeOnce(b);
    if (style === 'good' && b.charge >= 100 && b.enemies.length) {
      const lead = b.enemies.reduce((a, c) => (c.y > a.y ? c : a));
      if (b.gateHp < level.gateHp * 0.55) castSkill(b, 'shield', 0, 0);
      else if (lead.y > 1 || b.enemies.length >= 6) castSkill(b, 'vortex', lead.x, lead.y);
    }
  }
  return b;
}

/** Đợt sóng đầu có chạy được không (dùng cho kiểm tra dữ liệu màn). */
export const spawnsOf = (level, wave) => waveSpawns(level, wave, 1);
