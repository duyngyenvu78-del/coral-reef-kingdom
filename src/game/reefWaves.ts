/** Các màn theo chương (Chương 6–10 ở reefWavesDeep.ts) và Vực Thẳm Vô Tận. Cân bằng bằng scripts/battle-sim.mjs. */
import { seeded } from './random.ts';
import { DEEP_LEVELS } from './reefWavesDeep.ts';
import type { EnemyKind, Level, Spawn, UnitKind } from './reefTypes.ts';

const s = (kind: EnemyKind, count: number, every: number, after = 0): Spawn => ({ kind, count, every, after });

const ALL: UnitKind[] = ['turtle', 'seahorse', 'lobster', 'octopus'];

/** Khung chung của Chương 3–5. */
const deep = (id: string, hpScale: number, waves: Spawn[][], extra: Partial<Level> = {}): Level => ({
  id, units: ALL, pearls: 100, gateHp: 420, hpScale, c2Chance: 0.15, shells: [15], tide: 'full', counters: true, waves, ...extra,
});

export const LEVELS: Level[] = [
  {
    id: '1-1', units: ['turtle', 'seahorse'], pearls: 50, gateHp: 300, hpScale: 1.5, c2Chance: 0, shells: [], tide: 'none',
    waves: [[s('crab', 4, 2.6)], [s('crab', 6, 2.2)], [s('crab', 9, 1.8)]],
  },
  {
    id: '1-2', units: ['turtle', 'seahorse', 'lobster'], pearls: 55, gateHp: 300, hpScale: 2.7, c2Chance: 0, shells: [], tide: 'none',
    waves: [[s('crab', 5, 2.3)], [s('crab', 8, 1.9)], [s('crab', 11, 1.6)]],
  },
  {
    id: '1-3', units: ['turtle', 'seahorse', 'lobster'], pearls: 60, gateHp: 320, hpScale: 3.1, c2Chance: 0, shells: [15], tide: 'none',
    waves: [[s('crab', 7, 2)], [s('crab', 7, 1.8), s('stoneCrab', 2, 4, 5)], [s('crab', 9, 1.6), s('stoneCrab', 3, 3.5, 4)], [s('crab', 10, 1.3), s('stoneCrab', 4, 3, 3)]],
  },
  {
    id: '1-4', units: ['turtle', 'seahorse', 'lobster'], pearls: 60, gateHp: 320, hpScale: 2.6, c2Chance: 0, shells: [19], tide: 'none',
    waves: [[s('crab', 8, 1.7)], [s('crab', 10, 1.4), s('stoneCrab', 3, 3.5, 4)], [s('crab', 12, 1.2), s('stoneCrab', 4, 3, 3)], [s('crab', 14, 1.1), s('stoneCrab', 6, 2.4, 2)]],
  },
  {
    id: '1-5', units: ['turtle', 'seahorse', 'lobster'], pearls: 65, gateHp: 340, hpScale: 3.6, c2Chance: 0, shells: [15], tide: 'gentle',
    waves: [[s('crab', 9, 1.6)], [s('crab', 10, 1.4), s('stoneCrab', 4, 3, 3)], [s('crab', 14, 1.1), s('stoneCrab', 5, 2.6, 3)], [s('crab', 16, 1), s('stoneCrab', 7, 2.2, 2)]],
  },
  {
    id: '2-1', units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 75, gateHp: 340, hpScale: 5.0, c2Chance: 0.12, shells: [15], tide: 'full',
    waves: [[s('crab', 9, 1.6)], [s('crab', 9, 1.5), s('swordfish', 3, 4, 3)], [s('crab', 12, 1.2), s('swordfish', 5, 3, 3), s('stoneCrab', 3, 3.5, 6)], [s('crab', 12, 1.1), s('swordfish', 7, 2.4, 2), s('stoneCrab', 5, 2.8, 5)]],
  },
  {
    id: '2-2', units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 75, gateHp: 360, hpScale: 6.3, c2Chance: 0.12, shells: [15, 19], tide: 'full',
    waves: [[s('crab', 10, 1.5), s('swordfish', 2, 4, 4)], [s('crab', 10, 1.3), s('jelly', 3, 4, 3)], [s('stoneCrab', 6, 2.4), s('swordfish', 6, 2.4, 3), s('crab', 8, 1.4, 6)], [s('crab', 14, 1), s('jelly', 4, 3.5, 3), s('swordfish', 6, 2.2, 5), s('stoneCrab', 4, 3, 4)]],
  },
  {
    id: '2-3', units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 80, gateHp: 360, hpScale: 5.7, c2Chance: 0.12, shells: [19], tide: 'full',
    waves: [[s('crab', 11, 1.3), s('swordfish', 3, 3, 4)], [s('stoneCrab', 6, 2.3), s('jelly', 3, 4, 3)], [s('crab', 14, 1), s('swordfish', 8, 1.9, 3)], [s('stoneCrab', 8, 1.9), s('jelly', 5, 3, 3), s('swordfish', 6, 2.2, 5)], [s('crab', 16, 0.85), s('stoneCrab', 6, 2.2, 3), s('swordfish', 8, 1.8, 4), s('jelly', 3, 4, 6)]],
  },
  {
    id: '2-4', units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 85, gateHp: 380, hpScale: 6.8, c2Chance: 0.12, shells: [15, 19], tide: 'full',
    waves: [[s('crab', 12, 1.2), s('swordfish', 4, 3, 4)], [s('stoneCrab', 7, 2), s('jelly', 4, 3.5, 3)], [s('swordfish', 11, 1.6), s('crab', 12, 1.1, 2)], [s('stoneCrab', 9, 1.7), s('jelly', 5, 2.8, 3), s('crab', 12, 1.1, 5)], [s('crab', 16, 0.8), s('stoneCrab', 8, 1.8, 3), s('swordfish', 10, 1.5, 4), s('jelly', 4, 3.2, 6)]],
  },
  {
    id: '2-5', counters: true, units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 95, gateHp: 400, hpScale: 10.4, c2Chance: 0.12, shells: [15, 19], tide: 'full',
    waves: [[s('crab', 12, 1.2), s('swordfish', 3, 3.5, 4)], [s('stoneCrab', 6, 2.2), s('jelly', 3, 4, 3), s('crab', 8, 1.4, 4)], [s('swordfish', 9, 1.7), s('crab', 14, 1, 2)], [s('stoneCrab', 8, 1.9), s('jelly', 4, 3, 3), s('swordfish', 6, 2.2, 5)], [s('emperor', 1, 1), s('crab', 8, 2.4, 8), s('swordfish', 4, 4, 14)]],
  },

  // ── Chương 3 · Hẻm Núi Vỏ Ốc: Đá Ngầm + Ốc Mượn Hồn ──
  deep('3-1', 10.4, [[s('crab', 10, 1.4)], [s('crab', 8, 1.5), s('hermit', 2, 5, 4)], [s('swordfish', 5, 2.4), s('hermit', 3, 4, 3)], [s('crab', 12, 1), s('hermit', 4, 3.2, 4), s('jelly', 2, 5, 6)]], { rocks: [6, 8] }),
  deep('3-2', 9.3, [[s('crab', 11, 1.3), s('hermit', 1, 1, 6)], [s('stoneCrab', 5, 2.4), s('hermit', 2, 4, 4)], [s('swordfish', 8, 1.8), s('crab', 10, 1.2, 3)], [s('hermit', 5, 2.8), s('jelly', 4, 3.5, 3)]], { rocks: [7, 11] }),
  deep('3-3', 11.1, [[s('crab', 12, 1.2)], [s('hermit', 4, 3), s('swordfish', 4, 3, 3)], [s('stoneCrab', 6, 2.2), s('jelly', 3, 4, 3)], [s('swordfish', 10, 1.5), s('hermit', 3, 4, 4)], [s('crab', 14, 0.9), s('hermit', 5, 2.6, 3), s('jelly', 3, 4, 6)]], { rocks: [5, 9] }),
  deep('3-4', 8.6, [[s('crab', 12, 1.1), s('hermit', 2, 4, 5)], [s('stoneCrab', 7, 2), s('swordfish', 5, 2.4, 4)], [s('hermit', 6, 2.4), s('crab', 10, 1.2, 3)], [s('jelly', 5, 2.8), s('swordfish', 9, 1.6, 3)], [s('hermit', 7, 2.2), s('stoneCrab', 6, 2.2, 3), s('crab', 14, 0.9, 4)]], { rocks: [2, 6, 8], shells: [15, 19] }),
  deep('3-5', 10.7, [[s('crab', 12, 1.2), s('hermit', 2, 4, 5)], [s('swordfish', 7, 2), s('stoneCrab', 4, 2.6, 4)], [s('hermit', 5, 2.6), s('jelly', 3, 4, 3)], [s('crab', 14, 1), s('swordfish', 6, 2.2, 4)], [s('volcano', 1, 1), s('crab', 8, 2.6, 8), s('hermit', 2, 7, 12)]], { rocks: [6, 8], shells: [15, 19] }),

  // ── Chương 4 · Thành Cổ Ngập Nước: hai luồng sườn + Cá Mập Búa ──
  deep('4-1', 10, [[s('crab', 12, 1.1)], [s('crab', 10, 1.2), s('hammerShark', 2, 5, 4)], [s('swordfish', 8, 1.8), s('hammerShark', 3, 4, 3)], [s('crab', 14, 0.9), s('hammerShark', 4, 3, 4), s('hermit', 2, 5, 3)]], { flank: true }),
  deep('4-2', 8.2, [[s('crab', 12, 1.1), s('swordfish', 3, 3, 4)], [s('hammerShark', 4, 3), s('stoneCrab', 4, 3, 3)], [s('hermit', 4, 3), s('crab', 12, 1, 3)], [s('swordfish', 8, 1.6), s('jelly', 4, 3, 3), s('hammerShark', 3, 4, 5)]], { flank: true, rocks: [7] }),
  deep('4-3', 8.6, [[s('crab', 14, 1)], [s('hammerShark', 4, 3), s('swordfish', 5, 2.4, 3)], [s('hermit', 5, 2.6), s('jelly', 3, 4, 3)], [s('stoneCrab', 7, 1.9), s('hammerShark', 4, 3, 4)], [s('crab', 16, 0.8), s('swordfish', 8, 1.6, 3), s('hammerShark', 5, 2.6, 4)]], { flank: true, rocks: [6, 8], shells: [15, 19] }),
  deep('4-4', 10, [[s('crab', 12, 1), s('hermit', 3, 4, 4)], [s('swordfish', 9, 1.5), s('jelly', 4, 3, 3)], [s('hammerShark', 6, 2.4), s('crab', 12, 1, 3)], [s('stoneCrab', 8, 1.8), s('hermit', 4, 3, 4)], [s('hammerShark', 7, 2.2), s('swordfish', 8, 1.6, 3), s('jelly', 4, 3.2, 5), s('crab', 14, 0.9, 4)]], { flank: true, rocks: [7, 12], shells: [15, 19] }),
  deep('4-5', 11.8, [[s('crab', 13, 1.1), s('hammerShark', 2, 5, 5)], [s('hermit', 4, 3), s('swordfish', 5, 2.4, 4)], [s('hammerShark', 4, 3), s('jelly', 3, 4, 3)], [s('crab', 14, 0.9), s('stoneCrab', 6, 2.2, 3)], [s('octoLord', 1, 1), s('crab', 10, 2.4, 8), s('hammerShark', 3, 7, 12)]], { flank: true, shells: [15, 19] }),

  // ── Chương 5 · Vực Sâu Phát Quang: mọi cơ chế ──
  deep('5-1', 8.9, [[s('crab', 12, 1), s('swordfish', 4, 3, 3)], [s('hermit', 4, 3), s('jelly', 3, 4, 3)], [s('hammerShark', 4, 3), s('stoneCrab', 5, 2.4, 3)], [s('crab', 16, 0.8), s('hermit', 4, 3, 3), s('swordfish', 6, 2, 4)]], { flank: true, rocks: [6, 8], pearls: 110 }),
  deep('5-2', 10, [[s('crab', 14, 0.9), s('jelly', 2, 5, 4)], [s('swordfish', 9, 1.5), s('hammerShark', 2, 5, 4)], [s('hermit', 6, 2.4), s('crab', 10, 1.2, 3)], [s('stoneCrab', 7, 1.9), s('jelly', 4, 3, 3)], [s('hammerShark', 6, 2.3), s('swordfish', 8, 1.6, 3), s('hermit', 4, 3, 5)]], { rocks: [7, 11], shells: [15, 19], pearls: 110 }),
  deep('5-3', 11.1, [[s('crab', 14, 0.9), s('hermit', 2, 5, 4)], [s('hammerShark', 5, 2.6), s('jelly', 3, 4, 3)], [s('swordfish', 11, 1.3), s('stoneCrab', 5, 2.4, 3)], [s('hermit', 6, 2.4), s('hammerShark', 4, 3, 4)], [s('crab', 18, 0.7), s('swordfish', 8, 1.6, 3), s('jelly', 5, 2.8, 4), s('hammerShark', 4, 3, 6)]], { flank: true, rocks: [5, 9], shells: [15, 19], pearls: 110 }),
  deep('5-4', 8.9, [[s('crab', 14, 0.9), s('swordfish', 5, 2.4, 3)], [s('hermit', 6, 2.3), s('jelly', 4, 3, 3)], [s('hammerShark', 7, 2.1), s('crab', 12, 1, 3)], [s('stoneCrab', 9, 1.6), s('swordfish', 8, 1.6, 4)], [s('hermit', 7, 2.1), s('hammerShark', 6, 2.3, 3), s('jelly', 5, 2.8, 5), s('crab', 16, 0.8, 4)]], { flank: true, rocks: [6, 8], shells: [15, 19], pearls: 110 }),
  deep('5-5', 13, [[s('crab', 14, 0.9), s('hermit', 2, 5, 5)], [s('swordfish', 8, 1.7), s('hammerShark', 3, 4, 4)], [s('hermit', 5, 2.6), s('jelly', 4, 3, 3)], [s('crab', 16, 0.8), s('hammerShark', 4, 3, 4), s('swordfish', 6, 2.2, 5)], [s('ancient', 1, 1), s('crab', 8, 3, 8), s('jelly', 2, 8, 14)]], { rocks: [6, 8], shells: [15, 19], pearls: 120, gateHp: 460 }),
  ...DEEP_LEVELS,
];

