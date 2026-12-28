// Ảnh và kiểm tra bảng Tạm dừng / Thắng / Thua (cần `npm run build`). Dùng: node scripts/shots-pause.mjs [thư_mục_ảnh]
import { assert, run, sleep } from './cdp.mjs';

const OUT = process.argv[2] ?? '/dev/shm/crk-pause';
const save_ = { version: 4, ftueDone: true, pearls: 300, shells: 20, unlockedStage: '1-3', stars: { '1-1': 3, '1-2': 3 } };

await run(OUT, async ({ base, send, evaluate, waitFor, click, shot, step, resize }) => {
  const saved = () => evaluate(`JSON.parse(localStorage.getItem('crk.save'))`);
  const open = async (lang, w, h) => {
    await resize(w, h);
    await send('Page.navigate', { url: `${base}favicon.svg` });
    await sleep(120);
    await evaluate(`localStorage.clear(); localStorage.setItem('crk.save', ${JSON.stringify(JSON.stringify(save_))})`);
    await send('Page.navigate', { url: `${base}?country=${lang}&debug=1` });
    await waitFor(`document.querySelector('.title')`);
    await evaluate('document.fonts.ready.then(() => 1)');
    await sleep(700);
  };
  const enter = async () => {
    await click('.btn.play');
    await waitFor(`window.__battle && document.querySelector('.battle')`);
    await sleep(700);
    await click('.controls .btn.summon');
    await click('.controls .btn.coral');
    await sleep(900);
  };
  const pause = async () => {
    await click('.hud-top .btn.icon');
    await waitFor(`document.querySelector('.pause')`);
    await sleep(350);
  };
  /** Mọi nút nằm trong khung, có icon SVG, chữ không tràn. */
  const check = async () => {
    const bad = await evaluate(`(()=>{const f=document.querySelector('.frame').getBoundingClientRect();const out=[];
      for(const el of document.querySelectorAll('.ocean .btn, .ocean .quick')){const b=el.getBoundingClientRect();const n=el.dataset.act||el.dataset.toggle||el.className;
        if(!el.querySelector('svg'))out.push('thiếu icon '+n);
        if(b.left<f.left||b.right>f.right||b.top<f.top||b.bottom>f.bottom)out.push('lọt khung '+n);
        if(el.scrollWidth>el.clientWidth+2)out.push('tràn '+n);
        const t=el.querySelector('.fit>span');if(t&&t.getBoundingClientRect().width>el.clientWidth)out.push('chữ tràn '+n);
        if(b.width<44||b.height<44)out.push('nhỏ '+n)}
      return out})()`);
    assert(!bad.length, bad.join(', '));
  };

  for (const [lang, w, h, tag] of [['VN', 390, 844, '390-vi'], ['DE', 375, 667, '375-de'], ['FR', 375, 667, '375-fr'], ['JP', 375, 667, '375-ja']]) {
    await step(`${tag}: bảng Tạm dừng`, async () => {
      await open(lang, w, h);
      await enter();
      await pause();
      await check();
      await shot(`${tag}-pause`);
      await click('[data-act="abandon"]');
      await sleep(200);
      await check();
      await shot(`${tag}-pause-confirm`);
    });
  }

  await step('công tắc âm thanh, ×, Tiếp tục, huỷ Từ bỏ', async () => {
    await open('VN', 390, 844);
    await enter();
    await pause();
    for (const key of ['sound', 'music']) {
      const before = (await saved())[key] ?? true;
      await click(`[data-toggle="${key}"]`);
      assert((await saved())[key] === !before, `không đổi ${key}`);
    }
    await click('[data-act="abandon"]');
    await click('[data-act="abandon-no"]');
    await click('[data-act="close-pause"]');
    assert(!(await evaluate(`!!document.querySelector('.pause')`)), '× không đóng');
    await pause();
    await click('[data-act="resume"]');
    assert(!(await evaluate(`!!document.querySelector('.pause')`)), 'Tiếp tục không đóng');
  });

  await step('Trang chủ lưu trận, Chơi tiếp nối lại', async () => {
    await pause();
    await click('[data-act="home"]');
    await waitFor(`document.querySelector('.title')`);
    const active = (await saved()).activeBattle;
    assert(active?.stageId === '1-3' && active.rest.phase === 'battle', 'không lưu');
    await sleep(600);
    await click('.btn.play');
    await waitFor(`document.querySelector('.pause')`);
    assert((await evaluate(`window.__battle.state.cells.filter(c=>c.unit).length`)) === 1, 'mất quân');
  });

  for (const [lang, w, h, tag] of [['VN', 390, 844, '390-vi'], ['DE', 375, 667, '375-de']]) {
    for (const won of [true, false]) {
      await step(`${tag}: bảng ${won ? 'Thắng' : 'Thua'}`, async () => {
        await open(lang, w, h);
        await enter();
        await evaluate(won ? `(()=>{const s=window.__battle.state;s.wave=s.level.waves.length-1;s.queue=[];s.enemies=[];return 1})()` : `(window.__battle.state.gateHp=0,1)`);
        if (won) await evaluate(`new Promise(r=>setTimeout(()=>{const s=window.__battle.state;s.queue=[];s.enemies=[];r(1)},200))`);
        await waitFor(`document.querySelector('.result')`, 8000);
        await sleep(700);
        await check();
        await shot(`${tag}-${won ? 'win' : 'lose'}`);
        await click('[data-act="home"]');
        await waitFor(`document.querySelector('.title')`);
      });
    }
  }
});
