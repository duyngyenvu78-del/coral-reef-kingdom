/** Lõi mô phỏng trận đấu: cùng một mã chạy trong game và trong scripts/battle-sim.mjs. */
import { mulberry } from './random.ts';
import { BLESSING, offerBlessings, synergiesOf } from './reefBlessings.ts';
import {
  CELLS, COLS, GATE_Y, MAX_TIER, ROWS, SPAWN_Y,
  type Battle, type BlessingId, type Boost, type Enemy, type EnemyKind, type Level, type SkillId, type Tier, type Unit, type UnitKind, type Zone, type ZoneKind,
} from './reefTypes.ts';
import { ARMOR_FACTOR, AURA_HASTE, BOSS_ARMOR, BOSS_SHELL, BOSS_SHIELD_REGEN, CANNON_BOSS, ENEMY_SPECS, HEAL_SHARE, LOBSTER_BREAK, PLATE_FACTOR, TIER_POWER, UNIT_SPECS } from './reefUnits.ts';
import { endlessScale, waveSpawns } from './reefWaves.ts';
import { upgradeFactor, type ItemId } from './shopCatalog.ts';

export const BASE_COST = 10;
const COST_STEP = 0.7;
const TIDE_PERIOD = 16;

/** Gắn RNG có trạng thái lưu được vào trận. */
export function attachRng(b: Battle) {
  b.rng = () => {
    const [value, next] = mulberry(b.rngState);
    b.rngState = next;
    return value;
  };
}

export const cellCenter = (i: number) => ({ x: (i % COLS) + 0.5, y: Math.floor(i / COLS) + 0.5 });
export const maxHpOf = (b: Battle, u: Pick<Unit, 'kind' | 'tier'>) =>
  Math.round(UNIT_SPECS[u.kind].hp * TIER_POWER[u.tier] * upgradeFactor(b.boost.levels[u.kind]) * (1 + 0.25 * count(b, 'coralArmor')));
const count = (b: Battle, id: BlessingId) => b.blessings.filter((x) => x === id).length;
const has = (b: Battle, id: BlessingId) => b.blessings.includes(id);

function makeUnit(b: Battle, kind: UnitKind, tier: Tier): Unit {
  const unit: Unit = { id: b.nextId++, kind, tier, hp: 0, cooldown: 0.3, stun: 0, down: false, attackedAt: -9, bornAt: b.time };
  unit.hp = maxHpOf(b, unit);
  b.stats.maxTier = Math.max(b.stats.maxTier, tier);
  return unit;
}

/** Ô trống đầu tiên cho hướng dẫn: hai Rùa đứng cạnh nhau ở hàng 2. */
const FTUE_PARTNER = 1 * COLS + 2;
const FTUE_DROP = 1 * COLS + 1;

const NO_BOOST: Boost = { levels: {}, pearlSack: false, quickStaff: false };

export function createBattle(level: Level, seed = 1, ftue = false, boost: Boost = NO_BOOST, roster: UnitKind[] | null = null): Battle {
  const b: Battle = {
    level,
    phase: 'prep',
    cells: Array.from({ length: CELLS }, (_, i) => ({
      type: level.shells.includes(i) ? 'shell_econ' : level.rocks?.includes(i) ? 'rock' : 'normal',
      unit: null,
      ink: 0,
    })),
    enemies: [],
    projectiles: [],
    queue: [],
    events: [],
    wave: 0,
    time: 0,
    waveTime: 0,
    pearls: level.pearls,
    gateHp: level.gateHp,
    gateShield: 0,
    charge: 0,
    blessings: [],
    offers: [],
    tide: 'none',
    stats: { earned: level.pearls, spent: 0, summons: 0, smart: 0, merges: 0, skills: 0, maxTier: 0 },
    seed: seed >>> 0,
    rngState: seed >>> 0,
    rng: () => 0,
    nextId: 1,
    hpScale: level.endless ? endlessScale(0) : level.hpScale,
    seen: [],
    pulseIn: 10,
    scripted: null,
    boost,
    whaled: false,
    rerolled: -1,
    paid: 0,
    roster: roster && [...roster],
  };
  attachRng(b);
  if (ftue) {
    b.cells[FTUE_PARTNER].unit = makeUnit(b, 'turtle', 1);
    b.scripted = { kind: 'turtle', cell: FTUE_DROP };
  }
  b.tide = tideAt(b);
  return b;
}

function tideAt(b: Battle) {
  if (b.level.tide === 'none') return 'none';
  const step = b.level.tide === 'gentle' ? b.wave : Math.floor(b.time / TIDE_PERIOD);
  return step % 2 === 0 ? 'high' : 'low';
}

/** Quân được triệu hồi trong trận này. */
export const unitsOf = (b: Battle) => b.roster ?? b.level.units;
const HIGH_TIDE: UnitKind[] = ['octopus', 'seahorse', 'starfish', 'lionfish', 'nautilus'];
const LOW_TIDE: UnitKind[] = ['turtle', 'lobster', 'anemone', 'puffer', 'mantis'];

const tideBonus = (b: Battle, kind: UnitKind) => {
  const amount = (b.level.tide === 'gentle' ? 0.1 : 0.2) * (has(b, 'tideCall') ? 2 : 1);
  const favoured = b.tide === 'high' ? HIGH_TIDE.includes(kind) : b.tide === 'low' && LOW_TIDE.includes(kind);
  return favoured ? amount : 0;
};

export const summonCost = (b: Battle) => Math.round(BASE_COST + b.stats.summons * COST_STEP);
export const sellValue = (tier: Tier) => Math.round(BASE_COST * 2 ** (tier - 1) * 0.6);
export const freeCells = (b: Battle) => b.cells.flatMap((c, i) => (c.type === 'normal' && !c.unit && !chained(b, i) ? [i] : []));

/** Ô đang chịu tác dụng của một vùng. spark/whirl đổi theo từng nhịp, còn lại theo đợt sóng. */
export function zoneCells(b: Battle, z: Zone): number[] {
  const moving = z.kind === 'spark' || z.kind === 'whirl';
  const beat = moving && b.phase === 'battle' ? Math.floor(b.waveTime / z.period!) : 0;
  return z.sets[(b.wave + beat) % z.sets.length];
}
export const inZone = (b: Battle, i: number, kind: ZoneKind) => !!b.level.zones?.some((z) => z.kind === kind && zoneCells(b, z).includes(i));
/** Ô bị neo: không triệu hồi, kéo đi hay bán được. */
export const chained = (b: Battle, i: number) => inZone(b, i, 'chain');
export const POWER_BONUS = 1.35;
export const CHAIN_BONUS = 1.25;
/** Tốc đánh trên băng; Rùa lạnh chậm hơn. */
const iceSpeed = (kind: UnitKind) => (kind === 'puffer' ? 1 : kind === 'turtle' ? 0.85 : 0.6);