export const ENDLESS: Level = {
  id: 'endless', units: ALL, pearls: 120, gateHp: 500, hpScale: 3.2, c2Chance: 0.15, shells: [15, 19], rocks: [7], tide: 'full', counters: true, endless: true, waves: [],
};

const ROTATION: EnemyKind[] = ['emperor', 'volcano', 'octoLord', 'ancient'];
export const isBossWave = (wave: number) => (wave + 1) % 5 === 0;
/** Máu quái ở Vực Thẳm tăng theo sóng không giới hạn. */
export const endlessScale = (wave: number) => ENDLESS.hpScale * (1 + 0.12 * wave) * 1.18 ** wave;

/** Đợt sóng thứ `wave` (đếm từ 0). Vực Thẳm sinh theo hạt giống nên tiếp tục trận ra đúng đợt cũ. */
export function waveSpawns(level: Level, wave: number, seed: number): Spawn[] {
  if (!level.endless) return level.waves[wave];
  const rand = seeded(seed * 31 + wave);
  if (isBossWave(wave)) return [s(ROTATION[Math.floor(wave / 5) % ROTATION.length], 1, 1), s('crab', 6 + Math.min(8, wave / 2), 2.4, 8)];
  const pool: EnemyKind[] = ['stoneCrab', 'swordfish', 'jelly', 'hermit', 'hammerShark'].slice(0, 2 + Math.min(3, Math.floor(wave / 3))) as EnemyKind[];
  const groups = [s('crab', 8 + Math.min(12, wave), Math.max(0.7, 1.4 - wave * 0.04))];
  for (let i = 0; i < Math.min(3, 1 + Math.floor(wave / 4)); i++) {
    const kind = pool[Math.floor(rand() * pool.length)];
    groups.push(s(kind, 2 + Math.min(6, Math.floor(wave / 3)), 2.6, 3 + i * 2));
  }
  return groups;
}

