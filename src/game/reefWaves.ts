/** 10 màn: Chương 1 (dễ) và Chương 2 (trung bình, Boss 2-5). Cân bằng bằng scripts/battle-sim.mjs. */
import type { EnemyKind, Level, Spawn } from './reefTypes.ts';

const s = (kind: EnemyKind, count: number, every: number, after = 0): Spawn => ({ kind, count, every, after });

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
    id: '2-5', units: ['turtle', 'seahorse', 'lobster', 'octopus'], pearls: 95, gateHp: 400, hpScale: 10, c2Chance: 0.12, shells: [15, 19], tide: 'full',
    waves: [[s('crab', 12, 1.2), s('swordfish', 3, 3.5, 4)], [s('stoneCrab', 6, 2.2), s('jelly', 3, 4, 3), s('crab', 8, 1.4, 4)], [s('swordfish', 9, 1.7), s('crab', 14, 1, 2)], [s('stoneCrab', 8, 1.9), s('jelly', 4, 3, 3), s('swordfish', 6, 2.2, 5)], [s('emperor', 1, 1), s('crab', 8, 2.4, 8), s('swordfish', 4, 4, 14)]],
  },
];

export const levelById = (id: string) => LEVELS.find((l) => l.id === id);
export const nextStage = (id: string) => {
  const [chapter, stage] = id.split('-').map(Number);
  return stage < 5 ? `${chapter}-${stage + 1}` : `${chapter + 1}-1`;
};
/** Màn mới nhất đang chơi được (tiến độ có thể đã vượt quá số màn hiện có). */
export const playableStage = (unlocked: string) => (levelById(unlocked) ? unlocked : LEVELS[LEVELS.length - 1].id);
