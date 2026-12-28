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
  await test(`${name} → v4 giữ nguyên tiến trình`, async () => {
    const { getSave } = await fresh(old);
    const s = getSave();
    assert.equal(s.version, 4);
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
  const { getSave } = await fresh({ version: 4, pearls: -5, shells: 'many', unlockedStage: '9-9', stars: { '1-1': 99 }, activeBattle: { version: 1, stageId: '9-9' }, equippedBoardSkin: 'goldCity', consumables: null, adDailyCounts: 3 });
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

console.log(failed ? `\n${failed} FAIL` : '\nTất cả PASS');
process.exit(failed ? 1 : 0);
