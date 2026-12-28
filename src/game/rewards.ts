/** Phần thưởng cuối màn, mở khoá màn kế và kỷ lục Vực Thẳm. */
import type { Save } from '../storage.ts';
import { levelById, nextStage } from './reefWaves.ts';

const order = (id: string) => Number(id.replace('-', ''));

export function settle(save: Save, stage: string, won: boolean, stars: number) {
  if (!won) return { pearls: 5, shells: 0, patch: { pearls: save.pearls + 5, ftueDone: true } satisfies Partial<Save> };
  const [chapter, index] = stage.split('-').map(Number);
  const first = !save.stars[stage];
  const pearls = first ? 20 * chapter + 10 * stars : 5 + 3 * stars;
  const shells = first ? (index === 5 ? 10 : 2) : 0;
  const next = nextStage(stage);
  const chapterClearCount = { ...save.chapterClearCount };
  if (index === 5) chapterClearCount[chapter] = (chapterClearCount[chapter] ?? 0) + 1;
  return {
    pearls,
    shells,
    patch: {
      pearls: save.pearls + pearls,
      shells: save.shells + shells,
      stars: { ...save.stars, [stage]: Math.max(save.stars[stage] ?? 0, stars) },
      // Sau 5-5 không còn màn "6-1": giữ nguyên tiến độ.
      unlockedStage: levelById(next) && order(next) > order(save.unlockedStage) ? next : save.unlockedStage,
      chapterClearCount,
      ftueDone: true,
    } satisfies Partial<Save>,
  };
}

/** `cleared` là số sóng đã vượt qua. */
export function settleEndless(save: Save, cleared: number) {
  const milestones = Math.floor(cleared / 5);
  const pearls = cleared * 6 + milestones * 30;
  const shells = milestones * 3;
  return {
    pearls,
    shells,
    patch: { pearls: save.pearls + pearls, shells: save.shells + shells, bestEndlessWave: Math.max(save.bestEndlessWave, cleared) } satisfies Partial<Save>,
  };
}

export const endlessUnlocked = (save: Save) => !!save.stars['5-5'];
