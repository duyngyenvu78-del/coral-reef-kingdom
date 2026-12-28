/** Chương 6–10 (màn 26–50). Mỗi màn có địa hình, tổ hợp quái và nhịp sóng riêng. Cân bằng bằng scripts/battle-sim.mjs. */
import type { EnemyKind, Level, Spawn, UnitKind, Zone, ZoneKind } from './reefTypes.ts';

const ALL: UnitKind[] = ['turtle', 'seahorse', 'lobster', 'octopus'];
const s = (kind: EnemyKind) => (count: number, every: number, after = 0): Spawn => ({ kind, count, every, after });
const c = s('crab'), t = s('stoneCrab'), w = s('swordfish'), j = s('jelly'), h = s('hermit'), m = s('hammerShark'), x = s('shard');
const mini = (kind: EnemyKind, after = 6, count = 1): Spawn => ({ kind, count, every: 9, after });
const boss = (kind: EnemyKind): Spawn => ({ kind, count: 1, every: 1, after: 0 });
const z = (kind: ZoneKind, sets: number[][], period?: number): Zone => ({ kind, sets, period });

type Extra = Partial<Level> & Pick<Level, 'hpScale'>;
const lv = (id: string, extra: Extra, waves: Spawn[][]): Level => ({
  id, units: ALL, pearls: 120, gateHp: 460, c2Chance: 0.18, shells: [], tide: 'full', counters: true, waves, ...extra,
});

