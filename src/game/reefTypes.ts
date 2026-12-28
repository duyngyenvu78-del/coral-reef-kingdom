/** Kiểu dữ liệu của lõi Merge-Defense. Thuần TypeScript, không đụng DOM. */
import type { ItemId } from './shopCatalog.ts';

export const COLS = 5;
export const ROWS = 4;
export const CELLS = COLS * ROWS;
/** Toạ độ thế giới: x ∈ [0, 5] theo cột; y ∈ [0, 4] là bàn; quái xuất hiện phía trên (y âm). */
export const SPAWN_Y = -3.4;
export const GATE_Y = 4.25;
export const MAX_TIER = 5;

export type UnitKind =
  | 'turtle' | 'lobster' | 'octopus' | 'seahorse'
  // Mở dần theo chương: trị liệu, gai băng, đạn nảy, xé giáp, hỗ trợ, pháo.
  | 'anemone' | 'puffer' | 'starfish' | 'mantis' | 'lionfish' | 'nautilus';
export type Tier = 1 | 2 | 3 | 4 | 5;
export type TileType = 'normal' | 'rock' | 'shell_econ';
export type EnemyKind =
  | 'crab' | 'stoneCrab' | 'swordfish' | 'jelly' | 'emperor' | 'crablet'
  | 'hermit' | 'hammerShark' | 'shard' | 'volcano' | 'octoLord' | 'ancient'
  // Chương 6–10: Mini-Boss rồi Boss của từng chương.
  | 'magmaCrab' | 'furnace' | 'iceUrchin' | 'glacier' | 'anchorEel' | 'wreckKing' | 'stormRay' | 'jellyEmperor' | 'abyssGuard' | 'primordial';
export type TideMode = 'none' | 'gentle' | 'full';
export type Tide = 'none' | 'high' | 'low';
export type SkillId = 'vortex' | 'shield';
export type Tag = 'light' | 'frost' | 'hammer' | 'tide' | 'pearl';
export type BlessingId =
  | 'haste' | 'bounceRay' | 'frostBubble' | 'armorHammer' | 'coralArmor'
  | 'pearlRain' | 'gateHeal' | 'fastCharge' | 'wideInk' | 'waveCrit'
  | 'bigVortex' | 'twinShell' | 'counterSpike' | 'gateFrost' | 'forkRay' | 'quakeHammer' | 'tideCall';
export type SynergyId = 'frostRay' | 'thunderHammer' | 'inkStorm' | 'coralReflect';
export type Phase = 'prep' | 'battle' | 'blessing' | 'won' | 'lost';

export interface Unit {
  id: number;
  kind: UnitKind;
  tier: Tier;
  hp: number;
  cooldown: number;
  stun: number;
  /** Hết máu thì nằm nghỉ tới hết đợt sóng, không mất quân. */
  down: boolean;
  /** Mốc thời gian (giây) cho hiệu ứng hoạt hình. */
  attackedAt: number;
  bornAt: number;
}

export interface Cell {
  type: TileType;
  unit: Unit | null;
  /** Giây còn lại của vết mực (Boss 4-5): không kéo/ghép được ô này. */
  ink: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  slow: number;
  slowPower: number;
  freeze: number;
  /** Trước tuổi này thì chưa bị đóng băng lại. */
  thaw: number;
  age: number;
  special: number;
  shield: number;
  maxShield: number;
  hitAt: number;
  attackedAt: number;
  /** Đã húc vào Cổng (không tính là bị hạ). */
  leaked: boolean;
  /** Boss 2 pha: 1 rồi 2. */
  phase: number;
  /** Boss biến dị ở Vực Thẳm. */
  mutant: boolean;
  /** Đang bất động và miễn sát thương khi chuyển pha. */
  guard: number;
  /** Giáp đá đã bị Búa San Hô đập vỡ. */
  cracked?: boolean;
  /** Giây còn lại bị Tôm Tít xé giáp: không tự vá được giáp. */
  shred?: number;
}

export interface Projectile {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t: number;
  duration: number;
  damage: number;
  radius: number;
  tier: Tier;
  /** Không có: cầu mực Bạch Tuộc. 'shell': đạn pháo Ốc Anh Vũ. */
  kind?: 'shell';
}