export const chapterOf = (id: string) => (id === 'endless' ? 5 : Number(id.split('-')[0]));
export const levelById = (id: string) => (id === 'endless' ? ENDLESS : LEVELS.find((l) => l.id === id));

/** Số chương và số màn mỗi chương suy ra từ dữ liệu. */
export const CHAPTERS = [...new Set(LEVELS.map((l) => chapterOf(l.id)))];
export const stagesOf = (chapter: number) => LEVELS.filter((l) => chapterOf(l.id) === chapter).map((l) => l.id);
/** Màn cuối chương là màn Boss. */
export const isFinale = (id: string) => stagesOf(chapterOf(id))[stagesOf(chapterOf(id)).length - 1] === id;
export const FINAL_STAGE = LEVELS[LEVELS.length - 1].id;
/** Thứ tự để so sánh tiến độ. */
export const stageOrder = (id: string) => {
  const [chapter, stage] = id.split('-').map(Number);
  return chapter * 100 + stage;
};
/** Màn kế tiếp; hết màn cuối thì ''. */
export const nextStage = (id: string) => LEVELS[LEVELS.findIndex((l) => l.id === id) + 1]?.id ?? '';
/** Màn mới nhất đang chơi được. */
export const playableStage = (unlocked: string) => (LEVELS.some((l) => l.id === unlocked) ? unlocked : FINAL_STAGE);
