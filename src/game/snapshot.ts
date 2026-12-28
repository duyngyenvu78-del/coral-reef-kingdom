/** Lưu và khôi phục trận đang dở. Dữ liệu hỏng hoặc khác phiên bản thì bỏ, không làm sập game. */
import { synergiesOf } from './reefBlessings.ts';
import { attachRng, createBattle } from './reefEngine.ts';
import { levelById } from './reefWaves.ts';
import { CELLS, type Battle } from './reefTypes.ts';

export interface ActiveBattle {
  version: 1;
  stageId: string;
  waveIndex: number;
  grid: Battle['cells'];
  pearlsInBattle: number;
  summonCount: number;
  gateHp: number;
  gateMaxHp: number;
  blessings: Battle['blessings'];
  activeSynergies: string[];
  scepterCharge: number;
  tideState: Battle['tide'];
  rngSeed: number;
  rngState: number;
  rest: Pick<Battle, 'phase' | 'offers' | 'enemies' | 'projectiles' | 'queue' | 'time' | 'waveTime' | 'gateShield' | 'nextId' | 'hpScale' | 'seen' | 'pulseIn' | 'stats' | 'whaled' | 'paid' | 'rerolled' | 'roster'>;
}

/** Chỉ lưu trận đã có gì đáng giữ và chưa kết thúc. */
export const worthSaving = (b: Battle) => b.phase !== 'won' && b.phase !== 'lost' && (b.wave > 0 || b.stats.summons > 0 || b.charge > 0);

export function snapshot(b: Battle): ActiveBattle {
  const { phase, offers, enemies, projectiles, queue, time, waveTime, gateShield, nextId, hpScale, seen, pulseIn, stats, whaled, paid, rerolled, roster } = b;
  // Sao chép sâu: bản lưu không được đổi theo trận đang chạy.
  return JSON.parse(JSON.stringify({
    version: 1,
    stageId: b.level.id,
    waveIndex: b.wave,
    grid: b.cells,
    pearlsInBattle: b.pearls,
    summonCount: stats.summons,
    gateHp: b.gateHp,
    gateMaxHp: b.level.gateHp,
    blessings: b.blessings,
    activeSynergies: synergiesOf(b.blessings),
    scepterCharge: b.charge,
    tideState: b.tide,
    rngSeed: b.seed,
    rngState: b.rngState,
    rest: { phase, offers, enemies, projectiles, queue, time, waveTime, gateShield, nextId, hpScale, seen, pulseIn, stats, whaled, paid, rerolled, roster },
  } satisfies ActiveBattle));
}

export function isActiveBattle(v: unknown): v is ActiveBattle {
  const s = v as ActiveBattle;
  const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return (
    !!s && s.version === 1 && typeof s.stageId === 'string' && !!levelById(s.stageId) &&
    Array.isArray(s.grid) && s.grid.length === CELLS && s.grid.every((c) => c && typeof c.type === 'string') &&
    [s.waveIndex, s.pearlsInBattle, s.gateHp, s.scepterCharge, s.rngSeed, s.rngState].every(num) &&
    Array.isArray(s.blessings) && !!s.rest && Array.isArray(s.rest.enemies) && Array.isArray(s.rest.queue) && !!s.rest.stats
  );
}

export function restore(saved: ActiveBattle): Battle | null {
  if (!isActiveBattle(saved)) return null;
  const level = levelById(saved.stageId)!;
  const copy = JSON.parse(JSON.stringify(saved)) as ActiveBattle;
  const b = createBattle(level, copy.rngSeed);
  Object.assign(b, copy.rest, {
    cells: copy.grid,
    wave: copy.waveIndex,
    pearls: copy.pearlsInBattle,
    gateHp: copy.gateHp,
    blessings: copy.blessings,
    charge: copy.scepterCharge,
    tide: copy.tideState,
    rngState: copy.rngState,
    events: [],
    scripted: null,
  });
  attachRng(b);
  return b;
}