export type BattleEvent =
  | { type: 'summon'; cell: number }
  | { type: 'merge'; cell: number; tier: Tier }
  | { type: 'swap' }
  | { type: 'sell'; cell: number; pearls: number }
  | { type: 'full' }
  | { type: 'poor' }
  | { type: 'beam'; x: number; y: number; toY: number; frost: boolean; tier: Tier }
  | { type: 'shellBreak'; x: number; y: number }
  | { type: 'inkSpray'; cells: number[]; x: number; y: number }
  | { type: 'wipe'; cell: number }
  | { type: 'phase'; x: number; y: number }
  | { type: 'stunWave'; x: number; y: number }
  | { type: 'pulse' }
  | { type: 'synergy'; id: SynergyId }
  | { type: 'milestone'; wave: number }
  | { type: 'bounce'; x: number; y: number; x1: number; y1: number }
  | { type: 'heal'; cells: number[] }
  | { type: 'spikes'; x: number; y: number; radius: number }
  | { type: 'jab'; x: number; y: number }
  | { type: 'boom'; x: number; y: number; radius: number }
  | { type: 'ink'; x: number; y: number; radius: number }
  | { type: 'shot' }
  | { type: 'smash'; x: number; y: number; radius: number; armored: boolean }
  | { type: 'bump'; x: number; y: number }
  | { type: 'bolt'; x: number; y: number; x1: number; y1: number }
  | { type: 'zap'; x: number; y: number; radius: number }
  | { type: 'damage'; x: number; y: number; amount: number; crit: boolean }
  | { type: 'armorBreak'; x: number; y: number }
  | { type: 'death'; x: number; y: number; kind: EnemyKind; pearls: number }
  | { type: 'unitDown'; cell: number }
  | { type: 'gateHit'; x: number }
  | { type: 'econ'; cell: number; pearls: number }
  | { type: 'vortex'; x: number; y: number }
  | { type: 'shield' }
  | { type: 'charged' }
  | { type: 'waveStart' }
  | { type: 'waveClear'; bonus: number }
  | { type: 'blessing'; id: BlessingId }
  | { type: 'item'; item: ItemId; x: number; y: number }
  | { type: 'evolve'; cell: number; tier: Tier }
  | { type: 'whale' }
  | { type: 'hazard'; kind: ZoneKind; cells: number[] }
  | { type: 'won' }
  | { type: 'lost' };

export interface Spawn {
  kind: EnemyKind;
  count: number;
  every: number;
  after?: number;
}

/** Địa hình chơi của Chương 6–10, khai báo theo màn (không lưu trong snapshot). */
export type ZoneKind = 'power' | 'vent' | 'ice' | 'chain' | 'spark' | 'whirl';
export interface Zone {
  kind: ZoneKind;
  /** Danh sách ô, đổi theo đợt sóng (spark, whirl: đổi cả theo nhịp). whirl: ô góc trên-trái của khối 2×2. */
  sets: number[][];
  /** Giây giữa hai nhịp (vent, spark, whirl). */
  period?: number;
}

export interface Level {
  id: string;
  units: UnitKind[];
  pearls: number;
  gateHp: number;
  hpScale: number;
  c2Chance: number;
  shells: number[];
  rocks?: number[];
  tide: TideMode;
  /** Quái ra từ hai hành lang sườn. */
  flank?: boolean;
  /** Có Giáp Đá dày hoặc Boss giáp: Smart Summon bảo hiểm Tôm Hùm/Bạch Tuộc. */
  counters?: boolean;
  endless?: boolean;
  zones?: Zone[];
  /** Quái thường chỉ ra ở các cột này. */
  lanes?: number[];
  /** Hệ số tốc độ quái thường. */
  rush?: number;
  waves: Spawn[][];
}

export interface Stats {
  earned: number;
  spent: number;
  summons: number;
  smart: number;
  merges: number;
  skills: number;
  maxTier: number;
}

export interface Battle {
  level: Level;
  phase: Phase;
  cells: Cell[];
  enemies: Enemy[];
  projectiles: Projectile[];
  queue: { at: number; kind: EnemyKind }[];
  events: BattleEvent[];
  wave: number;
  time: number;
  waveTime: number;
  pearls: number;
  gateHp: number;
  gateShield: number;
  charge: number;
  blessings: BlessingId[];
  offers: BlessingId[];
  tide: Tide;
  stats: Stats;
  /** Hạt giống và bộ đếm của RNG, lưu được để tiếp tục trận. */
  seed: number;
  rngState: number;
  rng: () => number;
  nextId: number;
  /** Hệ số máu của đợt đang đánh (Vực Thẳm tăng dần). */
  hpScale: number;
  /** Các chủng tộc đã từng triệu hồi trong màn. */
  seen: UnitKind[];
  pulseIn: number;
  /** Lần triệu hồi đầu của hướng dẫn: ép ra đúng loại vào đúng ô. */
  scripted: { kind: UnitKind; cell: number } | null;
  /** Nâng cấp vĩnh viễn và đặc quyền mang vào trận (không lưu trong snapshot). */
  boost: Boost;
  /** Đã gọi Cá Voi Xanh trong trận này. */
  whaled: boolean;
  /** Đợt đã đổi thẻ Chúc Phúc (mỗi đợt một lần). */
  rerolled: number;
  /** Vực Thẳm: số sóng đã trả thưởng (để cứu nguy xong không trả hai lần). */
  paid: number;
  /** Đội hình tự chọn mang vào trận. null: dùng quân mặc định của màn. */
  roster: UnitKind[] | null;
}

export interface Boost {
  levels: Partial<Record<UnitKind, number>>;
  pearlSack: boolean;
  quickStaff: boolean;
}
