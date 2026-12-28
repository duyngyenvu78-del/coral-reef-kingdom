/** Cảnh phụ riêng cho từng màn 26–50. Chỉ dữ liệu; phần vẽ ở sceneDecor.ts. */
export type Hero = 'smoker' | 'ridge' | 'iceArch' | 'glacierWall' | 'wreck' | 'mast' | 'bigJelly' | 'vortex' | 'temple' | 'colossus';
export type Prop =
  | 'chimney' | 'basalt' | 'tubeworm' | 'emberRock'
  | 'iceSpike' | 'snowMound' | 'frostFan' | 'iceBlock'
  | 'anchor' | 'lantern' | 'barrel' | 'cannon' | 'ribs'
  | 'coil' | 'glowStalk' | 'jellySmall' | 'prism'
  | 'goldPillar' | 'crystal' | 'ringRelic' | 'obelisk';
export type Floor = 'cracks' | 'ash' | 'snow' | 'frost' | 'planks' | 'coins' | 'arcs' | 'spores' | 'tiles' | 'spiral';
export type Particle = 'embers' | 'bubbles' | 'snow' | 'silt' | 'sparks' | 'motes' | 'swirl';

export interface Scene {
  seed: number;
  /** Màu phủ toàn cảnh (rgb) và độ đậm: sắc độ ánh sáng của màn. */
  light: [string, number];
  /** 0 = nông, trong; 1 = sâu, mờ. */
  depth: number;
  hero: Hero;
  /** Vị trí vật lớn theo bề ngang, 0..1. */
  heroAt: number;
  props: [Prop, Prop];
  floor: Floor;
  particle: Particle;
}

const s = (seed: number, rgb: string, alpha: number, depth: number, hero: Hero, heroAt: number, a: Prop, b: Prop, floor: Floor, particle: Particle): Scene => ({
  seed, light: [rgb, alpha], depth, hero, heroAt, props: [a, b], floor, particle,
});

export const SCENES: Record<string, Scene> = {
  '6-1': s(601, '255,170,60', 0.05, 0.2, 'smoker', 0.22, 'chimney', 'tubeworm', 'cracks', 'bubbles'),
  '6-2': s(602, '255,120,40', 0.09, 0.3, 'smoker', 0.78, 'basalt', 'chimney', 'ash', 'embers'),
  '6-3': s(603, '255,90,30', 0.14, 0.45, 'ridge', 0.5, 'emberRock', 'basalt', 'cracks', 'embers'),
  '6-4': s(604, '120,210,200', 0.07, 0.15, 'ridge', 0.3, 'tubeworm', 'emberRock', 'ash', 'bubbles'),
  '6-5': s(605, '200,50,20', 0.18, 0.65, 'smoker', 0.5, 'chimney', 'emberRock', 'cracks', 'embers'),
  '7-1': s(701, '190,255,245', 0.08, 0.1, 'iceArch', 0.5, 'iceSpike', 'snowMound', 'snow', 'snow'),
  '7-2': s(702, '110,190,255', 0.1, 0.35, 'glacierWall', 0.5, 'iceBlock', 'iceSpike', 'frost', 'snow'),
  '7-3': s(703, '220,235,255', 0.16, 0.55, 'glacierWall', 0.25, 'snowMound', 'frostFan', 'snow', 'silt'),
  '7-4': s(704, '90,230,210', 0.08, 0.25, 'iceArch', 0.75, 'frostFan', 'iceBlock', 'frost', 'bubbles'),
  '7-5': s(705, '60,110,220', 0.18, 0.7, 'iceArch', 0.3, 'iceSpike', 'iceBlock', 'frost', 'snow'),
  '8-1': s(801, '255,215,130', 0.05, 0.2, 'mast', 0.25, 'anchor', 'barrel', 'planks', 'silt'),
  '8-2': s(802, '255,190,90', 0.1, 0.3, 'wreck', 0.65, 'barrel', 'lantern', 'coins', 'silt'),
  '8-3': s(803, '110,210,180', 0.09, 0.45, 'wreck', 0.3, 'ribs', 'cannon', 'planks', 'bubbles'),
  '8-4': s(804, '40,90,110', 0.16, 0.6, 'mast', 0.72, 'anchor', 'ribs', 'planks', 'silt'),
  '8-5': s(805, '255,160,70', 0.14, 0.7, 'wreck', 0.5, 'lantern', 'cannon', 'coins', 'bubbles'),
  '9-1': s(901, '150,130,255', 0.06, 0.2, 'bigJelly', 0.24, 'jellySmall', 'glowStalk', 'spores', 'motes'),
  '9-2': s(902, '255,90,210', 0.09, 0.3, 'bigJelly', 0.76, 'glowStalk', 'coil', 'arcs', 'sparks'),
  '9-3': s(903, '70,200,255', 0.1, 0.45, 'vortex', 0.5, 'coil', 'prism', 'arcs', 'sparks'),
  '9-4': s(904, '190,70,255', 0.15, 0.55, 'vortex', 0.28, 'prism', 'jellySmall', 'spores', 'motes'),
  '9-5': s(905, '255,60,170', 0.17, 0.7, 'bigJelly', 0.5, 'coil', 'glowStalk', 'arcs', 'sparks'),
  '10-1': s(1001, '255,215,120', 0.09, 0.2, 'temple', 0.5, 'goldPillar', 'crystal', 'tiles', 'motes'),
  '10-2': s(1002, '110,150,255', 0.1, 0.4, 'vortex', 0.7, 'crystal', 'ringRelic', 'spiral', 'swirl'),
  '10-3': s(1003, '255,180,60', 0.12, 0.3, 'temple', 0.25, 'obelisk', 'goldPillar', 'tiles', 'bubbles'),
  '10-4': s(1004, '150,80,220', 0.15, 0.6, 'colossus', 0.72, 'ringRelic', 'obelisk', 'spiral', 'swirl'),
  '10-5': s(1005, '255,200,90', 0.16, 0.75, 'colossus', 0.5, 'goldPillar', 'ringRelic', 'spiral', 'motes'),
};
