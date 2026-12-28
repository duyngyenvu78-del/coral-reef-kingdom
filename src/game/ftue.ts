/** Hướng dẫn 3 bước bằng bàn tay, không chữ. Chỉ tính bước, không vẽ gì. */
import { canMerge } from './reefEngine.ts';
import type { Battle } from './reefTypes.ts';

export type FtueStep =
  | { step: 1 }
  | { step: 2; from: number; to: number }
  | { step: 3 };

export function ftueStep(b: Battle): FtueStep {
  if (b.scripted) return { step: 1 };
  if (b.stats.merges === 0)
    for (let from = 0; from < b.cells.length; from++)
      for (let to = 0; to < b.cells.length; to++) if (canMerge(b, from, to)) return { step: 2, from, to };
  return { step: 3 };
}
