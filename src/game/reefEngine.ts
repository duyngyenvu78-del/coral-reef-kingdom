/** Lõi mô phỏng trận đấu: cùng một mã chạy trong game và trong scripts/battle-sim.mjs. */
import { BLESSING, offerBlessings, synergiesOf } from './reefBlessings.ts';
import {
  CELLS, COLS, GATE_Y, MAX_TIER, ROWS, SPAWN_Y,
  type Battle, type BlessingId, type Enemy, type EnemyKind, type Level, type SkillId, type Tier, type Unit, type UnitKind,
} from './reefTypes.ts';
import { ARMOR_FACTOR, BOSS_ARMOR_FACTOR, BOSS_RAGE_GUARD, BOSS_RAGE_SPEED, BOSS_SHIELD_REGEN, ENEMY_SPECS, LOBSTER_BREAK, TIER_POWER, UNIT_SPECS } from './reefUnits.ts';

export const BASE_COST = 10;
const COST_STEP = 0.7;
const TIDE_PERIOD = 16;

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const cellCenter = (i: number) => ({ x: (i % COLS) + 0.5, y: Math.floor(i / COLS) + 0.5 });
export const maxHpOf = (b: Battle, u: Pick<Unit, 'kind' | 'tier'>) =>
  Math.round(UNIT_SPECS[u.kind].hp * TIER_POWER[u.tier] * (1 + 0.25 * count(b, 'coralArmor')));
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

