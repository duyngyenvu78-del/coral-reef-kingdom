// Migration bản lưu v1–v3 → v4, dữ liệu hỏng, localStorage bị chặn, đặt lại dữ liệu. Dùng: npm run test:storage
import assert from 'node:assert/strict';
import { createBattle, startWave, summon } from '../src/game/reefEngine.ts';
import { levelById } from '../src/game/reefWaves.ts';
import { snapshot } from '../src/game/snapshot.ts';

setTimeout(() => process.exit(1), 30000).unref();

/** localStorage giả: có thể bắt ném lỗi như Safari riêng tư hoặc hết dung lượng. */
const store = new Map();
let broken = null;
const guard = () => {
  if (broken) throw Object.assign(new Error(broken), { name: broken });
};
globalThis.localStorage = {
  getItem: (k) => (guard(), store.get(k) ?? null),
  setItem: (k, v) => (guard(), void store.set(k, String(v))),
  removeItem: (k) => (guard(), void store.delete(k)),
};
/** Mỗi lần nạp một bản module mới để bỏ bộ nhớ đệm như khi mở lại app. */
let loads = 0;
const fresh = (raw) => {
  store.clear();
  if (raw !== undefined) store.set('crk.save', typeof raw === 'string' ? raw : JSON.stringify(raw));
  return import(`../src/storage.ts?${++loads}`);
};