export function canMerge(b: Battle, from: number, to: number) {
  const a = b.cells[from]?.unit;
  const c = b.cells[to]?.unit;
  return from !== to && !!a && !!c && a.kind === c.kind && a.tier === c.tier && a.tier < MAX_TIER;
}

/** Mọi ô nằm trong ít nhất một cặp ghép được. */
export const mergeableCells = (b: Battle) => b.cells.flatMap((_, i) => (b.cells.some((__, j) => canMerge(b, i, j)) ? [i] : []));

const pick = <T>(b: Battle, list: T[]) => list[Math.floor(b.rng() * list.length)];

/** Bảo hiểm RNG: bàn chật hoặc dồn nhiều bản sao C1 thì ưu tiên loại đang lẻ cặp. */
function pickKind(b: Battle, free: number): UnitKind {
  const units = unitsOf(b);
  // Màn giáp dày: đã gọi 6 lần mà chưa hề có quân khắc chế thì gần như chắc ra quân đó.
  if (b.level.counters && b.stats.summons >= 6) {
    const missing = (['lobster', 'octopus', 'mantis'] as const).filter((k) => units.includes(k) && !b.seen.includes(k));
    if (missing.length && b.rng() < 0.85) {
      b.stats.smart++;
      return missing[0];
    }
  }
  const ones = new Map(units.map((k) => [k, b.cells.filter((c) => c.unit?.kind === k && c.unit.tier === 1).length]));
  const stacked = [...ones.values()].some((n) => n >= 3);
  if (free > 3 && !stacked) return pick(b, units);
  b.stats.smart++;
  const odd = units.filter((k) => ones.get(k)! % 2 === 1 && ones.get(k)! < 3);
  if (odd.length) return pick(b, odd);
  const present = units.filter((k) => ones.get(k)! > 0);
  if (free <= 3 && present.length) return pick(b, present);
  const rare = units.filter((k) => ones.get(k)! < 3);
  return pick(b, rare.length ? rare : units);
}

export function summon(b: Battle): boolean {
  if (b.phase !== 'prep' && b.phase !== 'battle') return false;
  const free = freeCells(b);
  if (!free.length) {
    b.events.push({ type: 'full' });
    return false;
  }
  const cost = summonCost(b);
  if (b.pearls < cost) {
    b.events.push({ type: 'poor' });
    return false;
  }
  const script = b.scripted && free.includes(b.scripted.cell) ? b.scripted : null;
  b.scripted = null;
  const cell = script?.cell ?? pick(b, free);
  const kind = script?.kind ?? pickKind(b, free.length);
  const tier: Tier = !script && b.rng() < b.level.c2Chance ? 2 : 1;
  b.pearls -= cost;
  b.stats.spent += cost;
  b.stats.summons++;
  b.cells[cell].unit = makeUnit(b, kind, tier);
  if (!b.seen.includes(kind)) b.seen.push(kind);
  b.events.push({ type: 'summon', cell });
  return true;
}

function gainCharge(b: Battle, amount: number) {
  if (b.charge >= 100) return;
  b.charge = Math.min(100, b.charge + amount * (has(b, 'fastCharge') ? 1.5 : 1));
  if (b.charge >= 100) b.events.push({ type: 'charged' });
}

/** Kéo-thả / chạm-chạm: ghép, hoán đổi hoặc dời ô. */
export function drop(b: Battle, from: number, to: number): 'merged' | 'swapped' | 'none' {
  if (b.phase !== 'prep' && b.phase !== 'battle') return 'none';
  const a = b.cells[from];
  const c = b.cells[to];
  if (!a?.unit || !c || from === to || c.type !== 'normal' || a.ink > 0 || c.ink > 0 || chained(b, from) || chained(b, to)) return 'none';
  if (canMerge(b, from, to)) {
    const tier = (c.unit!.tier + 1) as Tier;
    c.unit = makeUnit(b, c.unit!.kind, tier);
    a.unit = null;
    b.stats.merges++;
    gainCharge(b, (25 + tier * 2) * (b.boost.quickStaff ? 1.15 : 1));
    b.events.push({ type: 'merge', cell: to, tier });
    return 'merged';
  }
  [a.unit, c.unit] = [c.unit, a.unit];
  b.events.push({ type: 'swap' });
  return 'swapped';
}

/** Lau vết mực bằng cách chạm hoặc vuốt. */
export function wipe(b: Battle, i: number): boolean {
  if (!b.cells[i] || b.cells[i].ink <= 0) return false;
  b.cells[i].ink = 0;
  b.events.push({ type: 'wipe', cell: i });
  return true;
}

/** Vỏ Sò Thu Hồi: bán quân hoặc dọn Vỏ Sò Ngọc để lấy chỗ. */
export function sell(b: Battle, i: number): boolean {
  if (b.phase !== 'prep' && b.phase !== 'battle') return false;
  const cell = b.cells[i];
  if (cell?.ink > 0 || chained(b, i)) return false;
  let pearls: number;
  if (cell?.unit) {
    pearls = sellValue(cell.unit.tier);
    cell.unit = null;
  } else if (cell?.type === 'shell_econ') {
    pearls = sellValue(1);
    cell.type = 'normal';
  } else return false;
  b.pearls += pearls;
  b.events.push({ type: 'sell', cell: i, pearls });
  return true;
}

export function startWave(b: Battle) {
  if (b.phase !== 'prep') return;
  b.queue = [];
  b.hpScale = b.level.endless ? endlessScale(b.wave) : b.level.hpScale;
  for (const group of waveSpawns(b.level, b.wave, b.seed))
    for (let i = 0; i < group.count; i++) b.queue.push({ at: (group.after ?? 0) + i * group.every, kind: group.kind });
  b.queue.sort((x, y) => x.at - y.at);
  b.waveTime = 0;
  b.pulseIn = 10;
  b.phase = 'battle';
  b.scripted = null;
  b.tide = tideAt(b);
  b.events.push({ type: 'waveStart' });
}

/** Đợt này có đi hai sườn không (Vực Thẳm xen kẽ từ sóng 6). */
export const flanking = (b: Battle) => !!b.level.flank || (!!b.level.endless && b.wave >= 5 && b.wave % 2 === 1);

function spawnColumn(b: Battle) {
  if (b.level.lanes) return b.level.lanes[Math.floor(b.rng() * b.level.lanes.length)];
  if (!flanking(b)) return Math.floor(b.rng() * COLS);
  // Luân phiên trái/phải để hai hành lang cùng có quái.
  return (b.nextId % 2 ? 0 : COLS - 2) + Math.floor(b.rng() * 2);
}