export function createBattle(level: Level, seed = 1, ftue = false): Battle {
  const b: Battle = {
    level,
    phase: 'prep',
    cells: Array.from({ length: CELLS }, (_, i) => ({
      type: level.shells.includes(i) ? 'shell_econ' : level.rocks?.includes(i) ? 'rock' : 'normal',
      unit: null,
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
    rng: seeded(seed),
    nextId: 1,
    scripted: null,
  };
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

const tideBonus = (b: Battle, kind: UnitKind) => {
  const amount = b.level.tide === 'gentle' ? 0.1 : 0.2;
  const favoured = b.tide === 'high' ? kind === 'octopus' || kind === 'seahorse' : b.tide === 'low' && (kind === 'turtle' || kind === 'lobster');
  return favoured ? amount : 0;
};

export const summonCost = (b: Battle) => Math.round(BASE_COST + b.stats.summons * COST_STEP);
export const sellValue = (tier: Tier) => Math.round(BASE_COST * 2 ** (tier - 1) * 0.6);
export const freeCells = (b: Battle) => b.cells.flatMap((c, i) => (c.type === 'normal' && !c.unit ? [i] : []));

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
  const ones = new Map(b.level.units.map((k) => [k, b.cells.filter((c) => c.unit?.kind === k && c.unit.tier === 1).length]));
  const stacked = [...ones.values()].some((n) => n >= 3);
  if (free > 3 && !stacked) return pick(b, b.level.units);
  b.stats.smart++;
  const odd = b.level.units.filter((k) => ones.get(k)! % 2 === 1 && ones.get(k)! < 3);
  if (odd.length) return pick(b, odd);
  const present = b.level.units.filter((k) => ones.get(k)! > 0);
  if (free <= 3 && present.length) return pick(b, present);
  const rare = b.level.units.filter((k) => ones.get(k)! < 3);
  return pick(b, rare.length ? rare : b.level.units);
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
  if (!a?.unit || !c || from === to || c.type !== 'normal') return 'none';
  if (canMerge(b, from, to)) {
    const tier = (c.unit!.tier + 1) as Tier;
    c.unit = makeUnit(b, c.unit!.kind, tier);
    a.unit = null;
    b.stats.merges++;
    gainCharge(b, 25 + tier * 2);
    b.events.push({ type: 'merge', cell: to, tier });
    return 'merged';
  }
  [a.unit, c.unit] = [c.unit, a.unit];
  b.events.push({ type: 'swap' });
  return 'swapped';
}

/** Vỏ Sò Thu Hồi: bán quân hoặc dọn Vỏ Sò Ngọc để lấy chỗ. */
export function sell(b: Battle, i: number): boolean {
  if (b.phase !== 'prep' && b.phase !== 'battle') return false;
  const cell = b.cells[i];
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
  for (const group of b.level.waves[b.wave])
    for (let i = 0; i < group.count; i++) b.queue.push({ at: (group.after ?? 0) + i * group.every, kind: group.kind });
  b.queue.sort((x, y) => x.at - y.at);
  b.waveTime = 0;
  b.phase = 'battle';
  b.scripted = null;
  b.tide = tideAt(b);
  b.events.push({ type: 'waveStart' });
}

function spawn(b: Battle, kind: EnemyKind, x?: number, y = SPAWN_Y) {
  const spec = ENEMY_SPECS[kind];
  const hp = Math.round(spec.hp * b.level.hpScale);
  const boss = kind === 'emperor';
  b.enemies.push({
    id: b.nextId++, kind,
    x: x ?? (boss ? 2.5 : Math.floor(b.rng() * COLS) + 0.5),
    y, hp, maxHp: hp, cooldown: 0.5, slow: 0, slowPower: 0, freeze: 0, age: 0,
    special: boss ? 7 : 2.5,
    shield: boss ? Math.round(hp * 0.12) : 0,
    maxShield: boss ? Math.round(hp * 0.12) : 0,
    hitAt: -9, attackedAt: -9, leaked: false,
  });
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function applySlow(e: Enemy, power: number, time: number) {
  e.slow = Math.max(e.slow, time);
  e.slowPower = Math.max(e.kind === 'emperor' ? power * 0.5 : power, e.slowPower);
}

/** Gây sát thương có tính giáp, khiên boss và chí mạng. */
function hurt(b: Battle, e: Enemy, amount: number, source: UnitKind | 'skill') {
  if (e.hp <= 0) return;
  let value = amount;
  const armored = ENEMY_SPECS[e.kind].armored;
  if (armored) {
    if (source === 'lobster') {
      value *= LOBSTER_BREAK;
      b.events.push({ type: 'armorBreak', x: e.x, y: e.y });
    } else {
      const factor = e.kind === 'emperor' ? BOSS_ARMOR_FACTOR : ARMOR_FACTOR;
      value *= has(b, 'armorHammer') ? factor * 1.5 : factor;
    }
  }
  if (e.kind === 'emperor' && !e.slow) value *= BOSS_RAGE_GUARD;
  const crit = has(b, 'waveCrit') && b.rng() < 0.2;
  if (crit) value *= 2;
  value = Math.max(1, Math.round(value));
  if (e.shield > 0) {
    const absorbed = Math.min(e.shield, value);
    e.shield -= absorbed;
    value -= absorbed;
    b.events.push({ type: 'damage', x: e.x, y: e.y, amount: absorbed, crit });
  }
  e.hitAt = b.time;
  if (value <= 0) return;
  e.hp -= value;
  b.events.push({ type: 'damage', x: e.x, y: e.y, amount: value, crit });
}

function attack(b: Battle, i: number, u: Unit): boolean {
  const spec = UNIT_SPECS[u.kind];
  const power = TIER_POWER[u.tier];
  const { x, y } = cellCenter(i);
  const damage = spec.damage * power;
  const tide = tideBonus(b, u.kind);
  const synergies = synergiesOf(b.blessings);

  // Cấp cao đánh rộng hơn: từ C3 tia Cá Ngựa và cú húc của Rùa lan sang cột bên.
  const grow = u.tier - 1;
  if (u.kind === 'seahorse') {
    const reach = 0.3 + grow * 0.28;
    const targets = b.enemies.filter((e) => e.hp > 0 && Math.abs(e.x - x) <= reach + ENEMY_SPECS[e.kind].size && e.y < y + 0.8);
    if (!targets.length) return false;
    const frost = synergies.includes('frostRay');
    for (const e of targets) {
      hurt(b, e, damage, u.kind);
      if (frost) {
        applySlow(e, 0.4, 2);
        if (e.kind !== 'emperor') e.freeze = Math.max(e.freeze, 0.35);
      }
    }
    b.events.push({ type: 'beam', x, y, toY: SPAWN_Y, frost, tier: u.tier });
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
  if (!target) return false;

  if (u.kind === 'octopus') {
    const radius = (0.65 + grow * 0.18) * (has(b, 'wideInk') ? 1.35 : 1);
    const duration = 0.25 + dist(x, y, target.x, target.y) * 0.06;
    b.projectiles.push({ x0: x, y0: y - 0.3, x1: target.x, y1: target.y + ENEMY_SPECS[target.kind].speed * duration * 0.5, t: 0, duration, damage, radius, tier: u.tier });
    b.events.push({ type: 'shot' });
    return true;
  }

  if (u.kind === 'lobster') {
    const radius = 0.55 + grow * 0.2;
    for (const e of b.enemies)
      if (e === target || dist(e.x, e.y, target.x, target.y) <= radius) hurt(b, e, e === target ? damage : damage * 0.5, u.kind);
    b.events.push({ type: 'smash', x: target.x, y: target.y, radius, armored: ENEMY_SPECS[target.kind].armored });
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
  if (target.kind !== 'emperor') target.y = Math.max(SPAWN_Y, target.y - 0.22 * (1 + tide) * (target.kind === 'stoneCrab' ? 0.5 : 1));
  if (has(b, 'frostBubble')) applySlow(target, 0.3, 1.5);
  b.events.push({ type: 'bump', x: target.x, y: target.y });
  return true;
}

function blocker(b: Battle, e: Enemy): number {
  const half = e.kind === 'emperor' ? 1 : 0;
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

function moveEnemy(b: Battle, e: Enemy, dt: number) {
  const spec = ENEMY_SPECS[e.kind];
  e.age += dt;
  e.slow = Math.max(0, e.slow - dt);
  if (!e.slow) e.slowPower = 0;
  if (e.freeze > 0) {
    e.freeze -= dt;
    return;
  }
  if (e.kind === 'jelly') {
    e.special -= dt;
    if (e.special <= 0 && e.y > -1) {
      e.special = 4.5;
      let hit = false;
      b.cells.forEach((c, i) => {
        const p = cellCenter(i);
        if (c.unit && !c.unit.down && dist(p.x, p.y, e.x, e.y) <= 1.5) {
          c.unit.stun = 1.5;
          hit = true;
        }
      });
      if (hit) b.events.push({ type: 'zap', x: e.x, y: e.y, radius: 1.5 });
    }
  }
  if (e.kind === 'emperor') {
    if (!e.slow) e.shield = Math.min(e.maxShield, e.shield + e.maxShield * BOSS_SHIELD_REGEN * dt);
    e.special -= dt;
    if (e.special <= 0) {
      e.special = 9;
      for (const side of [-1.4, 1.4]) spawn(b, 'crablet', Math.min(COLS - 0.5, Math.max(0.5, e.x + side)), e.y);
    }
  }
  const slowed = e.slow > 0;
  const factor = slowed ? 1 - e.slowPower : 1;
  const at = blocker(b, e);
  // Quái thường húc Cổng một lần rồi vỡ; chỉ Boss đứng lại đánh tiếp.
  if (at < 0 && e.y >= GATE_Y && e.kind !== 'emperor') {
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
      const taken = spec.damage * b.level.hpScale * (1 - armor) * (1 - Math.min(0.6, 0.25 * count(b, 'coralArmor')));
      unit.hp -= taken;
      if (unit.kind === 'turtle') {
        hurt(b, e, 3 * TIER_POWER[unit.tier], 'turtle');
        if (e.kind !== 'emperor') e.y -= 0.08;
      }
      if (unit.hp <= 0) {
        unit.down = true;
        b.events.push({ type: 'unitDown', cell: at });
      }
    } else damageGate(b, e, spec.gateDamage);
    return;
  }
  // Cá Kiếm: lấy đà rồi lao, trừ khi đang bị làm chậm.
  const dash = slowed ? 1 : e.kind === 'swordfish' && e.age > 2.2 ? 2.4 : e.kind === 'emperor' ? BOSS_RAGE_SPEED : 1;
  e.y = Math.min(GATE_Y, e.y + spec.speed * factor * dash * dt);
}

function endWave(b: Battle) {
  b.wave++;
  let bonus = 8 + b.wave * 3;
  b.cells.forEach((c, i) => {
    if (c.type === 'shell_econ') {
      const pearls = 8 + b.wave * 2;
      bonus += pearls;
      b.events.push({ type: 'econ', cell: i, pearls });
    }
    if (c.unit) {
      c.unit.down = false;
      c.unit.stun = 0;
      c.unit.hp = maxHpOf(b, c.unit);
    }
  });
  b.pearls += bonus;
  b.stats.earned += bonus;
  b.events.push({ type: 'waveClear', bonus });
  if (b.wave >= b.level.waves.length) {
    b.phase = 'won';
    b.events.push({ type: 'won' });
    return;
  }
  b.offers = offerBlessings(b.blessings, b.rng);
  b.phase = 'blessing';
}

export function chooseBlessing(b: Battle, id: BlessingId) {
  if (b.phase !== 'blessing' || !b.offers.includes(id) || !BLESSING[id]) return;
  b.blessings.push(id);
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

export function castSkill(b: Battle, skill: SkillId, x: number, y: number): boolean {
  if (b.phase !== 'battle' || b.charge < 100) return false;
  b.charge = 0;
  b.stats.skills++;
  if (skill === 'shield') {
    b.gateShield = Math.round(b.level.gateHp * 0.4);
    b.gateHp = Math.min(b.level.gateHp, b.gateHp + Math.round(b.level.gateHp * 0.2));
    b.events.push({ type: 'shield' });
    return true;
  }
  for (const e of b.enemies) {
    if (dist(e.x, e.y, x, y) > 1.9) continue;
    hurt(b, e, 25 * b.level.hpScale + b.level.hpScale * 10 * b.wave, 'skill');
    if (e.kind === 'emperor') {
      e.y -= 0.4;
      continue;
    }
    e.x = Math.floor(e.x + (x - e.x) * 0.6) + 0.5;
    e.y = Math.max(SPAWN_Y, e.y + (y - e.y) * 0.6 - 1.4);
    e.freeze = 0.5;
  }
  b.events.push({ type: 'vortex', x, y });
  return true;
}

function reap(b: Battle) {
  b.enemies = b.enemies.filter((e) => {
    if (e.hp > 0) return true;
    if (e.leaked) return false;
    const pearls = ENEMY_SPECS[e.kind].reward;
    b.pearls += pearls;
    b.stats.earned += pearls;
    gainCharge(b, e.kind === 'emperor' ? 40 : 4);
    b.events.push({ type: 'death', x: e.x, y: e.y, kind: e.kind, pearls });
    return false;
  });
}

export function step(b: Battle, dt: number) {
  if (b.phase !== 'battle') return;
  b.time += dt;
  b.waveTime += dt;
  b.tide = tideAt(b);
  while (b.queue.length && b.queue[0].at <= b.waveTime) spawn(b, b.queue.shift()!.kind);
  for (const e of [...b.enemies]) if (e.hp > 0) moveEnemy(b, e, dt);

  b.cells.forEach((c, i) => {
    const u = c.unit;
    if (!u || u.down) return;
    if (u.stun > 0) {
      u.stun -= dt;
      return;
    }
    const speed = (1 + 0.25 * count(b, 'haste')) * (1 + (u.kind === 'octopus' || u.kind === 'seahorse' ? tideBonus(b, u.kind) : 0));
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
    for (const e of b.enemies)
      if (dist(e.x, e.y, p.x1, p.y1) <= p.radius + ENEMY_SPECS[e.kind].size * 0.5) {
        hurt(b, e, p.damage, 'octopus');
        applySlow(e, has(b, 'frostBubble') ? 0.55 : 0.4, 2.5);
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
