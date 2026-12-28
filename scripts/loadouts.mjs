// Đo sức mạnh đội hình tự chọn ở Chương 6–10, dùng chung cho battle-sim.mjs.
import { LEVELS, ENDLESS } from '../src/game/reefWaves.ts';
import { STARTERS, UNIT_KINDS } from '../src/game/reefUnits.ts';
import { play } from './bots.mjs';

/** Cấp quân kỳ vọng theo chương. */
export const DEEP_LV = { 6: 2, 7: 3, 8: 3, 9: 4, 10: 4 };
export const deepLevels = LEVELS.filter((l) => Number(l.id.split('-')[0]) > 5);
export const buildOf = (lv) => ({ levels: Object.fromEntries(UNIT_KINDS.map((k) => [k, lv])), pearlSack: false, quickStaff: false });
const seed = (run) => run * 7919 + 13;

/** Tỷ lệ thắng trung bình trên 25 màn sâu; `roster` null là 4 quân gốc. */
export function strength(roster, runs, styles = ['good', 'casual']) {
  const out = { good: 0, casual: 0, stuck: 0, worst: { id: '', rate: 2 } };
  for (const level of deepLevels) {
    for (const style of styles) {
      let wins = 0;
      for (let run = 0; run < runs; run++) {
        const b = play(level, seed(run), style, 20, buildOf(DEEP_LV[level.id.split('-')[0]]), roster);
        if (b.phase === 'won') wins++;
        else if (b.phase !== 'lost') out.stuck++;
      }
      out[style] += wins / runs / deepLevels.length;
      if (style === 'good' && wins / runs < out.worst.rate) out.worst = { id: level.id, rate: wins / runs };
    }
  }
  return out;
}

export const NEW_UNITS = UNIT_KINDS.filter((k) => !STARTERS.includes(k));
/** Đội có `kind` thay lần lượt từng quân gốc. */
export const swaps = (kind) => STARTERS.map((out) => STARTERS.map((k) => (k === out ? kind : k)));

export const SQUADS = {
  'Trụ vững': ['puffer', 'lobster', 'anemone', 'seahorse'],
  'Trị bầy': ['turtle', 'starfish', 'octopus', 'nautilus'],
  'Phá giáp': ['turtle', 'mantis', 'lionfish', 'nautilus'],
  'Chống choáng': ['lionfish', 'lobster', 'starfish', 'seahorse'],
  '4 quân mới': ['puffer', 'mantis', 'starfish', 'nautilus'],
};

export function abyssWaves(roster, runs, lv = 1) {
  const reached = [];
  for (let run = 0; run < runs; run++) reached.push(play(ENDLESS, seed(run), 'good', 40, buildOf(lv), roster).wave);
  reached.sort((a, c) => a - c);
  return { median: reached[reached.length >> 1], max: reached.at(-1) };
}