function spawn(b: Battle, kind: EnemyKind, x?: number, y = SPAWN_Y) {
  const spec = ENEMY_SPECS[kind];
  // Boss biến dị ở Vực Thẳm nhẹ máu hơn để mốc 5 sóng không thành bức tường.
  const hp = Math.round(spec.hp * b.hpScale * (spec.boss && b.level.endless ? 0.45 : 1));
  const plate = spec.plate ? Math.round(hp * spec.plate) : 0;
  b.enemies.push({
    id: b.nextId++, kind,
    x: x ?? (spec.boss ? 2.5 : spawnColumn(b) + 0.5),
    y, hp, maxHp: hp, cooldown: 0.5, slow: 0, slowPower: 0, freeze: 0, age: 0,
    special: spec.boss ? 7 : 2.5,
    shield: plate,
    maxShield: plate,
    hitAt: -9, attackedAt: -9, leaked: false,
    thaw: 0,
    phase: 1,
    mutant: !!b.level.endless && !!spec.boss,
    guard: 0,
  });
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function applySlow(e: Enemy, power: number, time: number) {
  e.slow = Math.max(e.slow, time);
  e.slowPower = Math.max(ENEMY_SPECS[e.kind].boss ? power * 0.5 : power, e.slowPower);
}

/** Đang còn giáp đá (quái thường) hoặc giáp pha 1 (Boss 5-5). */
export const isArmored = (e: Enemy) => ENEMY_SPECS[e.kind].armored && !e.cracked && !(e.kind === 'ancient' && e.phase === 2);

/** Vực Thẳm càng sâu, quái càng khó bị đẩy lùi, đóng băng và hút (tránh giam cầm vô hạn). */
/** Boss và Mini-Boss không bị đẩy; ở Chương 6–10 quái sống quá 30 giây cũng trơ, để trận không đứng mãi. */
const pushable = (b: Battle, e: Enemy) => !ENEMY_SPECS[e.kind].boss && !ENEMY_SPECS[e.kind].heavy && !(b.level.zones && e.age > 30);
const control = (b: Battle) => (b.level.endless ? 1 / (1 + 0.18 * b.wave) : 1);
/** Chiêu toàn sân mạnh theo máu quái, nhưng có trần để không quét sạch Vực Thẳm. */
const skillScale = (b: Battle) => (b.level.endless ? Math.min(b.hpScale, 14) : b.hpScale);
const freeze = (b: Battle, e: Enemy, time: number) => {
  // Vừa rã băng thì miễn đóng băng một lúc, không thì nhiều quân cùng đánh sẽ giam quái mãi.
  if (ENEMY_SPECS[e.kind].boss || e.age < e.thaw) return;
  e.freeze = time * control(b);
  e.thaw = e.age + e.freeze + 1.2;
};

/** Gây sát thương có tính giáp, lớp giáp riêng và chí mạng. */
function hurt(b: Battle, e: Enemy, amount: number, source: UnitKind | 'skill') {
  if (e.hp <= 0 || e.guard > 0) return;
  const spec = ENEMY_SPECS[e.kind];
  const lobster = source === 'lobster';
  // Tôm Tít: đấm xuyên giáp đá và bào lớp giáp riêng, khoẻ nhưng kém Tôm Hùm.
  const mantis = source === 'mantis';
  const breaker = has(b, 'armorHammer') ? 1.5 : 1;
  let value = amount;
  let heavy = false;
  if (e.kind === 'emperor') {
    // Mai nứt khi dính mực: mọi đòn đánh đủ lực; còn mai thì đòn thường còn 40%.
    heavy = e.slow > 0;
    if (!heavy) value *= mantis ? 0.8 : Math.min(1, BOSS_SHELL * (lobster ? 1 : breaker));
    if (lobster) value *= LOBSTER_BREAK;
  } else if (isArmored(e)) {
    if (lobster) {
      value *= LOBSTER_BREAK;
      b.events.push({ type: 'armorBreak', x: e.x, y: e.y });
    } else value *= mantis ? 1.25 : (spec.boss ? BOSS_ARMOR : ARMOR_FACTOR) * breaker;
  } else if ((e.kind === 'hermit' || e.kind === 'octoLord') && e.shield > 0) {
    if (lobster) {
      value *= LOBSTER_BREAK;
      b.events.push({ type: 'armorBreak', x: e.x, y: e.y });
    } else value *= mantis ? 1 : PLATE_FACTOR * breaker;
  }
  const crit = has(b, 'waveCrit') && b.rng() < 0.2;
  if (crit) value *= 2;
  value = Math.max(1, Math.round(value));
  if (e.shield > 0) {
    // Đấm của Tôm Tít bào giáp nhanh gấp rưỡi.
    const bite = mantis ? 1.5 : 1;
    const absorbed = Math.min(e.shield, Math.round(value * bite));
    e.shield -= absorbed;
    value = Math.max(0, value - Math.round(absorbed / bite));
    b.events.push({ type: 'damage', x: e.x, y: e.y, amount: absorbed, crit: crit || heavy });
    if (e.shield <= 0 && e.kind !== 'emperor') b.events.push({ type: 'shellBreak', x: e.x, y: e.y });
  }
  e.hitAt = b.time;
  if (value <= 0) return;
  e.hp -= value;
  b.events.push({ type: 'damage', x: e.x, y: e.y, amount: value, crit: crit || heavy });
  checkPhase(b, e);
}

/** Boss 5-5 (và Boss biến dị) sang pha 2 khi dưới nửa máu. */
function checkPhase(b: Battle, e: Enemy) {
  const spec = ENEMY_SPECS[e.kind];
  if (spec.boss && (e.kind === 'ancient' || spec.phases || e.mutant) && e.phase === 1 && e.hp > 0 && e.hp < e.maxHp * 0.5) {
    e.phase = 2;
    e.guard = 1.5;
    e.freeze = 1.5;
    e.special = 3;
    if (e.kind === 'ancient') e.shield = 0;
    if (e.kind === 'primordial') e.shield = e.maxShield;
    if (e.kind === 'furnace') for (const side of [-1.5, 1.5]) spawn(b, 'magmaCrab', clampX(e.x + side), Math.max(SPAWN_Y, e.y - 0.6));
    b.events.push({ type: 'phase', x: e.x, y: e.y });
  }
}

function attack(b: Battle, i: number, u: Unit): boolean {
  const spec = UNIT_SPECS[u.kind];
  const power = TIER_POWER[u.tier];
  const { x, y } = cellCenter(i);
  const boost = (inZone(b, i, 'power') ? POWER_BONUS : 1) * (chained(b, i) ? CHAIN_BONUS : 1);
  const damage = spec.damage * power * upgradeFactor(b.boost.levels[u.kind]) * boost;
  const tide = tideBonus(b, u.kind);
  const synergies = synergiesOf(b.blessings);

  const foes = (cx: number, cy: number, reach: number) => b.enemies.filter((e) => e.hp > 0 && dist(e.x, e.y, cx, cy) <= reach + ENEMY_SPECS[e.kind].size);

  // Cấp cao đánh rộng hơn: từ C3 tia Cá Ngựa và cú húc của Rùa lan sang cột bên.
  const grow = u.tier - 1;
  if (u.kind === 'anemone') {
    const reach = 1.5 + (u.tier >= 4 ? 0.8 : 0);
    // Đợt kéo quá 45 giây thì phép hồi cạn dần, để trận không đứng mãi.
    const fresh = Math.min(1, Math.max(0, (75 - b.waveTime) / 30));
    const share = (HEAL_SHARE + 0.02 * grow) * upgradeFactor(b.boost.levels.anemone) * boost * fresh;
    const hurtAllies = b.cells.flatMap((c, j) => {
      const p = cellCenter(j);
      return c.unit && !c.unit.down && dist(p.x, p.y, x, y) <= reach && fresh > 0 && c.unit.hp < maxHpOf(b, c.unit) ? [j] : [];
    });
    for (const j of hurtAllies) {
      const ally = b.cells[j].unit!;
      const max = maxHpOf(b, ally);
      ally.hp = Math.min(max, ally.hp + max * share);
    }
    if (hurtAllies.length) b.events.push({ type: 'heal', cells: hurtAllies });
    const near = foes(x, y, spec.range + grow * 0.2).sort((a, c) => c.y - a.y).slice(0, 2 + (u.tier >= 3 ? 1 : 0));
    for (const e of near) {
      hurt(b, e, damage, u.kind);
      b.events.push({ type: 'bump', x: e.x, y: e.y });
    }
    return !!(hurtAllies.length || near.length);
  }

  if (u.kind === 'seahorse') {
    const reach = 0.3 + grow * 0.28;
    // Đá Ngầm cùng cột chắn tia.
    let toY = SPAWN_Y;
    for (let row = Math.floor(i / COLS) - 1; row >= 0; row--)
      if (b.cells[row * COLS + (i % COLS)].type === 'rock') {
        toY = row + 1;
        break;
      }
    const open = b.enemies.filter((e) => e.hp > 0 && e.y < y + 0.8 && e.y > toY - 0.2);
    const targets = open.filter((e) => Math.abs(e.x - x) <= reach + ENEMY_SPECS[e.kind].size);
    if (!targets.length) return false;
    if (has(b, 'forkRay'))
      for (const e of open)
        if (!targets.includes(e) && Math.abs(e.x - x) <= reach + 1 + ENEMY_SPECS[e.kind].size) {
          hurt(b, e, damage * 0.5, u.kind);
          b.events.push({ type: 'bounce', x, y: e.y, x1: e.x, y1: e.y });
        }
    const frost = synergies.includes('frostRay');
    for (const e of targets) {
      hurt(b, e, damage, u.kind);
      if (frost) {
        applySlow(e, 0.4, 2);
        freeze(b, e, 0.35);
      }
    }
    b.events.push({ type: 'beam', x, y, toY, frost, tier: u.tier });
    if (has(b, 'bounceRay')) {
      const from = targets.reduce((a, c) => (c.y > a.y ? c : a));
      const next = b.enemies.find((e) => e.hp > 0 && !targets.includes(e) && dist(e.x, e.y, from.x, from.y) < 1.8);
      if (next) {
        b.events.push({ type: 'bounce', x: from.x, y: from.y, x1: next.x, y1: next.y });
        hurt(b, next, damage * 0.7, u.kind);
      }
    }
    return true;
  }

  const range = (spec.range + grow * 0.2) * (u.kind === 'octopus' ? 1 + tide : 1);
  let target: Enemy | null = null;
  for (const e of b.enemies)
    if (e.hp > 0 && dist(e.x, e.y, x, y) <= range + ENEMY_SPECS[e.kind].size && (!target || e.y > target.y)) target = e;
  if (u.kind === 'nautilus') {
    // Pháo vòng cung: ưu tiên Boss, bay qua Đá Ngầm.
    target = b.enemies.find((e) => e.hp > 0 && ENEMY_SPECS[e.kind].boss && e.y > SPAWN_Y + 0.3) ?? target;
  }
  if (!target) return false;

  if (u.kind === 'nautilus') {
    const radius = 0.8 + grow * 0.18;
    const duration = 0.35 + dist(x, y, target.x, target.y) * 0.05;
    b.projectiles.push({ x0: x, y0: y - 0.4, x1: target.x, y1: target.y + ENEMY_SPECS[target.kind].speed * duration * 0.5, t: 0, duration, damage, radius, tier: u.tier, kind: 'shell' });
    b.events.push({ type: 'shot' });
    return true;
  }

  if (u.kind === 'starfish') {
    const hit = [target];
    const jumps = u.tier >= 4 ? 4 : 3;
    const frost = synergies.includes('frostRay');
    let from: Enemy = target;
    b.events.push({ type: 'bounce', x, y, x1: target.x, y1: target.y });
    hurt(b, target, damage, u.kind);
    while (hit.length < jumps) {
      const next = foes(from.x, from.y, 1.9 + grow * 0.15).find((e) => !hit.includes(e));
      if (!next) break;
      b.events.push({ type: 'bounce', x: from.x, y: from.y, x1: next.x, y1: next.y });
      hurt(b, next, damage * (1 - 0.2 * hit.length), u.kind);
      hit.push((from = next));
    }
    if (frost) for (const e of hit) applySlow(e, 0.4, 1.5);
    return true;
  }

  if (u.kind === 'puffer') {
    const radius = spec.range + grow * 0.2;
    for (const e of foes(x, y, radius)) {
      hurt(b, e, damage, u.kind);
      applySlow(e, has(b, 'frostBubble') ? 0.5 : 0.35, 1.6);
    }
    b.events.push({ type: 'spikes', x, y, radius });
    return true;
  }

  if (u.kind === 'mantis') {
    target.shred = 2.5;
    hurt(b, target, damage, u.kind);
    b.events.push({ type: 'jab', x: target.x, y: target.y });
    return true;
  }

  if (u.kind === 'lionfish') {
    hurt(b, target, damage, u.kind);
    b.events.push({ type: 'bounce', x, y, x1: target.x, y1: target.y });
    return true;
  }

  if (u.kind === 'octopus') {
    const storm = synergies.includes('inkStorm') && b.tide === 'high' ? 1.25 : 1;
    const radius = (0.65 + grow * 0.18) * (has(b, 'wideInk') ? 1.35 : 1) * storm;
    const duration = 0.25 + dist(x, y, target.x, target.y) * 0.06;
    b.projectiles.push({ x0: x, y0: y - 0.3, x1: target.x, y1: target.y + ENEMY_SPECS[target.kind].speed * duration * 0.5, t: 0, duration, damage, radius, tier: u.tier });
    b.events.push({ type: 'shot' });
    return true;
  }

  if (u.kind === 'lobster') {
    const quake = has(b, 'quakeHammer');
    const radius = 0.55 + grow * 0.2 + (quake ? 0.4 : 0);
    for (const e of b.enemies)
      if (e === target || dist(e.x, e.y, target.x, target.y) <= radius) {
        hurt(b, e, e === target ? damage : damage * 0.5, u.kind);
        if (quake) freeze(b, e, 0.4);
      }
    b.events.push({ type: 'smash', x: target.x, y: target.y, radius, armored: isArmored(target) || target.shield > 0 });
    if (synergies.includes('thunderHammer')) {
      const t = target;
      for (const e of b.enemies.filter((e) => e !== t && e.hp > 0 && dist(e.x, e.y, t.x, t.y) < 2.2).slice(0, 2)) {
        b.events.push({ type: 'bolt', x: t.x, y: t.y, x1: e.x, y1: e.y });
        hurt(b, e, damage * 0.6, u.kind);
      }
    }
    return true;
  }

  // Rùa: húc đẩy lùi.
  if (grow >= 2) {
    const t = target;
    for (const e of b.enemies) if (e !== t && e.hp > 0 && dist(e.x, e.y, t.x, t.y) <= 0.4 * grow) hurt(b, e, damage * 0.7, u.kind);
  }
  hurt(b, target, damage, u.kind);
  if (pushable(b, target)) target.y = Math.max(SPAWN_Y, target.y - 0.22 * control(b) * (1 + tide) * (isArmored(target) ? 0.5 : 1));
  if (has(b, 'frostBubble')) applySlow(target, 0.3, 1.5);
  b.events.push({ type: 'bump', x: target.x, y: target.y });
  return true;
}

/** Có Cá Mao Tiên còn sức ở ô kề (hoặc chính ô này). Từ C4 toả rộng hai ô. Không cộng dồn. */
export function auraOf(b: Battle, i: number) {
  let best = 0;
  b.cells.forEach((c, j) => {
    const u = c.unit;
    if (!u || u.kind !== 'lionfish' || u.down) return;
    const reach = u.tier >= 4 ? 2 : 1;
    if (Math.abs((j % COLS) - (i % COLS)) <= reach && Math.abs(Math.floor(j / COLS) - Math.floor(i / COLS)) <= reach)
      best = Math.max(best, (AURA_HASTE + 0.03 * (u.tier - 1)) * upgradeFactor(b.boost.levels.lionfish));
  });
  return best;
}

function blocker(b: Battle, e: Enemy): number {
  const half = ENEMY_SPECS[e.kind].boss ? 1 : 0;
  const column = Math.floor(e.x);
  for (let row = 0; row < ROWS; row++) {
    const y = row + 0.5;
    if (e.y > y - 0.2 || e.y < y - 0.75) continue;
    for (let c = column - half; c <= column + half; c++) {
      const unit = c >= 0 && c < COLS ? b.cells[row * COLS + c].unit : null;
      if (unit && !unit.down) return row * COLS + c;
    }
  }
  return -1;
}

function damageGate(b: Battle, e: Enemy, amount: number) {
  const absorbed = Math.min(b.gateShield, amount);
  b.gateShield -= absorbed;
  b.gateHp = Math.max(0, b.gateHp - Math.round(amount - absorbed));
  b.events.push({ type: 'gateHit', x: e.x });
}

function stunAround(b: Battle, x: number, y: number, radius: number, seconds: number) {
  let hit = false;
  b.cells.forEach((c, i) => {
    const p = cellCenter(i);
    if (c.unit && !c.unit.down && dist(p.x, p.y, x, y) <= radius) {
      c.unit.stun = seconds;
      hit = true;
    }
  });
  return hit;
}

const clampX = (x: number) => Math.min(COLS - 0.5, Math.max(0.5, x));

/** Phun mực lên 2–3 ô, ưu tiên ô đang có quân. */
function sprayInk(b: Battle, e: Enemy) {
  const open = b.cells.flatMap((c, i) => (c.type !== 'rock' && c.ink <= 0 ? [i] : []));
  const busy = open.filter((i) => b.cells[i].unit);
  const cells: number[] = [];
  const count = 2 + Math.floor(b.rng() * 2);
  while (cells.length < count && (busy.length || open.length)) {
    const pool = busy.length ? busy : open;
    const [i] = pool.splice(Math.floor(b.rng() * pool.length), 1);
    if (cells.includes(i)) continue;
    cells.push(i);
    b.cells[i].ink = 6;
  }
  if (cells.length) b.events.push({ type: 'inkSpray', cells, x: e.x, y: e.y });
}

function bossSkills(b: Battle, e: Enemy, dt: number) {
  // Bạch Tuộc làm chậm thì Trùm Mực phun thưa hẳn.
  e.special -= dt * (e.kind === 'octoLord' && e.slow > 0 ? 0.5 : 1);
  if (e.kind === 'emperor' && !e.slow && !e.shred) e.shield = Math.min(e.maxShield, e.shield + e.maxShield * BOSS_SHIELD_REGEN * dt);
  if (e.special > 0) return;
  const two = e.phase === 2;
  if (e.kind === 'furnace') {
    e.special = two ? 6 : 8;
    for (const side of [-1, 1]) spawn(b, 'shard', clampX(e.x + side), Math.min(2.5, e.y + 0.7));
    // Nạp lại giáp nhiệt.
    if (!e.shred) e.shield = Math.min(e.maxShield, e.shield + e.maxShield * 0.3);
  } else if (e.kind === 'glacier') {
    e.special = 7;
    const first = Math.floor(b.rng() * COLS);
    const columns = two ? [first, (first + 2) % COLS] : [first];
    const cells = b.cells.flatMap((c, i) => (c.unit && !c.unit.down && columns.includes(i % COLS) ? [i] : []));
    for (const i of cells) b.cells[i].unit!.stun = 2;
    if (cells.length) b.events.push({ type: 'hazard', kind: 'ice', cells });
    spawn(b, 'crablet', clampX(e.x + (two ? 1.5 : -1.5)), e.y);
  } else if (e.kind === 'wreckKing') {
    e.special = two ? 7 : 9;
    sprayInk(b, e);
    if (two) spawn(b, 'hermit', clampX(e.x + (b.rng() < 0.5 ? -1.6 : 1.6)), Math.max(SPAWN_Y, e.y - 0.5));
  } else if (e.kind === 'jellyEmperor') {
    e.special = two ? 6 : 8;
    if (stunAround(b, e.x, e.y, 2.4, 1.4)) b.events.push({ type: 'stunWave', x: e.x, y: e.y });
    if (two) e.x = e.x >= 2.5 ? 1.5 : 3.5;
    spawn(b, two ? 'crablet' : 'jelly', clampX(e.x + (e.x > 2.5 ? -2 : 2)), Math.max(SPAWN_Y, e.y - 0.8));
  } else if (e.kind === 'primordial') {
    e.special = two ? 5 : 7.5;
    // Đổi chiêu theo vòng: phun bóng tối → sóng choáng → gọi cận vệ.
    const move = b.nextId % 3;
    if (move === 0) sprayInk(b, e);
    else if (move === 1 && stunAround(b, e.x, e.y, 2.6, 1.4)) b.events.push({ type: 'stunWave', x: e.x, y: e.y });
    for (const column of two ? [0.5, 4.5] : [b.rng() < 0.5 ? 0.5 : 4.5]) spawn(b, 'swordfish', column, SPAWN_Y);
    b.nextId++;
  } else if (e.kind === 'emperor') {
    e.special = 9;
    for (const side of [-1.4, 1.4]) spawn(b, 'crablet', clampX(e.x + side), e.y);
  } else if (e.kind === 'volcano') {
    e.special = 8;
    for (const side of [-1, 1]) spawn(b, 'shard', clampX(e.x + side), Math.min(2.5, e.y + 0.7));
  } else if (e.kind === 'octoLord') {
    e.special = 8;
    sprayInk(b, e);
  } else if (e.phase === 1) {
    e.special = 9;
    for (const side of [-2, 2]) spawn(b, 'crab', clampX(e.x + side), SPAWN_Y);
  } else {
    // Pha 2: sóng choáng rồi đổi luồng.
    e.special = 6;
    if (stunAround(b, e.x, e.y, 2.6, 1.5)) b.events.push({ type: 'stunWave', x: e.x, y: e.y });
    e.x = e.x >= 2.5 ? 1.5 : 3.5;
    for (const column of [0.5, 4.5]) spawn(b, 'crablet', column, Math.max(SPAWN_Y, e.y - 0.5));
  }
}

function moveEnemy(b: Battle, e: Enemy, dt: number) {
  const spec = ENEMY_SPECS[e.kind];
  e.age += dt;
  e.guard = Math.max(0, e.guard - dt);
  if (e.shred) e.shred = Math.max(0, e.shred - dt);
  e.slow = Math.max(0, e.slow - dt);
  if (!e.slow) e.slowPower = 0;
  if (has(b, 'gateFrost') && e.y > 2.6) applySlow(e, 0.35, 0.2);
  if (e.freeze > 0) {
    e.freeze -= dt;
    return;
  }
  if (e.kind === 'jelly' || e.kind === 'iceUrchin') {
    e.special -= dt;
    if (e.special <= 0 && e.y > -1) {
      e.special = 4.5;
      if (stunAround(b, e.x, e.y, 1.5, 1.5)) b.events.push({ type: 'zap', x: e.x, y: e.y, radius: 1.5 });
    }
  } else if (e.kind === 'stormRay') {
    e.special -= dt;
    if (e.special <= 0 && e.y < 0) {
      e.special = 2.5;
      e.x = Math.floor(b.rng() * COLS) + 0.5;
      b.events.push({ type: 'zap', x: e.x, y: e.y, radius: 0.6 });
    }
  } else if (e.kind === 'abyssGuard' && !e.shred) e.shield = Math.min(e.maxShield, e.shield + e.maxShield * 0.03 * dt);
  if (spec.boss) bossSkills(b, e, dt);
  const slowed = e.slow > 0;
  const factor = slowed ? 1 - e.slowPower : 1;
  const at = blocker(b, e);
  // Quái thường húc Cổng một lần rồi vỡ; chỉ Boss đứng lại đánh tiếp.
  if (at < 0 && e.y >= GATE_Y && !spec.boss) {
    damageGate(b, e, spec.gateDamage);
    e.hp = 0;
    e.leaked = true;
    return;
  }
  if (at >= 0 || e.y >= GATE_Y) {
    e.cooldown -= dt * factor;
    if (e.cooldown > 0) return;
    e.cooldown = spec.interval;
    e.attackedAt = b.time;
    if (at >= 0) {
      const unit = b.cells[at].unit!;
      const armor = UNIT_SPECS[unit.kind].armor + tideBonus(b, unit.kind) * (b.tide === 'low' ? 1 : 0);
      // Ở Vực Thẳm quái cắn quân tăng chậm hơn máu quái.
      const scale = b.level.endless ? Math.max(Math.min(b.hpScale, 8), b.hpScale * 0.35) : b.hpScale;
      const taken = spec.damage * scale * (1 - Math.min(0.8, armor)) * (1 - Math.min(0.6, 0.25 * count(b, 'coralArmor')));
      unit.hp -= taken;
      const reflect = synergiesOf(b.blessings).includes('coralReflect') ? 3 : 1;
      if (unit.kind === 'turtle' || has(b, 'counterSpike')) {
        const base = (unit.kind === 'turtle' ? 3 * reflect : 0) + (has(b, 'counterSpike') ? 8 : 0);
        hurt(b, e, base * TIER_POWER[unit.tier], 'turtle');
      }
      if (unit.kind === 'turtle' && pushable(b, e)) e.y -= 0.08 * control(b);
      // Cá Nóc xù gai: kẻ cắn bị phản đòn và đông cứng.
      if (unit.kind === 'puffer') {
        hurt(b, e, 4 * TIER_POWER[unit.tier] * upgradeFactor(b.boost.levels.puffer), 'puffer');
        freeze(b, e, 0.45);
      }
      if (unit.hp <= 0) {
        unit.down = true;
        b.events.push({ type: 'unitDown', cell: at });
      }
    } else damageGate(b, e, spec.gateDamage);
    return;
  }
  // Cá Kiếm, Cá Mập Búa: lấy đà rồi lao; Cua Hoàng Đế còn mai thì cuồng nộ.
  const charging = !slowed && spec.dash && (spec.boss || e.age > 2.2);
  const enraged = spec.boss && e.phase === 2 ? (e.kind === 'ancient' ? 1.8 : 1.4) : 1;
  // Ở Vực Thẳm quái nhanh dần.
  const rush = b.level.endless ? Math.min(2.2, 1 + 0.035 * b.wave) : 1;
  const hurry = spec.boss ? 1 : (b.level.rush ?? 1);
  e.y = Math.min(GATE_Y, e.y + spec.speed * rush * hurry * factor * (charging ? spec.dash! : 1) * enraged * dt);
}

/** Túi Sò Ngọc: +20% Ngọc Trai từ Vỏ Sò Ngọc. */
const shellYield = (b: Battle, pearls: number) => (b.boost.pearlSack ? Math.ceil(pearls * 1.2) : pearls);

function endWave(b: Battle) {
  b.wave++;
  let bonus = 8 + b.wave * 3;
  b.cells.forEach((c, i) => {
    if (c.type === 'shell_econ') {
      const pearls = shellYield(b, (8 + Math.min(b.wave, 12) * 2) * (has(b, 'twinShell') ? 2 : 1));
      bonus += pearls;
      b.events.push({ type: 'econ', cell: i, pearls });
    }
    c.ink = 0;
    if (c.unit) {
      c.unit.down = false;
      c.unit.stun = 0;
      c.unit.hp = maxHpOf(b, c.unit);
    }
  });
  b.pearls += bonus;
  b.stats.earned += bonus;
  b.events.push({ type: 'waveClear', bonus });
  b.projectiles = [];
  if (b.level.endless && b.wave % 5 === 0) b.events.push({ type: 'milestone', wave: b.wave });
  if (!b.level.endless && b.wave >= b.level.waves.length) {
    b.phase = 'won';
    b.events.push({ type: 'won' });
    return;
  }
  b.offers = offerBlessings(b.blessings, b.rng, b.level, b.roster);
  b.phase = 'blessing';
}

export function chooseBlessing(b: Battle, id: BlessingId) {
  if (b.phase !== 'blessing' || !b.offers.includes(id) || !BLESSING[id]) return;
  const before = synergiesOf(b.blessings);
  b.blessings.push(id);
  for (const s of synergiesOf(b.blessings)) if (!before.includes(s)) b.events.push({ type: 'synergy', id: s });
  if (id === 'pearlRain') {
    b.pearls += 45;
    b.stats.earned += 45;
  }
  if (id === 'gateHeal') b.gateHp = Math.min(b.level.gateHp, b.gateHp + Math.round(b.level.gateHp * 0.3));
  if (id === 'coralArmor') for (const c of b.cells) if (c.unit) c.unit.hp = maxHpOf(b, c.unit);
  b.offers = [];
  b.phase = 'prep';
  b.tide = tideAt(b);
  b.events.push({ type: 'blessing', id });
}

/** Phản Chấn San Hô: sóng phá giáp nhẹ toàn sân. */
function coralPulse(b: Battle) {
  for (const e of b.enemies) hurt(b, e, 9 * skillScale(b), 'lobster');
  b.events.push({ type: 'pulse' });
}

export function castSkill(b: Battle, skill: SkillId, x: number, y: number): boolean {
  if (b.phase !== 'battle' || b.charge < 100) return false;
  b.charge = 0;
  b.stats.skills++;
  const big = has(b, 'bigVortex');
  if (skill === 'shield') {
    b.gateShield = Math.round(b.level.gateHp * (big ? 0.6 : 0.4));
    b.gateHp = Math.min(b.level.gateHp, b.gateHp + Math.round(b.level.gateHp * (big ? 0.3 : 0.2)));
    b.events.push({ type: 'shield' });
    if (synergiesOf(b.blessings).includes('coralReflect')) coralPulse(b);
    return true;
  }
  for (const e of b.enemies) {
    if (dist(e.x, e.y, x, y) > (big ? 3 : 1.9)) continue;
    hurt(b, e, (25 + 10 * Math.min(b.wave, 12)) * skillScale(b) * (big ? 2 : 1), 'skill');
    if (!pushable(b, e)) {
      e.y -= 0.4;
      continue;
    }
    const pull = control(b);
    e.x = Math.floor(e.x + (x - e.x) * 0.6 * pull) + 0.5;
    e.y = Math.max(SPAWN_Y, e.y + ((y - e.y) * 0.6 - 1.4) * pull);
    freeze(b, e, 0.5);
  }
  b.events.push({ type: 'vortex', x, y });
  return true;
}

// ── Đạo cụ trong trận ──
export const HAMMER_RADIUS = 1.6;

/** Kiểm tra trước khi dùng: không có tác dụng thì không tiêu hao. `target` là ô (Sao) hoặc điểm trên sân (Búa). */
export function applyItem(b: Battle, item: ItemId, target: { cell?: number | null; x?: number; y?: number } = {}): boolean {
  if (b.phase !== 'prep' && b.phase !== 'battle') return false;
  const x = target.x ?? COLS / 2;
  const y = target.y ?? ROWS / 2;
  if (item === 'charge') {
    if (b.charge >= 100) return false;
    b.charge = 100;
    b.events.push({ type: 'item', item, x, y }, { type: 'charged' });
    return true;
  }
  if (item === 'shield') {
    if (b.gateHp >= b.level.gateHp) return false;
    b.gateHp = Math.min(b.level.gateHp, b.gateHp + Math.round(b.level.gateHp * 0.35));
    b.events.push({ type: 'item', item, x: COLS / 2, y: GATE_Y });
    return true;
  }
  if (item === 'star') {
    const i = target.cell ?? -1;
    const cell = b.cells[i];
    if (!cell?.unit || cell.unit.tier >= MAX_TIER || cell.ink > 0) return false;
    const tier = (cell.unit.tier + 1) as Tier;
    cell.unit = makeUnit(b, cell.unit.kind, tier);
    gainCharge(b, 15);
    b.events.push({ type: 'evolve', cell: i, tier }, { type: 'item', item, ...cellCenter(i) });
    return true;
  }
  const hit = b.enemies.filter((e) => e.hp > 0 && e.guard <= 0 && dist(e.x, e.y, x, y) <= HAMMER_RADIUS + ENEMY_SPECS[e.kind].size * 0.5);
  const inked = b.cells.flatMap((c, i) => (c.ink > 0 ? [i] : []));
  if (!hit.length && !inked.length) return false;
  for (const i of inked) wipe(b, i);
  const damage = Math.round((60 + 12 * Math.min(b.wave, 12)) * skillScale(b));
  for (const e of hit) {
    // Đập vỡ một lớp giáp: giáp đá, lớp mai riêng, mai Cua Hoàng Đế.
    if (e.shield > 0) b.events.push({ type: 'shellBreak', x: e.x, y: e.y });
    else if (isArmored(e)) b.events.push({ type: 'armorBreak', x: e.x, y: e.y });
    e.shield = 0;
    e.cracked = true;
    if (e.kind === 'emperor') e.slow = Math.max(e.slow, 4);
    // Sát thương chuẩn: bỏ qua mọi giáp.
    e.hp -= damage;
    e.hitAt = b.time;
    b.events.push({ type: 'damage', x: e.x, y: e.y, amount: damage, crit: true });
    checkPhase(b, e);
  }
  b.events.push({ type: 'item', item, x, y });
  reap(b);
  return true;
}

// ── Cứu nguy và đổi thẻ (xem video) ──
/** Cá Voi Xanh: quét quái thường, đẩy lùi và đánh mạnh Boss, hồi 40% Cổng, đánh tiếp. Mỗi trận một lần. */
export function whaleRescue(b: Battle) {
  if (b.phase !== 'lost' || b.whaled) return false;
  b.whaled = true;
  b.gateHp = Math.round(b.level.gateHp * 0.4);
  for (const e of b.enemies) {
    if (!ENEMY_SPECS[e.kind].boss) {
      e.hp = 0;
      continue;
    }
    const damage = Math.round(e.maxHp * 0.25);
    e.shield = 0;
    e.hp = Math.max(1, e.hp - damage);
    e.y = Math.max(SPAWN_Y, e.y - 4);
    b.events.push({ type: 'damage', x: e.x, y: e.y, amount: damage, crit: true });
    checkPhase(b, e);
  }
  b.projectiles = [];
  // Cho người chơi một nhịp thở trước khi quái còn lại tràn ra.
  for (const spawned of b.queue) spawned.at += 4;
  for (const c of b.cells) {
    c.ink = 0;
    if (c.unit) Object.assign(c.unit, { down: false, stun: 0, hp: maxHpOf(b, c.unit) });
  }
  b.phase = 'battle';
  b.events.push({ type: 'whale' });
  reap(b);
  return true;
}

export function rerollBlessings(b: Battle) {
  if (b.phase !== 'blessing' || b.rerolled === b.wave) return false;
  b.rerolled = b.wave;
  b.offers = offerBlessings(b.blessings, b.rng, b.level, b.roster);
  return true;
}

function reap(b: Battle) {
  const burst: Enemy[] = [];
  b.enemies = b.enemies.filter((e) => {
    if (e.hp > 0) return true;
    if (e.leaked) return false;
    const pearls = ENEMY_SPECS[e.kind].reward;
    b.pearls += pearls;
    b.stats.earned += pearls;
    gainCharge(b, ENEMY_SPECS[e.kind].boss ? 40 : 4);
    b.events.push({ type: 'death', x: e.x, y: e.y, kind: e.kind, pearls });
    if (e.kind === 'magmaCrab') burst.push(e);
    return false;
  });
  for (const e of burst) for (const side of [-0.6, 0.6]) spawn(b, 'shard', clampX(e.x + side), Math.min(2.5, e.y));
}

/** Nhịp của cột khí nóng, xung điện và dòng xoáy. */
function hazards(b: Battle, dt: number) {
  for (const z of b.level.zones ?? []) {
    if (!z.period) continue;
    const beat = Math.floor(b.waveTime / z.period);
    if (beat < 1 || beat === Math.floor((b.waveTime - dt) / z.period)) continue;
    const moving = z.kind === 'spark' || z.kind === 'whirl';
    // Bộ ô vừa được báo trước: bộ của nhịp trước đó.
    const cells = z.sets[(b.wave + (moving ? beat - 1 : 0)) % z.sets.length];
    if (z.kind === 'whirl') {
      for (const at of cells) {
        const ring = [at, at + 1, at + COLS + 1, at + COLS];
        if (ring.some((i) => b.cells[i].type !== 'normal' || chained(b, i))) continue;
        const units = ring.map((i) => b.cells[i].unit);
        ring.forEach((i, k) => (b.cells[i].unit = units[(k + 3) % 4]));
      }
      b.events.push({ type: 'hazard', kind: z.kind, cells: cells.flatMap((at) => [at, at + 1, at + COLS, at + COLS + 1]) });
      continue;
    }
    for (const i of cells) {
      const unit = b.cells[i].unit;
      // Mai rùa chịu được hơi nóng.
      if (unit && !unit.down && !(z.kind === 'vent' && unit.kind === 'turtle')) unit.stun = z.kind === 'spark' ? 2.2 : 1.6;
    }
    if (z.kind === 'vent') {
      // Quái bơi qua cột khí được khoác giáp nhiệt.
      for (const e of b.enemies) {
        if (e.hp <= 0 || ENEMY_SPECS[e.kind].boss || !cells.some((i) => i % COLS === Math.floor(e.x))) continue;
        e.maxShield = Math.max(e.maxShield, Math.round(e.maxHp * 0.3));
        e.shield = Math.max(e.shield, Math.round(e.maxHp * 0.3));
      }
    }
    b.events.push({ type: 'hazard', kind: z.kind, cells });
  }
}

export function step(b: Battle, dt: number) {
  if (b.phase !== 'battle') return;
  b.time += dt;
  b.waveTime += dt;
  b.tide = tideAt(b);
  while (b.queue.length && b.queue[0].at <= b.waveTime) spawn(b, b.queue.shift()!.kind);
  for (const e of [...b.enemies]) if (e.hp > 0) moveEnemy(b, e, dt);
  if (b.level.zones) hazards(b, dt);

  const synergies = synergiesOf(b.blessings);
  for (const c of b.cells) c.ink = Math.max(0, c.ink - dt);
  // Phản Chấn San Hô: Vỏ Sò Ngọc còn sinh ngọc giữa trận, mỗi lần kèm một sóng phá giáp.
  if (synergies.includes('coralReflect') && b.cells.some((c) => c.type === 'shell_econ')) {
    b.pulseIn -= dt;
    if (b.pulseIn <= 0 && b.enemies.length) {
      b.pulseIn = 10;
      b.cells.forEach((c, i) => {
        if (c.type !== 'shell_econ') return;
        const pearls = shellYield(b, 3);
        b.pearls += pearls;
        b.stats.earned += pearls;
        b.events.push({ type: 'econ', cell: i, pearls });
      });
      coralPulse(b);
    }
  }

  b.cells.forEach((c, i) => {
    const u = c.unit;
    if (!u || u.down) return;
    const aura = auraOf(b, i);
    if (u.stun > 0) {
      u.stun -= dt * (aura ? 2 : 1);
      return;
    }
    const speed = (inZone(b, i, 'ice') ? iceSpeed(u.kind) : 1) * (1 + 0.25 * count(b, 'haste')) * (1 + (HIGH_TIDE.includes(u.kind) && u.kind !== 'lionfish' ? tideBonus(b, u.kind) : 0)) * (1 + aura);
    u.cooldown -= dt * speed;
    if (u.cooldown > 0) return;
    if (attack(b, i, u)) {
      u.cooldown = UNIT_SPECS[u.kind].interval / (1 + 0.12 * (u.tier - 1));
      u.attackedAt = b.time;
    } else u.cooldown = 0.1;
  });

  b.projectiles = b.projectiles.filter((p) => {
    p.t += dt;
    if (p.t < p.duration) return true;
    if (p.kind === 'shell') {
      for (const e of b.enemies)
        if (dist(e.x, e.y, p.x1, p.y1) <= p.radius + ENEMY_SPECS[e.kind].size * 0.5) hurt(b, e, p.damage * (ENEMY_SPECS[e.kind].boss ? CANNON_BOSS : 1), 'nautilus');
      b.events.push({ type: 'boom', x: p.x1, y: p.y1, radius: p.radius });
      return false;
    }
    const storm = synergies.includes('inkStorm');
    for (const e of b.enemies)
      if (dist(e.x, e.y, p.x1, p.y1) <= p.radius + ENEMY_SPECS[e.kind].size * 0.5) {
        // Làm chậm trước để mai Boss nứt ngay từ phát mực đầu.
        applySlow(e, (has(b, 'frostBubble') ? 0.55 : 0.4) + (storm ? 0.15 : 0), 2.5);
        hurt(b, e, p.damage, 'octopus');
        if (storm && pushable(b, e)) {
          e.x += (p.x1 - e.x) * 0.45 * control(b);
          e.y += (p.y1 - e.y) * 0.45 * control(b);
        }
      }
    b.events.push({ type: 'ink', x: p.x1, y: p.y1, radius: p.radius });
    return false;
  });

  reap(b);
  if (b.gateHp <= 0) {
    b.phase = 'lost';
    b.events.push({ type: 'lost' });
  } else if (!b.queue.length && !b.enemies.length && !b.projectiles.length) endWave(b);
}

export const starsFor = (b: Battle) => {
  const ratio = b.gateHp / b.level.gateHp;
  return ratio >= 0.8 ? 3 : ratio >= 0.45 ? 2 : 1;
};