export const DEEP_LEVELS: Level[] = [
  // ── Chương 6 · Miệng Thủy Nhiệt: cột khí nóng ──
  lv('6-1', { hpScale: 14.5, shells: [15, 19], tide: 'none', zones: [z('vent', [[7]], 9)] }, [
    [c(12, 1.1)], [c(10, 1.2), t(4, 2.6, 3)], [h(4, 3), w(6, 2.2, 4)], [c(14, 0.9), t(6, 2.2, 3), j(3, 4, 5)],
  ]),
  lv('6-2', { hpScale: 11.2, shells: [17], rocks: [12], lanes: [0, 1, 3, 4], tide: 'gentle', zones: [z('vent', [[5, 9], [6, 8]], 10)] }, [
    [c(12, 1)], [w(8, 1.7), c(8, 1.4, 4)], [t(6, 2.2), m(3, 3.5, 4)], [h(4, 2.8), j(4, 3, 3)], [w(10, 1.3), m(4, 3, 3), c(12, 0.9, 6)],
  ]),
  lv('6-3', { hpScale: 11.7, shells: [15], rocks: [0, 4], zones: [z('vent', [[11, 13]], 8), z('power', [[2]])] }, [
    [c(8, 1.3), mini('magmaCrab', 5)], [t(5, 2.4), x(6, 1.5, 3), c(10, 1.1, 6)], [mini('magmaCrab', 0), h(4, 3, 4), w(8, 1.6, 6)],
  ]),
  lv('6-4', { hpScale: 13.6, shells: [16, 18], rocks: [6, 8], rush: 1.25, gateHp: 440, zones: [z('vent', [[10], [14], [12]], 7)] }, [
    [w(8, 1.2)], [c(14, 0.7)], [w(10, 1), x(4, 2, 2)], [c(10, 0.8), j(5, 2.2, 2)], [m(6, 2), w(8, 1.1, 3)], [c(18, 0.55), w(10, 1, 2), m(4, 2.4, 4)],
  ]),
  lv('6-5', { hpScale: 9.5, shells: [15, 19], rocks: [1, 3], pearls: 135, gateHp: 500, zones: [z('vent', [[5, 7, 9]], 11), z('power', [[17]])] }, [
    [c(14, 0.9), x(4, 3, 4)], [t(6, 2.2), h(3, 3.5, 4)], [mini('magmaCrab', 2), w(9, 1.5)], [boss('furnace'), c(8, 3, 9), x(4, 6, 14)],
  ]),

  // ── Chương 7 · Thềm Băng Pha Lê: ô đóng băng làm chậm tốc đánh ──
  lv('7-1', { hpScale: 8.8, shells: [15], rush: 1.2, tide: 'gentle', zones: [z('ice', [[6, 7, 8], [11, 12, 13]])] }, [
    [w(9, 1.4)], [c(12, 0.9), w(6, 1.8, 3)], [w(12, 1.1), j(4, 3, 2), c(10, 0.9, 6)],
  ]),
  lv('7-2', { hpScale: 19.8, shells: [15, 19], rocks: [5, 9], zones: [z('ice', [[12], [7], [17]])] }, [
    [t(5, 3)], [h(5, 3), t(3, 4, 5)], [t(7, 2.2), j(3, 4, 4)], [h(7, 2.4), t(7, 2.4, 3), c(8, 1.6, 8)],
  ]),
  lv('7-3', { hpScale: 27.4, shells: [15], pearls: 110, zones: [z('ice', [[0, 4, 10, 14], [2, 7, 12, 17]]), z('power', [[16, 18]])] }, [
    [c(9, 1.2)], [w(6, 1.8)], [c(8, 1), h(2, 4, 2)], [j(5, 2.6), c(8, 1.1, 2)], [t(5, 2), w(6, 1.6, 3)], [c(16, 0.7), m(4, 2.6, 3), j(3, 3.5, 5)],
  ]),
  lv('7-4', { hpScale: 22.8, shells: [19], rocks: [2], lanes: [1, 2, 3], zones: [z('ice', [[10, 11], [13, 14]])] }, [
    [c(14, 0.9)], [mini('iceUrchin', 4), c(10, 1.1)], [h(4, 2.8), w(8, 1.5, 3)], [mini('iceUrchin', 0, 2), j(4, 3, 4), c(12, 0.9, 6)],
  ]),
  lv('7-5', { hpScale: 14.9, shells: [15, 19], rocks: [12], pearls: 135, gateHp: 500, tide: 'gentle', zones: [z('ice', [[5, 9], [1, 3], [11, 13]])] }, [
    [c(14, 0.9), w(4, 3, 4)], [t(6, 2.2), j(4, 3, 3)], [mini('iceUrchin', 3), h(3, 3.5)], [m(5, 2.4), w(8, 1.5, 3)], [boss('glacier'), c(8, 3, 9), w(4, 5, 14)],
  ]),

  // ── Chương 8 · Nghĩa Địa Tàu Đắm: mỏ neo khóa ô ──
  lv('8-1', { hpScale: 15.6, shells: [17], rocks: [7], zones: [z('chain', [[15, 19], [0, 4], [10, 14]])] }, [
    [c(12, 1)], [h(3, 3.5), c(10, 1.1, 3)], [w(9, 1.5), t(4, 2.8, 3)], [m(4, 2.8), j(4, 3, 3)], [mini('anchorEel', 2, 2), c(14, 0.8), h(3, 4, 6)],
  ]),
  lv('8-2', { hpScale: 14.3, shells: [15, 16, 19], rocks: [12], pearls: 140, tide: 'gentle', zones: [z('chain', [[5, 6], [8, 9]])] }, [
    [c(22, 0.55)], [c(20, 0.55), t(8, 1.4, 4)], [c(30, 0.45), w(10, 1.2, 4), x(8, 1.2, 8)],
  ]),
  lv('8-3', { hpScale: 13.2, shells: [15, 19], rocks: [12, 17], flank: true, zones: [z('chain', [[2], [7]]), z('power', [[11, 13]])] }, [
    [w(8, 1.6)], [m(5, 2.6), c(10, 1.1, 3)], [h(5, 2.6), w(8, 1.5, 4)], [m(6, 2.2), j(4, 3, 3), c(14, 0.8, 5)],
  ]),
  lv('8-4', { hpScale: 19.3, shells: [], pearls: 135, zones: [z('chain', [[0, 1, 2, 3, 4], [15, 16, 17, 18, 19], [5, 9, 10, 14]]), z('power', [[12]])] }, [
    [c(12, 1.1)], [t(5, 2.6), w(5, 2.4, 3)], [mini('anchorEel', 3), c(12, 1)], [h(5, 2.8), j(3, 4, 3)], [mini('anchorEel', 0, 2), w(8, 1.6, 4), t(5, 2.4, 6)],
  ]),
  lv('8-5', { hpScale: 12, shells: [15, 19], rocks: [6, 8], pearls: 140, gateHp: 500, zones: [z('chain', [[10], [14], [12]])] }, [
    [c(14, 0.9), h(3, 4, 4)], [mini('anchorEel', 2), w(8, 1.6)], [t(7, 2), m(3, 3.5, 4)], [boss('wreckKing'), c(8, 3, 8), h(2, 8, 14)],
  ]),

  // ── Chương 9 · Vùng Sứa Bão Từ: xung điện buộc đổi chỗ ──
  lv('9-1', { hpScale: 16.3, shells: [15], zones: [z('spark', [[6, 8], [11, 13], [7, 17]], 8)] }, [
    [j(6, 2.4)], [c(14, 0.9), j(3, 4, 3)], [w(9, 1.5), j(4, 3, 3)], [j(8, 2), t(5, 2.6, 3), c(10, 1, 6)],
  ]),
  lv('9-2', { hpScale: 16.5, rocks: [12], rush: 1.2, shells: [16], zones: [z('spark', [[0, 4], [5, 9], [10, 14], [15, 19]], 6)] }, [
    [mini('stormRay', 2), c(8, 1.2)], [w(8, 1.3)], [mini('stormRay', 0, 2), c(10, 0.9, 3)], [m(5, 2.2), j(3, 3.5, 2)], [w(10, 1.1), j(4, 2.8, 3)], [mini('stormRay', 0, 3), w(8, 1.2, 4), c(14, 0.7, 6)],
  ]),
  lv('9-3', { hpScale: 12.1, shells: [19], tide: 'gentle', zones: [z('spark', [[0, 2, 4, 6, 8], [10, 12, 14, 16, 18]], 10), z('power', [[7]])] }, [
    [t(6, 2.2), c(10, 1.2, 2)], [h(6, 2.4), j(5, 2.8, 3)], [t(8, 1.8), h(5, 2.8, 4), mini('stormRay', 10)],
  ]),
  lv('9-4', { hpScale: 14.5, shells: [19], lanes: [0, 2, 4], zones: [z('spark', [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18]], 9)] }, [
    [c(15, 0.8)], [m(4, 2.8), w(6, 2, 4)], [j(6, 2.4), h(4, 3, 3)], [c(20, 0.6), m(5, 2.4, 4), mini('stormRay', 8, 2)],
  ]),
  lv('9-5', { hpScale: 18.4, shells: [15, 19], rocks: [10, 14], pearls: 145, gateHp: 500, zones: [z('spark', [[1, 3], [16, 18], [6, 8]], 9)] }, [
    [c(14, 0.9), j(3, 4, 4)], [w(10, 1.4), t(4, 2.8, 3)], [mini('stormRay', 2, 2), j(4, 3)], [h(6, 2.4), m(4, 3, 3)], [boss('jellyEmperor'), c(8, 3, 9), j(3, 7, 14)],
  ]),

  // ── Chương 10 · Điện Ngọc Đáy Vực: dòng xoáy áp suất ──
  lv('10-1', { hpScale: 16.5, shells: [15, 19], zones: [z('whirl', [[6]], 10), z('power', [[2]])] }, [
    [c(14, 0.9)], [t(6, 2.2), w(6, 2, 3)], [h(5, 2.6), j(3, 4, 3)], [m(6, 2.4), c(10, 1.1, 3)], [t(8, 1.8), w(9, 1.4, 3), j(4, 3, 6)],
  ]),
  lv('10-2', { hpScale: 10.1, shells: [4], rocks: [2, 17], lanes: [0, 1, 3, 4], tide: 'gentle', zones: [z('whirl', [[5, 8]], 8)] }, [
    [w(10, 1.3), c(8, 1.4, 3)], [m(6, 2.2), h(4, 3, 3)], [j(6, 2.4), x(10, 1.2, 3)], [m(7, 2), w(10, 1.2, 3), h(4, 3, 6)],
  ]),
  lv('10-3', { hpScale: 14.3, rocks: [2, 7], flank: true, rush: 1.15, shells: [17], zones: [z('whirl', [[11], [12]], 9), z('power', [[0, 4]])] }, [
    [w(9, 1.2)], [c(16, 0.7)], [m(5, 2.2), w(6, 1.6, 3)], [j(5, 2.4), c(14, 0.8, 2)], [m(7, 1.9), w(10, 1.1, 3), c(12, 0.8, 8)],
  ]),
  lv('10-4', { hpScale: 16.3, shells: [16, 18], pearls: 140, zones: [z('whirl', [[0], [3], [10], [13]], 7), z('vent', [[2]], 11)] }, [
    [mini('abyssGuard', 2), c(12, 1)], [mini('abyssGuard', 0, 2), h(4, 3, 4)], [mini('abyssGuard', 0, 3), m(4, 3, 6), j(4, 3, 10)],
  ]),
  lv('10-5', { hpScale: 17.8, shells: [15, 19], pearls: 160, gateHp: 560, zones: [z('whirl', [[5], [8], [11], [12]], 11), z('power', [[17]]), z('vent', [[0, 4]], 13)] }, [
    [c(16, 0.8), w(5, 2.4, 4)], [t(7, 2), h(3, 3.5, 4)], [mini('abyssGuard', 3), j(4, 3)], [m(6, 2.2), x(8, 1.5, 3)], [mini('magmaCrab', 0), mini('iceUrchin', 4), mini('anchorEel', 8), mini('stormRay', 12)], [boss('primordial'), c(8, 3, 10), w(5, 5, 16)],
  ]),
];
