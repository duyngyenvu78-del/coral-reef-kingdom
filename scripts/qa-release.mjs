// QA trước phát hành (cần `npm run build`): 12 ngôn ngữ, 6 cỡ màn, bấm đúp, hồi quy lưu trận, xoay màn, khung hình.
// Dùng: node scripts/qa-release.mjs [thư_mục_ảnh]
import { assert, run, sleep } from './cdp.mjs';

const OUT = process.argv[2] ?? '/dev/shm/crk-qa';
const ALL = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
const rich = { version: 4, ftueDone: true, pearls: 3000, shells: 200, unlockedStage: '2-5', stars: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '2-4': 2 } };
const full = { ...rich, unlockedStage: '5-5', chapterClearCount: ALL, stars: { ...rich.stars, '5-4': 3, '5-5': 3, '3-1': 3 } };

const only = new RegExp(process.env.QA_ONLY ?? '');

await run(OUT, async ({ base, send, evaluate, waitFor, tap, click, shot, step: every, resize }) => {
  const step = (name, fn) => (only.test(name) ? every(name, fn) : undefined);
  const saved = () => evaluate(`JSON.parse(localStorage.getItem('crk.save'))`);
  const exists = (sel) => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`);
  const state = (expr) => evaluate(`(()=>{const s=window.__battle.state;return ${expr}})()`);
  const ready = async () => {
    await waitFor(`document.querySelector('.title')`);
    await evaluate('document.fonts.ready.then(() => 1)');
    await sleep(600);
  };
  const open = async (query, w, h, save = rich) => {
    await resize(w, h);
    await send('Page.navigate', { url: `${base}favicon.svg` });
    await sleep(120);
    await evaluate(`localStorage.clear(); ${save ? `localStorage.setItem('crk.save', ${JSON.stringify(JSON.stringify(save))})` : ''}`);
    await send('Page.navigate', { url: `${base}${query}` });
    await ready();
  };
  const reload = async () => {
    await send('Page.reload');
    await sleep(300);
    await ready();
  };
  /** Trong khung, nút ≥44px, chữ không tràn, khung không bị kéo giãn. */
  const layout = async (tag) => {
    const out = await evaluate(`(()=>{const out=[];const f=document.querySelector('.frame').getBoundingClientRect();
      if(f.width>1025||document.documentElement.scrollWidth>innerWidth+1)out.push('khung giãn '+Math.round(f.width));
      const veils=document.querySelectorAll('.veil');const root=veils[veils.length-1]??document.querySelector('.screen');
      for(const el of root.querySelectorAll('button')){const b=el.getBoundingClientRect();if(!b.width)continue;
        if(b.width<43.5||b.height<43.5)out.push('nút nhỏ '+el.className);
        if(!el.closest('.voyage,.modal-body,.shop-tabs')&&(b.left<f.left-1||b.right>f.right+1||b.bottom>f.bottom+1||b.top<f.top-1))out.push('lọt khung '+el.className)}
      for(const el of root.querySelectorAll('.fit')){const t=el.firstElementChild.getBoundingClientRect().width;if(t>el.getBoundingClientRect().width+1.5)out.push('tràn chữ '+el.textContent)}
      for(const el of root.querySelectorAll('.good,.mission,.daily-chest,.btn,.modal-body')){if(el.scrollWidth>el.clientWidth+2)out.push('tràn ngang '+el.className+' '+el.textContent.slice(0,30))}
      return out})()`);
    assert(!out.length, `${tag}: ${[...new Set(out)].slice(0, 4).join(' | ')}`);
  };
  const closeSheet = async () => {
    await click('[data-act="close"]');
    await sleep(200);
  };
  const toMap = async () => {
    await click('.subrow .btn.teal');
    await waitFor(`document.querySelector('.map')`);
    await sleep(600);
  };
  const enter = async (stage) => {
    await toMap();
    await click(stage === 'endless' ? '[data-stage="endless"]' : `[data-stage="${stage}"]`);
    await waitFor(`window.__battle && document.querySelector('.battle')`);
    await sleep(800);
  };
  /** Hai lần chạm cách nhau ~60ms như người dùng bấm vội. */
  const spam = (selector, gap = 60) =>
    evaluate(`new Promise(r=>{const q=${JSON.stringify(selector)};document.querySelector(q).click();setTimeout(()=>{document.querySelector(q)?.click();setTimeout(()=>r(1),250)},${gap})})`);

  // ── Ngôn ngữ ──
  const LANGS = [['vi', 'country=VN'], ['en', 'country=US'], ['de', 'country=DE'], ['fr', 'country=FR'], ['ja', 'country=JP'], ['ko', 'country=KR'], ['zh-CN', 'country=CN'], ['zh-TW', 'lang=zh-TW'], ['th', 'country=TH'], ['id', 'country=ID'], ['es', 'country=ES'], ['pt', 'country=BR']];
  for (const [lang, query] of LANGS) {
    await step(`${lang} 375×667: Title, Shop 5 tab, Đội quân, Nhiệm vụ, Trận`, async () => {
      await open(`?${query}&debug=1`, 375, 667, full);
      assert((await evaluate('document.documentElement.lang')) === lang, `lang ${await evaluate('document.documentElement.lang')}`);
      await layout('title');
      await shot(`${lang}-title`);
      await click('[data-nav="shop"]');
      await waitFor(`document.querySelector('.sheet.shop')`);
      for (const tab of ['gear', 'board', 'unit', 'fx', 'packs']) {
        await click(`[data-tab="${tab}"]`);
        await sleep(150);
        await layout(`shop ${tab}`);
        if (tab === 'gear' || tab === 'packs') await shot(`${lang}-shop-${tab}`);
      }
      await closeSheet();
      await click('.btn.violet.nav');
      await waitFor(`document.querySelector('.sheet.army')`);
      await sleep(200);
      await layout('army');
      await shot(`${lang}-army`);
      await closeSheet();
      await click('[data-nav="missions"]');
      await waitFor(`document.querySelector('.sheet.missions')`);
      await layout('missions');
      await closeSheet();
      await enter('1-3');
      await click('.btn.summon');
      await sleep(300);
      await layout('battle');
      await shot(`${lang}-battle`);
    });
  }

  await step('đổi ngôn ngữ thủ công thắng ?country, <html lang> và title đổi ngay', async () => {
    await open('?country=JP', 390, 844);
    await click('.screen.title .tools .btn:nth-child(2)');
    await waitFor(`document.querySelector('[lang="de"], [data-lang="de"]')`);
    await click('[data-lang="de"], button[lang="de"]');
    await waitFor(`document.documentElement.lang === 'de'`);
    await reload();
    assert((await evaluate('document.documentElement.lang')) === 'de' && (await evaluate('document.title')) === 'Königreich Korallenriff', 'không giữ lựa chọn');
  });

  // ── Cỡ màn ──
  for (const [w, h] of [[375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900]]) {
    await step(`${w}×${h}: Title, Bản đồ, Trận`, async () => {
      await open('?country=VN&debug=1', w, h, full);
      await layout('title');
      await shot(`${w}x${h}-title`);
      await enter('1-3');
      await click('.btn.summon');
      await sleep(300);
      await layout('battle');
      await shot(`${w}x${h}-battle`);
    });
  }

  // ── Bấm đúp ──
  await step('bấm đúp: mua đạo cụ và nâng cấp chỉ tính một lần', async () => {
    await open('?country=VN', 390, 844);
    await click('[data-nav="shop"]');
    await waitFor(`document.querySelector('[data-item="hammer"] [data-qty="1"]')`);
    await spam('[data-item="hammer"] [data-qty="1"]');
    let s = await saved();
    assert(s.consumables.hammer === 1 && s.pearls === 2910, `búa ${s.consumables.hammer}, ngọc ${s.pearls}`);
    await closeSheet();
    await click('.btn.violet.nav');
    await waitFor(`document.querySelector('[data-act="upgrade"]')`);
    await spam('[data-unit="turtle"] [data-act="upgrade"]');
    s = await saved();
    assert(s.unitUpgrades.turtle === 2 && s.pearls === 2850, `cấp ${s.unitUpgrades.turtle}, ngọc ${s.pearls}`);
  });

  await step('bấm đúp: nhận nhiệm vụ một lần', async () => {
    await open('?country=VN', 390, 844);
    await click('[data-nav="missions"]');
    await waitFor(`document.querySelector('.mission')`);
    await sleep(200);
    const daily = (await saved()).dailyMissions;
    const done = { ...rich, dailyMissions: { ...daily, progress: Object.fromEntries(daily.ids.map((id) => [id, 99])) } };
    await open('?country=VN', 390, 844, done);
    await click('[data-nav="missions"]');
    await waitFor(`document.querySelector('[data-act="claim"]:not([disabled])')`);
    await spam('[data-act="claim"]:not([disabled])');
    const s = await saved();
    assert(s.dailyMissions.claimed.length === 1 && s.pearls === 3040, `${s.dailyMissions.claimed.length} lần, ngọc ${s.pearls}`);
  });

  await step('bấm đúp: video nhận thưởng trong Shop cộng một lần', async () => {
    await open('?country=VN', 390, 844);
    await click('[data-nav="shop"]');
    await waitFor(`document.querySelector('[data-gift="pearls"] [data-act="video"]')`);
    await spam('[data-gift="pearls"] [data-act="video"]');
    await sleep(3800);
    const s = await saved();
    assert(s.pearls === 3060 && s.adDailyCounts.counts.shopPearls === 1, `ngọc ${s.pearls}, lượt ${s.adDailyCounts.counts.shopPearls}`);
  });

  await step('bấm đúp: Triệu Hồi trừ đúng tiền, Xuất Trận chỉ một sóng', async () => {
    await open('?country=VN&debug=1', 390, 844);
    await enter('1-3');
    const before = await state('[s.pearls, s.cells.filter(c=>c.unit).length]');
    await spam('.controls .btn.summon');
    const after = await state('[s.pearls, s.cells.filter(c=>c.unit).length, s.stats.summons]');
    const units = after[1] - before[1];
    assert(units >= 1 && units <= 2 && before[0] - after[0] > 0, `quân +${units}, ngọc -${before[0] - after[0]}`);
    const wave = await state('s.wave');
    await spam('.controls .btn.coral');
    const now = await state('[s.wave, s.phase]');
    assert(now[1] === 'battle' && now[0] - wave <= 1, `sóng ${wave} → ${now[0]} (${now[1]})`);
    return `triệu hồi +${units}, sóng ${wave}→${now[0]}`;
  });

  await step('bấm đúp: ×2 thưởng và Cá Voi Xanh chỉ một lần', async () => {
    await open('?country=VN&debug=1', 390, 844);
    await enter('1-3');
    await click('.btn.summon');
    await click('.controls .btn.coral');
    await state('(s.gateHp=0,1)');
    await waitFor(`document.querySelector('[data-act="whale"]')`);
    await sleep(500);
    await spam('[data-act="whale"]');
    await sleep(3800);
    let s = await saved();
    assert(s.adDailyCounts.counts.whale === 1 && (await state('s.gateHp > 0 && s.phase === "battle"')), 'Cá Voi không đúng một lần');
    await state('(s.wave=s.level.waves.length-1,s.queue=[],s.enemies=[],1)');
    await waitFor(`document.querySelector('[data-act="double"]')`, 9000);
    await sleep(600);
    const before = (await saved()).pearls;
    await spam('[data-act="double"]');
    await sleep(3800);
    s = await saved();
    assert(s.adDailyCounts.counts.double === 1, `×2 tính ${s.adDailyCounts.counts.double} lần`);
    return `ngọc ${before} → ${s.pearls}`;
  });

  // ── Hồi quy FTUE và lưu trận ──
  await step('Xem lại hướng dẫn khi đang dở màn khác: mở 1-1 bước 1; × tắt hẳn', async () => {
    await open('?country=VN&debug=1', 390, 844);
    await enter('1-3');
    await click('.btn.summon');
    await click('.controls .btn.coral');
    await sleep(500);
    await reload();
    assert((await saved()).activeBattle?.stageId === '1-3', 'không lưu 1-3');
    await click('.screen.title .tools .btn:nth-child(4)');
    await waitFor(`document.querySelector('.modal .btn.pale.wide, .sheet .btn.pale.wide')`);
    await click('.modal .btn.pale.wide, .sheet .btn.pale.wide');
    await waitFor(`document.querySelector('.battle .ftue-hand.tap')`);
    assert((await state('s.level.id')) === '1-1' && !(await saved()).ftueDone, 'không phải 1-1');
    await click('.ftue-skip');
    await sleep(200);
    assert((await saved()).ftueDone && !(await exists('.ftue')), '× không tắt');
    await reload();
    assert((await saved()).ftueDone, '× không giữ sau khi mở lại');
  });

  for (const stage of ['3-2', 'endless']) {
    await step(`tải lại giữa trận ${stage}: Chơi tiếp khôi phục sóng và đội hình`, async () => {
      await open('?country=VN&debug=1', 390, 844, full);
      await enter(stage);
      for (let i = 0; i < 3; i++) await click('.btn.summon');
      await click('.controls .btn.coral');
      await sleep(1200);
      await evaluate(`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))`);
      await sleep(300);
      assert(await exists('.pause'), 'ẩn tab không tạm dừng');
      const before = await state('[s.level.id, s.wave, s.cells.filter(c=>c.unit).length]');
      await reload();
      await click('.btn.play');
      await waitFor(`window.__battle && document.querySelector('.pause')`);
      const after = await state('[s.level.id, s.wave, s.cells.filter(c=>c.unit).length]');
      assert(JSON.stringify(before) === JSON.stringify(after), `${before} ≠ ${after}`);
      return `màn/sóng/quân ${after.join('/')}`;
    });
  }

  // ── Xoay màn ──
  for (const [a, b] of [[[390, 844], [844, 390]], [[768, 1024], [1024, 768]]]) {
    await step(`xoay giữa trận ${a.join('×')} ↔ ${b.join('×')}`, async () => {
      await open('?country=VN&debug=1', ...a);
      await enter('1-3');
      for (let i = 0; i < 3; i++) await click('.btn.summon');
      await click('.controls .btn.coral');
      for (const [w, h] of [b, a]) {
        await resize(w, h);
        await sleep(600);
        await layout(`${w}×${h}`);
        const c = await evaluate(`(()=>{const e=document.querySelector('canvas.field'),r=e.getBoundingClientRect();return [r.width,r.height,e.width/r.width]})()`);
        assert(c[0] > 200 && c[1] > 150 && Math.abs(c[2] - 2) < 0.05, `canvas ${c}`);
        await shot(`rotate-${w}x${h}`);
      }
      assert((await state('s.cells.filter(c=>c.unit).length')) === 3, 'mất quân');
    });
  }

  await step('công tắc Tiếng động và Nhạc nền đổi bản lưu', async () => {
    await open('?country=VN', 390, 844);
    await click('.screen.title .tools .btn:nth-child(4)');
    await waitFor(`document.querySelectorAll('[role="switch"]').length >= 2`);
    for (const [i, key] of [[0, 'sound'], [1, 'music']]) {
      const before = (await saved())[key] ?? true;
      await evaluate(`document.querySelectorAll('[role="switch"]')[${i}].click()`);
      await sleep(150);
      assert((await saved())[key] === !before, `không đổi ${key}`);
    }
  });

  await step('/api/geo lỗi: vẫn vào game bằng ngôn ngữ máy, không lỗi console', async () => {
    await open('', 390, 844, null);
    return `lang=${await evaluate('document.documentElement.lang')}`;
  });

  await step('manifest và icon tải được', async () => {
    const bad = await evaluate(`(async()=>{const m=await (await fetch('/manifest.webmanifest')).json();
      const urls=[...m.icons.map(i=>i.src),...[...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon],link[rel=manifest]')].map(l=>l.href),'/assets/sprites/manifest.json'];
      const out=[];for(const u of urls){const r=await fetch(u);if(!r.ok||r.headers.get('content-type')?.includes('text/html'))out.push(u)}return out})()`);
    assert(!bad.length, bad.join(', '));
  });

  // ── Khung hình ──
  const frames = () =>
    evaluate(`new Promise(done=>{const d=[];let last=performance.now();const end=last+4000;
      const f=(now)=>{d.push(now-last);last=now;if(now<end)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);
        done('trung vị '+d[d.length>>1].toFixed(1)+' ms, p95 '+d[Math.floor(d.length*.95)].toFixed(1)+' ms, '+(d.length/4).toFixed(0)+' fps')}};requestAnimationFrame(f)})`);
  for (const rate of [1, 4]) {
    await step(`khung hình Title đủ 5 công trình (CPU chậm ×${rate})`, async () => {
      await open('?country=VN', 390, 844, full);
      await send('Emulation.setCPUThrottlingRate', { rate });
      const info = await frames();
      await send('Emulation.setCPUThrottlingRate', { rate: 1 });
      return info;
    });
    await step(`khung hình 5-5 đông quân + trùm (CPU chậm ×${rate})`, async () => {
      await open('?country=VN&debug=1', 390, 844, full);
      await enter('5-5');
      await state('(s.pearls=99999,1)');
      for (let i = 0; i < 20; i++) await evaluate(`document.querySelector('.controls .btn.summon').click()`);
      await state('(s.wave=s.level.waves.length-1,s.gateHp=1e7,1)');
      await click('.controls .btn.coral');
      await sleep(3500);
      await shot(`perf-5-5-x${rate}`);
      await send('Emulation.setCPUThrottlingRate', { rate });
      const info = await frames();
      await send('Emulation.setCPUThrottlingRate', { rate: 1 });
      return `${info}; ${await state('s.cells.filter(c=>c.unit).length+" quân, "+s.enemies.map(e=>e.kind).join("+")')}`;
    });
  }
});