let failed = 0;
const test = async (name, fn) => {
  broken = null;
  try {
    await fn();
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}: ${e.message}`);
  }
};

const battle = createBattle(levelById('3-2'), 7);
battle.pearls = 500;
summon(battle);
summon(battle);
startWave(battle);
const active = snapshot(battle);

const kept = { localeMode: 'manual', manualLocale: 'ja', pearls: 777, shells: 33, stars: { '1-1': 3, '2-5': 2 }, unlockedStage: '3-2', ftueDone: true };
const versions = {
  v1: { version: 1, ...kept },
  v2: { version: 2, ...kept, chapterClearCount: { 1: 1, 2: 1 }, activeBattle: active },
  v3: { version: 3, ...kept, chapterClearCount: { 1: 1, 2: 1 }, bestEndlessWave: 14, activeBattle: active, unlockedSkinIds: ['neon'] },
};
for (const [name, old] of Object.entries(versions)) {
  await test(`${name} → v5 giữ nguyên tiến trình`, async () => {
    const { getSave } = await fresh(old);
    const s = getSave();
    assert.equal(s.version, 5);
    for (const [key, value] of Object.entries(old)) if (!['version', 'activeBattle', 'unlockedSkinIds'].includes(key)) assert.deepEqual(s[key], value, key);
    if (old.activeBattle) assert.equal(s.activeBattle?.stageId, '3-2');
    if (old.unlockedSkinIds) assert.deepEqual(s.ownedSkinIds, ['neon']);
    assert.deepEqual(s.consumables, { hammer: 0, star: 0, charge: 0, shield: 0 });
    assert.equal(s.equippedBoardSkin, 'sunrise');
  });
}

await test('JSON hỏng, null, mảng, số: về mặc định', async () => {
  for (const raw of ['{oops', 'null', '[]', '42', '"x"']) {
    const { getSave, defaultSave } = await fresh(raw);
    assert.deepEqual(getSave(), defaultSave(), raw);
  }
});
await test('trường sai kiểu hoặc thiếu: chỉ trường đó về mặc định', async () => {
  const { getSave } = await fresh({ version: 4, pearls: -5, shells: 'many', unlockedStage: '12-9', stars: { '1-1': 99 }, activeBattle: { version: 1, stageId: '12-9' }, equippedBoardSkin: 'goldCity', consumables: null, adDailyCounts: 3 });
  const s = getSave();
  assert.deepEqual([s.pearls, s.shells, s.unlockedStage, s.stars['1-1'], s.activeBattle, s.equippedBoardSkin], [120, 5, '1-1', 3, null, 'sunrise']);
});
for (const name of ['SecurityError', 'QuotaExceededError']) {
  await test(`localStorage ném ${name}: không sập, vẫn chơi bằng bộ nhớ tạm`, async () => {
    const { getSave, updateSave, resetSave } = await fresh();
    broken = name;
    assert.equal(getSave().pearls, 120);
    updateSave({ pearls: 1 });
    assert.equal(getSave().pearls, 1);
    resetSave();
    assert.equal(getSave().pearls, 120);
  });
}
await test('Đặt lại dữ liệu: về tân thủ, FTUE 1-1 mở lại, xoá khỏi máy, báo cho giao diện', async () => {
  const { getSave, updateSave, resetSave, defaultSave, subscribeSave, hasProgress } = await fresh(versions.v3);
  updateSave({ noAds: true });
  let heard = 0;
  subscribeSave(() => heard++);
  resetSave();
  assert.deepEqual(getSave(), defaultSave());
  assert.deepEqual([getSave().ftueDone, hasProgress(getSave()), store.has('crk.save'), heard], [false, false, false, 1]);
});

// Cập nhật 10 chương: ba kiểu bản lưu v4 của người chơi 25 màn.
const { settle, endlessUnlocked } = await import('../src/game/rewards.ts');
const { LEVELS } = await import('../src/game/reefWaves.ts');
const all5 = Object.fromEntries(LEVELS.slice(0, 25).map((l) => [l.id, 2]));
const v4 = { version: 4, pearls: 4321, shells: 87, ftueDone: true, unitUpgrades: { turtle: 4, lobster: 6 }, consumables: { hammer: 2, star: 1, charge: 0, shield: 3 }, chapterClearCount: { 1: 1, 2: 1 }, bestEndlessWave: 0 };
const without = (...ids) => Object.fromEntries(Object.entries(all5).filter(([id]) => !ids.includes(id)));
const keeps = (s, old) => {
  for (const k of ['pearls', 'shells', 'stars', 'unitUpgrades', 'consumables', 'bestEndlessWave']) assert.deepEqual(s[k], old[k], k);
};
await test('10 chương · đang chơi dở trong màn 1–24 (kể cả trận đang lưu)', async () => {
  const old = { ...v4, unlockedStage: '3-2', stars: without(...LEVELS.slice(11, 25).map((l) => l.id)), activeBattle: active };
  const s = (await fresh(old)).getSave();
  keeps(s, old);
  assert.deepEqual([s.unlockedStage, s.activeBattle.stageId, endlessUnlocked(s)], ['3-2', '3-2', false]);
});
await test('10 chương · dừng ở 5-5 chưa thắng: vẫn 5-5, Vực Thẳm chưa mở', async () => {
  const old = { ...v4, unlockedStage: '5-5', stars: without('5-5') };
  const s = (await fresh(old)).getSave();
  keeps(s, old);
  assert.deepEqual([s.unlockedStage, endlessUnlocked(s)], ['5-5', false]);
  const after = { ...s, ...settle(s, '5-5', true, 2).patch };
  assert.deepEqual([after.unlockedStage, after.abyssUnlocked], ['6-1', false]);
});
await test('10 chương · đã thắng 5-5: mở thẳng 6-1 và giữ Vực Thẳm, mở lại app vẫn còn', async () => {
  const old = { ...v4, unlockedStage: '5-5', stars: all5, bestEndlessWave: 17 };
  const { getSave, updateSave } = await fresh(old);
  keeps(getSave(), old);
  assert.deepEqual([getSave().unlockedStage, endlessUnlocked(getSave())], ['6-1', true]);
  updateSave({});
  const again = await import(`../src/storage.ts?${++loads}`);
  assert.deepEqual([again.getSave().unlockedStage, again.getSave().abyssUnlocked, again.getSave().version], ['6-1', true, 5]);
});
await test('10 chương · người chơi mới: thắng 5-5 chưa mở Vực Thẳm, thắng 10-5 mới mở', async () => {
  const { getSave } = await fresh();
  let s = { ...getSave(), stars: without('5-5'), unlockedStage: '5-5' };
  s = { ...s, ...settle(s, '5-5', true, 3).patch };
  assert.equal((await fresh(s)).getSave().abyssUnlocked, false);
  s = { ...s, unlockedStage: '10-5', ...settle({ ...s, unlockedStage: '10-5' }, '10-5', true, 1).patch };
  const loaded = (await fresh(s)).getSave();
  assert.deepEqual([loaded.abyssUnlocked, loaded.unlockedStage], [true, '10-5']);
});

const { restoredOf, BUILDINGS } = await import('../src/game/landmarks.ts');
await test('10 công trình · save cũ đã phục hồi 1–5 giữ nguyên, badge thành 5/10, thắng chương 6 thành 6/10', async () => {
  const five = { ...v4, version: 5, unlockedStage: '6-1', stars: all5, chapterClearCount: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } };
  const s = (await fresh(five)).getSave();
  keeps(s, five);
  assert.deepEqual(s.chapterClearCount, five.chapterClearCount);
  const on = restoredOf(s.chapterClearCount, s.stars);
  assert.deepEqual([BUILDINGS.length, on], [10, [true, true, true, true, true, false, false, false, false, false]]);
  assert.equal(restoredOf(s.chapterClearCount, { ...s.stars, '6-5': 1 }).filter(Boolean).length, 6);
});
await test('10 công trình · save cũ mới phục hồi 1–2, hoặc đã xong 10 chương: tính đúng ngay', async () => {
  const two = (await fresh(versions.v3)).getSave();
  assert.equal(restoredOf(two.chapterClearCount, two.stars).filter(Boolean).length, 2);
  const done = (await fresh({ version: 5, stars: Object.fromEntries(LEVELS.map((l) => [l.id, 1])) })).getSave();
  assert.equal(restoredOf(done.chapterClearCount, done.stars).filter(Boolean).length, 10);
});

const { UNIT_KINDS, STARTERS } = await import('../src/game/reefUnits.ts');
const { unitUnlocked, rosterOf, equip } = await import('../src/game/squad.ts');
const { upgrade } = await import('../src/game/economy.ts');
const opened = (s) => UNIT_KINDS.filter((k) => unitUnlocked(s, k));
await test('10 quân · save cũ giữ cấp/ngọc/sò, đội hình mặc định là 4 con gốc', async () => {
  const old = { ...v4, version: 5, unlockedStage: '3-2', stars: without(...LEVELS.slice(11).map((l) => l.id)), chapterClearCount: { 1: 1, 2: 1 } };
  const s = (await fresh(old)).getSave();
  keeps(s, old);
  assert.deepEqual([UNIT_KINDS.length, s.loadout, rosterOf(s)], [10, STARTERS, null]);
  assert.deepEqual(opened(s), [...STARTERS, 'anemone']);
});
await test('10 quân · save đã qua chương nào thì mở luôn quân của chương đó', async () => {
  const s = (await fresh({ version: 5, stars: Object.fromEntries(LEVELS.slice(0, 35).map((l) => [l.id, 1])) })).getSave();
  assert.deepEqual(opened(s), [...STARTERS, 'anemone', 'puffer', 'starfish', 'nautilus']);
});
await test('10 quân · đội hình lưu lại được; quân chưa mở, trùng, thiếu đều bù đủ 4', async () => {
  const cleared = { version: 5, chapterClearCount: { 2: 1 }, stars: {} };
  const mine = ['anemone', 'lobster', 'octopus', 'seahorse'];
  const { getSave, updateSave } = await fresh({ ...cleared, loadout: mine });
  assert.deepEqual(rosterOf(getSave()), mine);
  updateSave({ loadout: equip(getSave().loadout, 0, 'lobster') });
  const again = await import(`../src/storage.ts?${++loads}`);
  assert.deepEqual(again.getSave().loadout, ['lobster', 'anemone', 'octopus', 'seahorse']);
  for (const bad of [['nautilus', 'turtle'], ['turtle', 'turtle', 'x', 1], [], 'x', null]) {
    const loaded = (await fresh({ ...cleared, loadout: bad })).getSave().loadout;
    assert.equal(new Set(loaded).size, 4, JSON.stringify(bad));
    assert.ok(!loaded.includes('nautilus'));
  }
});
await test('10 quân · không nâng cấp được quân chưa mở; trận dở giữ đúng đội hình', async () => {
  const s = (await fresh({ version: 5, pearls: 9999, shells: 999 })).getSave();
  assert.equal(upgrade(s, 'mantis'), null);
  const { restore } = await import('../src/game/snapshot.ts');
  const roster = ['anemone', 'puffer', 'mantis', 'nautilus'];
  const b = createBattle(levelById('6-1'), 3, false, undefined, roster);
  b.pearls = 500;
  for (let i = 0; i < 8; i++) summon(b);
  assert.ok(b.cells.every((c) => !c.unit || roster.includes(c.unit.kind)));
  assert.deepEqual(restore(JSON.parse(JSON.stringify(snapshot(b)))).roster, roster);
  const old = snapshot(createBattle(levelById('3-2'), 7));
  delete old.rest.roster;
  assert.equal(restore(old).roster, null);
});

console.log(failed ? `\n${failed} FAIL` : '\nTất cả PASS');
process.exit(failed ? 1 : 0);
