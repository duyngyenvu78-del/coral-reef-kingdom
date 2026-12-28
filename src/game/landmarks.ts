/** Công trình Vương Quốc: công trình thứ n phục hồi khi thắng chương n. Không lưu riêng, suy ra từ bản lưu. */
export const BUILDINGS = ['lighthouse', 'anemoneGarden', 'conchMonument', 'triumphArch', 'palace', 'ventForge', 'iceSpire', 'wreckMemorial', 'stormBeacon', 'jadeShrine'] as const;
export type BuildingId = (typeof BUILDINGS)[number];

export const restoredOf = (chapterClearCount: Record<string, number>, stars: Record<string, number>): boolean[] =>
  BUILDINGS.map((_, i) => (chapterClearCount[i + 1] ?? 0) > 0 || !!stars[`${i + 1}-5`]);
