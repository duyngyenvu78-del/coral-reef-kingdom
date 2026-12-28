// Ảnh đối chiếu mỹ thuật 2.5D và đo frame time (cần `npm run build`). Dùng: node scripts/shots-45.mjs [thư_mục_ảnh]
import { assert, run, sleep } from './cdp.mjs';

const OUT = process.argv[2] ?? '/dev/shm/crk-45';
const stars = {};
for (let c = 1; c <= 5; c++) for (let s = 1; s <= 5; s++) if (c * 10 + s < 55) stars[`${c}-${s}`] = 3;
const base_ = { version: 4, ftueDone: true, pearls: 3000, shells: 200, unlockedStage: '5-5', stars, chapterClearCount: { 1: 1, 2: 1, 3: 1, 4: 1 } };
const items = { hammer: 2, star: 1, charge: 3, shield: 1 };
const neon = { ...base_, consumables: items, ownedSkinIds: ['neon'], equippedBoardSkin: 'neon' };

await run(OUT, async ({ base, send, evaluate, waitFor, click, shot, step, resize }) => {
  const open = async (lang, w, h, save) => {
    await resize(w, h);
    await send('Page.navigate', { url: `${base}favicon.svg` });
    await sleep(120);
    await evaluate(`localStorage.clear(); localStorage.setItem('crk.save', ${JSON.stringify(JSON.stringify(save))})`);
    await send('Page.navigate', { url: `${base}?country=${lang}&debug=1` });
    await waitFor(`document.querySelector('.title')`);
    await evaluate('document.fonts.ready.then(() => 1)');
    await sleep(900);
  };
  const enter = async (stage) => {
    await click('.subrow .btn.teal');
    await waitFor(`document.querySelector('.map')`);
    await sleep(700);
    await click(`[data-stage="${stage}"]`);
    await waitFor(`window.__battle && document.querySelector('.battle')`);
    await sleep(800);
  };
  const state = (expr) => evaluate(`(()=>{const s=window.__battle.state;return ${expr}})()`);
  /** Bày sẵn quân đủ C1→C5 để so ngoại hình. */
  const squad = (rows) =>
    state(`(()=>{const kinds=['turtle','lobster','octopus','seahorse'];${JSON.stringify(rows)}.forEach(([i,k,t])=>{if(s.cells[i].type!=='normal')return;
      s.cells[i].unit={id:900+i,kind:kinds[k],tier:t,hp:1e6,cooldown:99,stun:0,down:false,attackedAt:-9,bornAt:-9}});return 1})()`);
  const SHOW = [[0, 0, 1], [1, 0, 2], [2, 0, 3], [3, 0, 4], [4, 0, 5], [6, 1, 1], [7, 1, 3], [8, 1, 5], [10, 2, 1], [11, 2, 2], [13, 2, 4], [15, 3, 1], [16, 3, 2], [18, 3, 3], [19, 3, 5]];
  const fight = async (ms) => {
    await state('(s.gateHp=s.level.gateHp,1)');
    await click('.btn.ctl.coral');
    await sleep(ms);
    await evaluate('window.__battle.hold(true)');
    await sleep(250);
  };
  /** Khoảng cách giữa các khung hình trong 2 giây đang đánh. */
  const frames = () =>
    evaluate(`new Promise(done=>{const d=[];let last=0;const t0=performance.now();const tick=t=>{if(last)d.push(t-last);last=t;
      if(t-t0<2000)requestAnimationFrame(tick);else{d.sort((a,b)=>a-b);done('trung vị '+d[d.length>>1].toFixed(1)+'ms · p95 '+d[Math.floor(d.length*.95)].toFixed(1)+'ms · '+d.length+' khung')}};requestAnimationFrame(tick)})`);

  for (const [name, stage, save, ms] of [
    ['390-1-1', '1-1', { ...base_, consumables: items }, 2600],
    ['390-1-3-neon', '1-3', neon, 3200],
    ['390-3-2', '3-2', { ...base_, consumables: items }, 3600],
    ['390-5-5', '5-5', base_, 3600],
  ]) {
    await step(name, async () => {
      await open('VN', 390, 844, save);
      await enter(stage);
      await squad(SHOW);
      await fight(ms);
      await shot(name);
      await evaluate('window.__battle.hold(false)');
      return await frames();
    });
  }

  await step('390-2-5 boss, x1/x2 và Cá Voi Xanh', async () => {
    await open('VN', 390, 844, { ...base_, consumables: items });
    await enter('2-5');
    await squad(SHOW.filter((_, i) => i % 2 === 0));
    await state('(s.wave=s.level.waves.length-1,1)');
    await fight(3500);
    await shot('390-2-5-boss');
    await evaluate('window.__battle.hold(false)');
    await state('(s.gateHp=0,1)');
    await waitFor(`document.querySelector('[data-act="whale"]')`, 6000);
    await click('[data-act="whale"]');
    await waitFor(`!document.querySelector('.veil.ad')`, 7000);
    await sleep(1250);
    await shot('390-2-5-whale');
    return await frames();
  });

  await step('390 title mốc 5, map, shop rạn', async () => {
    await open('VN', 390, 844, { ...base_, chapterClearCount: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } });
    await shot('390-title');
    await click('.subrow .btn.teal');
    await sleep(900);
    await shot('390-map');
    await click('[aria-label="Quay lại"]');
    await sleep(800);
    await click('[data-nav="shop"]');
    await sleep(400);
    await click('[data-tab="board"]');
    await sleep(700);
    await shot('390-shop-board');
  });

  for (const [lang, tag] of [['DE', '375-de'], ['JP', '375-jp']]) {
    await step(`${tag} title, battle, đội quân`, async () => {
      await open(lang, 375, 667, neon);
      await shot(`${tag}-title`);
      await click('.subrow .btn.violet');
      await sleep(600);
      await shot(`${tag}-army`);
      await click('[data-act="close"]');
      await sleep(300);
      await enter('1-1');
      await squad(SHOW);
      await sleep(400);
      await shot(`${tag}-battle`);
      return await evaluate(`(()=>{const f=document.querySelector('.frame').getBoundingClientRect();const low=Math.max(...[...document.querySelectorAll('.battle button')].map(b=>b.getBoundingClientRect().bottom));
        const t=document.querySelector('.tabs').getBoundingClientRect();return 'ô '+Math.round(window.__battle.cellPos(17).size)+'px · đáy nút '+Math.round(low)+'/'+Math.round(f.bottom)+' · tâm nút chiêu lệch '+Math.round(t.x+t.width/2-f.x-f.width/2)+'px'})()`);
    });
  }

  for (const [w, h] of [[1024, 768], [1440, 900]]) {
    await step(`${w} battle`, async () => {
      await open('VN', w, h, neon);
      await enter('1-3');
      await squad(SHOW);
      await fight(2500);
      await shot(`${w}-battle`);
      assert((await evaluate(`document.querySelector('.frame').getBoundingClientRect().width`)) <= (w >= 1280 ? 480 : 960), 'khung bị kéo giãn');
    });
  }
});
