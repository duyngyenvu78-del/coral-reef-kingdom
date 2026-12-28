/** Phần thưởng cuối màn, mở khoá màn kế và kỷ lục Vực Thẳm. */
import type { Save } from '../storage.ts';
import { FINAL_STAGE, isFinale, nextStage, stageOrder } from './reefWaves.ts';

export function settle(save: Save, stage: string, won: boolean, stars: number) {
  if (!won) return { pearls: 5, shells: 0, patch: { pearls: save.pearls + 5, ftueDone: true } satisfies Partial<Save> };
  const chapter = Number(stage.split('-')[0]);
  const finale = isFinale(stage);
  const first = !save.stars[stage];
  const pearls = first ? 20 * chapter + 10 * stars : 5 + 3 * stars;
  const shells = first ? (finale ? 10 : 2) : 0;
  const next = nextStage(stage);
  const chapterClearCount = { ...save.chapterClearCount };
  if (finale) chapterClearCount[chapter] = (chapterClearCount[chapter] ?? 0) + 1;
  return {
    pearls,
    shells,
    patch: {
      pearls: save.pearls + pearls,
      shells: save.shells + shells,
      stars: { ...save.stars, [stage]: Math.max(save.stars[stage] ?? 0, stars) },
      // Sau màn cuối không còn màn kế: giữ nguyên tiến độ.
      unlockedStage: next && stageOrder(next) > stageOrder(save.unlockedStage) ? next : save.unlockedStage,
      abyssUnlocked: save.abyssUnlocked || stage === FINAL_STAGE,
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

/** Người chơi mới mở Vực Thẳm sau màn cuối; bản lưu cũ đã mở ở 5-5 thì giữ (xem sanitize). */
export const endlessUnlocked = (save: Save) => save.abyssUnlocked;
