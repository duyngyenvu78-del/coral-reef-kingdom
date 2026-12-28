// Chụp kiểm chứng bằng Chrome có sẵn (cần `npm run build`). Dùng: node scripts/shots.mjs [thư_mục_ảnh]
import { assert, run, sleep } from './cdp.mjs';

const OUT = process.argv[2] ?? '/dev/shm/crk-shots';

await run(OUT, async ({ base, send, evaluate, waitFor, tap, click, shot, step, resize }) => {
  const open = async (query, w = 390, h = 844, save = null) => {
    await resize(w, h);
    await send('Page.navigate', { url: `${base}favicon.svg` });
    await sleep(150);
    await evaluate(`localStorage.clear(); ${save ? `localStorage.setItem('crk.save', ${JSON.stringify(JSON.stringify(save))})` : ''}`);
    await send('Page.navigate', { url: `${base}${query}` });
    await waitFor(`document.querySelector('.title')`);
    await evaluate('document.fonts.ready.then(() => 1)');
    await sleep(1100);
  };
  const go = async (selector, screen) => {
    await click(selector);
    await waitFor(`document.querySelector('${screen}')`);
    await sleep(800);
  };
  /** Một dòng, nằm trong khung, nút ≥44px, không cuộn ngang. */
  const layout = async () => {
    const out = await evaluate(`(()=>{const out=[];const f=document.querySelector('.frame').getBoundingClientRect();
      const root=document.querySelector('.veil')??document.querySelector('.screen');
      for(const el of root.querySelectorAll('button')){const b=el.getBoundingClientRect();
        if(b.width<43.5||b.height<43.5)out.push('nút nhỏ '+el.className+' '+Math.round(b.width)+'x'+Math.round(b.height));
        if(!el.closest('.voyage,.modal-body,.shop-tabs')&&(b.left<f.left-1||b.right>f.right+1||b.bottom>f.bottom+1||b.top<f.top-1))out.push('lọt khung '+el.className)}
      for(const el of root.querySelectorAll('.fit')){const k=el.firstElementChild;const r=document.createRange();r.selectNodeContents(k);
        if(k.getBoundingClientRect().width>el.getBoundingClientRect().width+1)out.push('tràn chữ '+k.textContent);
        if(new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size>1)out.push('rớt dòng '+k.textContent)}
      const boxes=[...document.querySelectorAll('.screen.title>.topbar,.screen.title>.logo-block,.screen.title>.actions')].map(e=>e.getBoundingClientRect());
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push('khối đè nhau '+i+'/'+j)}
      if(document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight)out.push('trang cuộn');
      return out})()`);
    assert(!out.length, out.slice(0, 4).join(' | '));
  };
  const info = () => evaluate(`(()=>{const s=document.querySelector('.stage');const f=document.querySelector('.frame').getBoundingClientRect();
    return \`khung \${Math.round(f.width)}x\${Math.round(f.height)}, lang=\${document.documentElement.lang}, "\${document.title}"\${s?', vùng cảnh '+s.offsetWidth+'x'+s.offsetHeight:''}\`})()`);
  const saved = () => evaluate(`JSON.parse(localStorage.getItem('crk.save'))`);

  await step('splash không trắng', async () => {
    await resize(390, 844);
    await send('Page.navigate', { url: `${base}?lang=vi` });
    await waitFor(`document.querySelector('.splash.ready')`);
    await sleep(300);
    await shot('390-splash');
  });
  await step('390 title VN', async () => {
    await open('?country=VN');
    assert((await evaluate('document.documentElement.lang')) === 'vi', 'sai lang');
    await shot('390-title-vi');
    await layout();
    assert((await saved()) === null, '?country làm bẩn localStorage');
    return info();
  });
  await step('390 settings (12 ngôn ngữ + Auto)', async () => {
    await click('[aria-label="Cài đặt"]');
    await sleep(400);
    assert((await evaluate(`document.querySelectorAll('.btn.lang').length`)) === 13, 'thiếu ngôn ngữ');
    await layout();
    await shot('390-settings');
  });
  await step('đổi ngôn ngữ tức thì, lưu manual, giữ sau reload', async () => {
    await click('.btn.lang[lang="th"]');
    await waitFor(`document.documentElement.lang === 'th'`);
    const s = await saved();
    assert(s.localeMode === 'manual' && s.manualLocale === 'th', JSON.stringify(s));
    await send('Page.navigate', { url: `${base}?country=JP` });
    await waitFor(`document.querySelector('.title')`);
    assert((await evaluate('document.documentElement.lang')) === 'th', 'manual không thắng geo');
  });
  await step('đặt lại dữ liệu cần 2 bước', async () => {
    await open('?country=VN', 390, 844, { version: 1, pearls: 999 });
    await click('[aria-label="Cài đặt"]');
    await click('.modal-body > .btn.coral');
    assert((await saved()).pearls === 999, 'xoá ngay bước 1');
    await click('.confirm .btn.coral');
    await sleep(300);
    assert((await saved())?.pearls !== 999, 'chưa xoá');
  });
  await step('390 title JP', async () => {
    await open('?country=JP');
    assert((await evaluate('document.documentElement.lang')) === 'ja', 'sai lang');
    await shot('390-title-ja');
    await layout();
    return info();
  });
  await step('390 map', async () => {
    await open('?country=VN');
    await go('.subrow .btn.teal', '.map');
    assert((await evaluate(`document.querySelectorAll('.node:not(:disabled)').length`)) === 1, 'khoá mềm sai');
    await layout();
    await shot('390-map');
    await evaluate(`document.querySelector('.voyage').scrollTop = 9999`);
    await sleep(200);
    await shot('390-map-end');
  });
  await step('390 battle preview từ 1-1', async () => {
    await evaluate(`document.querySelector('.voyage').scrollTop = 0`);
    await go('.node.current', '.battle');
    await layout();
    await shot('390-battle');
  });
  await step('Đội quân, Cửa hàng, ?, địa cầu đều mở được', async () => {
    await open('?country=VN');
    for (const sel of ['.subrow .btn.violet', '.subrow .btn.gold', '[aria-label="Trợ giúp"]', '[aria-label="Ngôn ngữ"]']) {
      await click(sel);
      await waitFor(`document.querySelector('.modal')`);
      await sleep(250);
      await layout();
      if (sel.includes('gold')) await shot('390-shop');
      await click('.modal > header .btn');
    }
  });
  for (const [w, h] of [[375, 667], [430, 932], [768, 1024], [1024, 768]]) {
    await step(`${w}x${h} title + battle`, async () => {
      await open('?country=VN', w, h);
      await shot(`${w}-title`);
      await layout();
      const i = await info();
      await go('.btn.play', '.battle');
      await shot(`${w}-battle`);
      await layout();
      return i;
    });
  }
  for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 720]]) {
    await step(`desktop ${w}x${h} đóng khung giữa`, async () => {
      await open('?country=VN', w, h);
      await shot(`${w}-title`);
      await layout();
      const f = await evaluate(`(()=>{const f=document.querySelector('.frame').getBoundingClientRect();return [f.width,f.left,innerWidth-f.right]})()`);
      assert(f[0] <= 480 && Math.abs(f[1] - f[2]) < 2, `khung ${f}`);
      return info();
    });
  }
  await step('chơi tiếp khi đã có tiến trình', async () => {
    await open('?country=VN', 390, 844, { version: 1, unlockedStage: '2-3', stars: { '1-1': 3, '1-2': 2 } });
    await shot('390-continue');
    await layout();
    return evaluate(`document.querySelector('.btn.play').innerText.replace('\\n', ' / ')`);
  });
  for (const lang of ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt']) {
    await step(`375x667 ${lang}: title + map không tràn chữ`, async () => {
      await open(`?lang=${lang}`, 375, 667);
      await shot(`375-lang-${lang}`);
      await layout();
      assert((await saved()) === null, '?lang làm bẩn localStorage');
      await go('.subrow .btn.teal', '.map');
      await layout();
    });
  }

  // ───────── Prompt 2: trận đấu ─────────
  const vets = { version: 2, ftueDone: true, pearls: 120, shells: 5, unlockedStage: '2-5', stars: { '1-1': 3 } };
  const state = (expr) => evaluate(`(()=>{const b=__battle.state;return ${expr}})()`);
  const spot = (i) => evaluate(`(()=>{const p=__battle.cellPos(${i}),r=document.querySelector('.field').getBoundingClientRect();return {x:r.left+p.x,y:r.top+p.y}})()`);
  const mouse = (type, p, buttons = 1) => send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons, clickCount: 1 });
  const dragTo = async (a, z) => {
    await mouse('mousePressed', a);
    for (let i = 1; i <= 6; i++) await mouse('mouseMoved', { x: a.x + ((z.x - a.x) * i) / 6, y: a.y + ((z.y - a.y) * i) / 6 });
    await mouse('mouseReleased', z, 0);
    await sleep(150);
  };
  const centerOf = (sel) => evaluate(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  /** Vào thẳng một màn qua Bản đồ. */
  const enter = async (id, { w = 390, h = 844, lang = 'country=VN', save = vets } = {}) => {
    await open(`?${lang}&debug=1`, w, h, save);
    await go('.subrow .btn.teal', '.map');
    await evaluate(`document.querySelector('[data-stage="${id}"]').scrollIntoView({block:'center'})`);
    await sleep(200);
    await evaluate(`document.querySelector('[data-stage="${id}"]').click()`);
    await waitFor(`window.__battle && document.querySelector('.battle')`);
    await sleep(900);
  };
  /** Xếp sẵn đội hình nhiều cấp để chụp. */
  const squad = (list) => state(`(()=>{for(const [i,kind,tier] of ${JSON.stringify(list)})b.cells[i].unit={id:b.nextId++,kind,tier,hp:1e6,cooldown:0.3,stun:0,down:false,attackedAt:-9,bornAt:0};return 1})()`);
  const SQUAD = [[5, 'turtle', 1], [6, 'turtle', 2], [7, 'lobster', 3], [8, 'lobster', 1], [10, 'octopus', 4], [12, 'turtle', 3], [16, 'seahorse', 5], [17, 'octopus', 2], [18, 'seahorse', 2]];
  const battleLayout = async () => {
    await layout();
    const bad = await evaluate(`(()=>{const out=[];const f=document.querySelector('.frame').getBoundingClientRect();
      const boxes=[...document.querySelectorAll('.hud-top>*,.dock .btn,.dock .tab')].map(e=>[e.className,e.getBoundingClientRect()]);
      for(const [n,b] of boxes)if(b.left<f.left-1||b.right>f.right+1||b.bottom>f.bottom+1||b.top<f.top-1)out.push('lọt khung '+n);
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i][1],b=boxes[j][1];
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push('đè nhau '+boxes[i][0]+' / '+boxes[j][0])}
      const c=document.querySelector('.field').getBoundingClientRect();
      for(const i of [0,4,15,19]){const p=__battle.cellPos(i),x=c.left+p.x,y=c.top+p.y;
        if(document.elementFromPoint(x,y)!==document.querySelector('.field'))out.push('ô '+i+' bị che')}
      return out})()`);
    assert(!bad.length, bad.slice(0, 4).join(' | '));
    // tên Boss phải nổi trên canvas, hàng icon một dòng
    const hud = await evaluate(`(()=>{const out=[];const n=document.querySelector('.boss .fit>span');
      if(n){const r=n.getBoundingClientRect();document.querySelector('.boss').style.pointerEvents='auto';
        if(!document.querySelector('.boss').contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))out.push('tên Boss bị che');
        document.querySelector('.boss').style.pointerEvents=''}
      const mids=[...document.querySelectorAll('.chips>*')].map(e=>{const r=e.getBoundingClientRect();return r.top+r.height/2});if(mids.length&&Math.max(...mids)-Math.min(...mids)>6)out.push('icon rớt dòng');
      return out})()`);
    assert(!hud.length, hud.join(' | '));
  };

  await step('FTUE: 3 bước không chữ, không lớp tối, đủ UI, rồi tắt vĩnh viễn', async () => {
    await open('?country=VN&debug=1');
    await go('.btn.play', '.battle');
    await waitFor(`document.querySelector('.ftue')`);
    const clean = async (n) => {
      await sleep(600);
      const r = await evaluate(`({text:document.querySelector('.ftue').textContent.trim(),veil:!!document.querySelector('.veil'),pe:getComputedStyle(document.querySelector('.ftue')).pointerEvents,ctl:document.querySelectorAll('.controls .btn').length,skip:!!document.querySelector('.ftue-skip')})`);
      assert(r.text === '' && !r.veil && r.pe === 'none' && r.ctl === 4 && r.skip, `bước ${n}: ${JSON.stringify(r)}`);
      await battleLayout();
      await shot(`390-ftue-${n}`);
    };
    await clean(1);
    await click('.summon');
    const units = await state(`b.cells.map((c,i)=>c.unit?[i,c.unit.kind,c.unit.tier]:null).filter(Boolean)`);
    assert(JSON.stringify(units) === '[[6,"turtle",1],[7,"turtle",1]]', `triệu hồi đầu: ${JSON.stringify(units)}`);
    await clean(2);
    await dragTo(await spot(6), await spot(7));
    assert((await state('b.cells[7].unit.tier')) === 2, 'kéo-thả không ghép');
    await clean(3);
    await click('.controls .btn.coral');
    await sleep(300);
    assert(!(await evaluate(`document.querySelector('.ftue')`)) && (await saved()).ftueDone, 'chưa tắt');
    await enter('1-1', { save: await saved() });
    assert(!(await evaluate(`document.querySelector('.ftue')`)), 'hiện lại');
  });
  await step('FTUE: nút × tắt ngay; "Xem lại hướng dẫn" mở lại 1-1', async () => {
    await open('?country=VN&debug=1', 390, 844, vets);
    await click('[aria-label="Cài đặt"]');
    await waitFor(`document.querySelector('.modal-body .btn.wide')`);
    await evaluate(`[...document.querySelectorAll('.modal-body .btn.wide')][0].click()`);
    await waitFor(`document.querySelector('.ftue')`);
    await click('.ftue-skip');
    assert(!(await evaluate(`document.querySelector('.ftue')`)) && (await saved()).ftueDone, 'không tắt');
  });
  await step('thao tác thật: chạm-chạm, hoán đổi, Thu Hồi, bàn đầy không trừ ngọc', async () => {
    await enter('1-2');
    await state(`(b.pearls=999,1)`);
    await squad([[0, 'turtle', 1], [1, 'turtle', 1], [2, 'lobster', 1]]);
    await sleep(200);
    const tap2 = async (a, z) => {
      for (const i of [a, z]) {
        const p = await spot(i);
        await tap(p.x, p.y);
      }
    };
    await tap2(0, 1);
    assert((await state('b.cells[1].unit?.tier')) === 2 && (await state('!b.cells[0].unit')), 'chạm-chạm không ghép');
    await tap2(2, 12);
    assert((await state(`b.cells[12].unit?.kind`)) === 'lobster', 'không dời được');
    const before = await state('b.pearls');
    await dragTo(await spot(12), await centerOf('.recover'));
    assert((await state('!b.cells[12].unit')) && (await state('b.pearls')) === before + 6, 'kéo vào Thu Hồi');
    const p = await spot(1);
    await tap(p.x, p.y);
    await click('.recover');
    assert((await state('!b.cells[1].unit')) && (await state('b.pearls')) === before + 18, 'chạm Thu Hồi');
    await squad(Array.from({ length: 20 }, (_, i) => [i, i % 2 ? 'turtle' : 'seahorse', 1]));
    await sleep(150);
    const rich = await state('b.pearls');
    await click('.summon');
    assert((await state('b.pearls')) === rich, 'bàn đầy vẫn trừ ngọc');
    await shot('390-full-hint');
  });
  await step('cấp C1→C5 + giữa trận: tia sáng, cầu mực, Cua Đá, Cá Kiếm, Vỏ Sò Ngọc', async () => {
    await enter('2-2');
    await squad(SQUAD);
    await click('.controls .btn.coral');
    await state(`(()=>{const mk=(kind,x,y,hp)=>({id:b.nextId++,kind,x,y,hp,maxHp:hp,cooldown:1,slow:0,slowPower:0,freeze:0,age:3,special:9,shield:0,maxShield:0,hitAt:-9,attackedAt:-9,leaked:false,thaw:0,phase:1,mutant:false,guard:0});
      b.queue=[{at:99,kind:'crab'}];b.enemies.push(mk('stoneCrab',1.5,-1.1,4000),mk('swordfish',3.5,-2.2,3000),mk('jelly',2.5,-1.7,3000),mk('crab',0.5,-0.7,3000),mk('crab',4.5,-1.4,3000));b.charge=100;return 1})()`);
    await sleep(1300);
    await waitFor(`__battle.state.projectiles.length>0`, 4000);
    await sleep(150);
    await battleLayout();
    await shot('390-battle-mid');
    await evaluate(`document.querySelector('.speed').click()`);
    await sleep(100);
    assert(await evaluate(`document.querySelector('.speed .on').textContent==='×2'`), 'không đổi ×2');
  });
  await step('Quyền Trượng: kéo từ nút lên sân (Lốc) và chạm chọn (Khiên); Tạm dừng', async () => {
    const enemy = await state(`(b.charge=100, b.enemies[0].hp=1e5, b.stats.skills)`);
    await sleep(200);
    const target = await spot(2);
    await dragTo(await centerOf('.charge'), { x: target.x, y: target.y - 90 });
    assert((await state('b.stats.skills')) === enemy + 1, 'kéo thả Lốc không nổ');
    await sleep(250);
    await shot('390-vortex');
    await state('(b.charge=100,1)');
    await sleep(150);
    await click('.tab[aria-label="Khiên"]');
    await click('.charge');
    await tap(target.x, target.y - 60);
    assert((await state('b.gateShield')) > 0, 'Khiên không lên');
    await click('[aria-label="Tạm dừng"]');
    const t0 = await state('b.time');
    await sleep(500);
    assert((await state('b.time')) === t0, 'không dừng');
  });
  await step('modal 3 thẻ Chúc Phúc, chọn thẻ rồi về chuẩn bị', async () => {
    await enter('2-1');
    await squad(SQUAD);
    await state(`(b.blessings.push('bounceRay'),1)`);
    await click('.controls .btn.coral');
    await state('(b.queue=[],b.enemies=[],1)');
    await waitFor(`document.querySelectorAll('.blessing').length===3`);
    await sleep(600);
    await state(`(b.offers=['frostBubble','armorHammer','pearlRain'],1)`);
    await sleep(500);
    await layout();
    await shot('390-blessing');
    await click('.blessing[data-id="frostBubble"]');
    assert((await state('b.phase')) === 'prep' && (await evaluate(`!!document.querySelector('.synergies .badge.on')`)), 'Hợp Kích không hiện');
  });
  const boss = async (name, opts) => {
    await enter('2-5', opts);
    await squad(SQUAD);
    await state(`(b.wave=4,b.blessings.push('bounceRay','frostBubble','armorHammer'),1)`);
    await click('.controls .btn.coral');
    await waitFor(`__battle.state.enemies.some(e=>e.kind==='emperor')`);
    await state(`(()=>{const e=b.enemies.find(e=>e.kind==='emperor');e.y=-1.6;e.age=3;e.special=0.2;return 1})()`);
    await sleep(1500);
    await battleLayout();
    await shot(name);
  };
  await step('2-5 Boss Cua Hoàng Đế + Thủy Triều + Hợp Kích', async () => {
    await boss('390-boss');
    assert(await evaluate(`!!document.querySelector('.boss') && !!document.querySelector('.chip.tide')`), 'thiếu thanh Boss/Thủy Triều');
  });
  const finish = async (id, gate, name) => {
    await enter(id);
    await squad(SQUAD);
    await state(`(b.wave=b.level.waves.length-1,b.gateHp=b.level.gateHp*${gate},1)`);
    await click('.controls .btn.coral');
    await state(gate > 0 ? '(b.queue=[],b.enemies=[],1)' : '(1)');
    await waitFor(`document.querySelector('.result')`);
    await sleep(900);
    await layout();
    await shot(name);
  };
  await step('Chiến thắng 3★: thưởng, mở màn kế, Màn tiếp, Chơi tiếp đúng màn', async () => {
    await enter('1-2', { save: { ...vets, unlockedStage: '1-2', stars: { '1-1': 2 } } });
    await state(`(b.wave=b.level.waves.length-1,1)`);
    await click('.controls .btn.coral');
    await state('(b.queue=[],b.enemies=[],1)');
    await waitFor(`document.querySelector('.result')`);
    await sleep(900);
    await shot('390-win');
    const s = await saved();
    assert(s.stars['1-2'] === 3 && s.unlockedStage === '1-3' && s.pearls > 120 && s.shells > 5, JSON.stringify(s));
    await click('[data-act="next"]');
    await waitFor(`__battle.state.level.id==='1-3'`);
    await click('[aria-label="Tạm dừng"]');
    await click('[data-act="map"]');
    await waitFor(`document.querySelector('.map')`);
    await sleep(500);
    await click('[aria-label="Quay lại"]');
    await waitFor(`document.querySelector('.title')`);
    await sleep(500);
    const label = await evaluate(`document.querySelector('.play-sub').textContent`);
    assert(label === 'Vịnh Nắng · 1-3', label);
    await shot('390-continue');
  });
  await step('1★ và thua', async () => {
    await finish('1-4', 0.3, '390-win-1star');
    assert((await evaluate(`document.querySelectorAll('.big-stars .on').length`)) === 1, 'sai sao');
    await enter('1-1');
    await click('.controls .btn.coral');
    await state(`(b.gateHp=1,b.enemies.push({id:999,kind:'crab',x:0.5,y:4.2,hp:50,maxHp:50,cooldown:0,slow:0,slowPower:0,freeze:0,age:1,special:9,shield:0,maxShield:0,hitAt:-9,attackedAt:-9,leaked:false,thaw:0,phase:1,mutant:false,guard:0}),1)`);
    await waitFor(`document.querySelector('.result.lost')`);
    await sleep(300);
    await shot('390-lose');
    await click('[data-act="retry"]');
    await waitFor(`__battle.state.phase==='prep' && !document.querySelector('.result')`);
  });
  await step('?country=JP: chuẩn bị, giữa trận, Boss, Chúc Phúc', async () => {
    await boss('390-boss-ja', { lang: 'country=JP' });
    await state('(b.queue=[],b.enemies=[],b.wave=1,1)');
    await waitFor(`document.querySelectorAll('.blessing').length===3`);
    await sleep(500);
    await layout();
    await shot('390-blessing-ja');
  });
  for (const lang of ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt']) {
    await step(`375x667 ${lang}: trận đấu + 17 thẻ không tràn`, async () => {
      await enter('2-5', { w: 375, h: 667, lang: `lang=${lang}` });
      await battleLayout();
      await shot(`375-battle-${lang}`);
      await click('.controls .btn.coral');
      await state('(b.queue=[],b.enemies=[],1)');
      await waitFor(`document.querySelectorAll('.blessing').length===3`);
      for (const ids of [['haste', 'bounceRay', 'frostBubble'], ['armorHammer', 'coralArmor', 'pearlRain'], ['gateHeal', 'fastCharge', 'wideInk'], ['waveCrit', 'haste', 'bounceRay'], ['bigVortex', 'twinShell', 'counterSpike'], ['gateFrost', 'forkRay', 'quakeHammer'], ['tideCall', 'bigVortex', 'gateFrost']]) {
        await state(`(b.offers=${JSON.stringify(ids)},1)`);
        await sleep(450);
        await layout();
        assert(await evaluate(`[...document.querySelectorAll('.blessing')].every(e=>e.scrollWidth<=e.clientWidth+1)`), 'thẻ tràn ngang');
      }
    });
  }
  for (const [w, h] of [[375, 667], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [1280, 720]]) {
    await step(`${w}x${h} trận đấu`, async () => {
      await boss(`${w}x${h}-battle`, { w, h });
      const f = await evaluate(`(()=>{const f=document.querySelector('.frame').getBoundingClientRect();return [f.width,f.left,innerWidth-f.right]})()`);
      assert(f[0] <= 960 && Math.abs(f[1] - f[2]) < 2 && (w < 1200 || f[0] <= 480), `khung ${f}`);
      return `khung ${Math.round(f[0])}, ô ${await evaluate('Math.round(__battle.cellPos(17).size)')}px`;
    });
  }
  // Chơi trọn 1-1 chỉ bằng chuột, mỗi đợt sóng là một bước (≤30s).
  const playWave = async () => {
    for (let n = 0; n < 12; n++) {
      if (!(await state(`b.pearls>=Math.round(10+b.stats.summons*0.7)&&b.cells.some(c=>c.type==='normal'&&!c.unit)`))) break;
      await evaluate(`document.querySelector('.summon').click()`);
      await sleep(60);
    }
    for (let n = 0; n < 8; n++) {
      const pair = await state(`(()=>{for(let i=0;i<20;i++)for(let j=0;j<20;j++){const x=b.cells[i].unit,y=b.cells[j].unit;if(i!==j&&x&&y&&x.kind===y.kind&&x.tier===y.tier&&x.tier<5)return [i,j]}return null})()`);
      if (!pair) break;
      await dragTo(await spot(pair[0]), await spot(pair[1]));
    }
    await click('.controls .btn.coral');
    await waitFor(`document.querySelector('.speed')`);
    if (await evaluate(`document.querySelector('.speed .on').textContent==='×1'`)) await click('.speed');
    await waitFor(`__battle.state.phase!=='battle'`, 27000);
  };
  await step('chơi thật 1-1: đợt 1 (từ Title, có hướng dẫn)', async () => {
    await open('?country=VN&debug=1');
    await go('.btn.play', '.battle');
    await playWave();
  });
  for (const wave of [2, 3]) {
    await step(`chơi thật 1-1: chọn thẻ + đợt ${wave}`, async () => {
      await waitFor(`document.querySelector('.blessing')`);
      await click('.blessing');
      await waitFor(`!document.querySelector('.veil')`);
      await playWave();
    });
  }
  await step('chơi thật 1-1: bảng thắng và lưu tiến độ', async () => {
    await waitFor(`document.querySelector('.result.won')`);
    await sleep(500);
    await shot('390-real-win');
    const s = await saved();
    assert(s.unlockedStage === '1-2' && s.stars['1-1'] >= 1 && s.ftueDone, JSON.stringify(s));
    return `${s.stars['1-1']}★, ngọc ${s.pearls}, sò ${s.shells}`;
  });
  await step('ô Đá Ngầm (sẵn cho Chương 3): vẽ được, không đặt quân vào', async () => {
    await enter('1-2');
    await state(`(b.cells[6].type='rock',b.cells[8].type='rock',1)`);
    await squad([[11, 'turtle', 1]]);
    await sleep(300);
    await dragTo(await spot(11), await spot(6));
    assert(await state(`!b.cells[6].unit && !!b.cells[11].unit`), 'đặt được lên đá');
    await shot('390-rock');
  });
  // ───────── Prompt 3: chiến dịch 25 màn, Vực Thẳm, lưu giữa trận ─────────
  const allStars = Object.fromEntries([1, 2, 3, 4, 5].flatMap((c) => [1, 2, 3, 4, 5].map((n) => [`${c}-${n}`, c < 4 ? 3 : 2])));
  const champ = { ...vets, unlockedStage: '5-5', stars: allStars, bestEndlessWave: 17 };
  const invincible = () => state('(b.gateHp=b.level.gateHp=99999,1)');
  const bossWave = async (id, kind, y = -1.5, opts = {}) => {
    await enter(id, { save: champ, ...opts });
    await squad(SQUAD);
    await state('(b.cells.forEach(c=>{if(c.type==="rock")c.unit=null}),b.wave=b.level.waves.length-1,1)');
    await click('.controls .btn.coral');
    await waitFor(`__battle.state.enemies.some(e=>e.kind==='${kind}')`);
    await state(`(()=>{const e=b.enemies.find(e=>e.kind==='${kind}');e.y=${y};e.age=3;e.hp=e.maxHp=1e7;return 1})()`);
    await invincible();
  };
  const hold = (on) => evaluate(`__battle.hold(${on})`);
  await step('2-5: mai đỏ cam khi chưa dính mực ↔ nứt giáp khi dính mực', async () => {
    await bossWave('2-5', 'emperor', -1.2);
    await state(`(b.cells.forEach(c=>{if(c.unit&&c.unit.kind==='octopus')c.unit.cooldown=999}),1)`);
    await state(`(()=>{const e=b.enemies.find(e=>e.kind==='emperor');e.slow=0;e.special=99;return 1})()`);
    await sleep(700);
    assert((await evaluate(`document.querySelector('.boss').dataset.shelled`)) === 'true', 'không báo còn mai');
    await battleLayout();
    await shot('390-boss-shelled');
    await state(`(()=>{const e=b.enemies.find(e=>e.kind==='emperor');e.slow=30;e.slowPower=0.3;e.shield=e.maxShield*0.5;return 1})()`);
    await sleep(700);
    assert((await evaluate(`document.querySelector('.boss').dataset.inked`)) === 'true', 'không báo nứt');
    await shot('390-boss-cracked');
  });
  await step('3-2: Đá Ngầm + Ốc Mượn Hồn (giáp còn / đã vỡ); 3-5 Đại Ốc', async () => {
    await enter('3-2', { save: champ });
    await squad([[5, 'turtle', 2], [6, 'lobster', 3], [8, 'turtle', 3], [12, 'lobster', 2], [16, 'seahorse', 3], [17, 'octopus', 3], [18, 'seahorse', 2]]);
    assert((await state(`b.cells.filter(c=>c.type==='rock').length`)) === 2, 'thiếu Đá Ngầm');
    await click('.controls .btn.coral');
    await state(`(()=>{const mk=(x,y,shield)=>({id:b.nextId++,kind:'hermit',x,y,hp:600,maxHp:900,cooldown:9,slow:0,slowPower:0,freeze:99,age:3,special:9,shield,maxShield:700,hitAt:-9,attackedAt:-9,leaked:false,thaw:0,phase:1,mutant:false,guard:0});
      b.queue=[{at:99,kind:'crab'}];b.enemies=[mk(1.5,-1.2,700),mk(3.5,-1.2,0),mk(2.5,-2.3,400)];b.cells.forEach(c=>c.unit&&(c.unit.cooldown=999));return 1})()`);
    await sleep(700);
    await battleLayout();
    await shot('390-ch3-rock-hermit');
    await bossWave('3-5', 'volcano', -1.2);
    await sleep(900);
    await battleLayout();
    await shot('390-boss-volcano');
  });
  await step('4-5: mũi tên 2 luồng sườn lúc chuẩn bị, quái ra hai bên', async () => {
    await enter('4-5', { save: champ });
    await squad(SQUAD);
    await sleep(500);
    await shot('390-ch4-flank');
    await invincible();
    await click('.controls .btn.coral');
    await sleep(2600);
    const xs = await state('b.enemies.map(e=>Math.floor(e.x))');
    assert(xs.length && xs.every((x) => x !== 2), `cột ${xs}`);
  });
  await step('4-5: Trùm Bạch Tuộc phun mực, vuốt chuột lau sạch', async () => {
    await bossWave('4-5', 'octoLord', -1.3);
    await state(`(b.enemies.find(e=>e.kind==='octoLord').special=0.1,1)`);
    await waitFor(`__battle.state.cells.some(c=>c.ink>0)`, 5000);
    await state('(b.cells.forEach(c=>c.ink>0&&(c.ink=30)),1)');
    await sleep(700);
    const inked = await state('b.cells.flatMap((c,i)=>c.ink>0?[i]:[])');
    assert(inked.length >= 2 && inked.length <= 3, `ô dính mực ${inked}`);
    await battleLayout();
    await shot('390-ch4-ink');
    // ô dính mực không kéo đi được; chạm vào là sạch
    const first = await spot(inked[0]);
    await tap(first.x, first.y);
    assert((await state(`b.cells[${inked[0]}].ink`)) === 0, 'chạm không lau');
    for (const i of inked.slice(1)) {
      const p = await spot(i);
      await dragTo({ x: p.x - 12, y: p.y }, { x: p.x + 12, y: p.y });
    }
    assert((await state('b.cells.every(c=>c.ink===0)')), 'vuốt không lau hết');
  });
  await step('5-5: tông vực phát quang, Boss pha 1 → pha 2', async () => {
    await bossWave('5-5', 'ancient', -1.2);
    await sleep(900);
    await battleLayout();
    await shot('390-ch5-phase1');
    await state(`(()=>{const e=b.enemies.find(e=>e.kind==='ancient');e.maxHp=20000;e.hp=10001;e.shield=0;return 1})()`);
    await waitFor(`__battle.state.enemies.some(e=>e.kind==='ancient'&&e.phase===2)`, 9000);
    await sleep(350);
    await shot('390-ch5-transition');
    await sleep(1900);
    assert((await evaluate(`document.querySelector('.boss').dataset.phase`)) === '2', 'chưa sang pha 2');
    await shot('390-ch5-phase2');
  });
  await step('Hợp Kích: huy hiệu 1/2 → 2/2, biển báo khi mở khoá, chạm xem lại', async () => {
    await enter('2-1', { save: champ });
    await squad(SQUAD);
    await state(`(b.blessings.push('frostBubble','armorHammer'),1)`);
    await click('.controls .btn.coral');
    await state('(b.queue=[],b.enemies=[],1)');
    await waitFor(`document.querySelectorAll('.blessing').length===3`);
    await sleep(500);
    await state(`(b.offers=['haste','pearlRain','bounceRay'],1)`);
    await sleep(400);
    await click('.blessing[data-id="haste"]');
    await waitFor(`document.querySelector('.synergy-banner')`);
    await sleep(350);
    const b = await evaluate(`[...document.querySelectorAll('.synergies .badge')].map(e=>e.dataset.id+' '+e.querySelector('b').textContent)`);
    assert(b.includes('inkStorm 2/2') && b.includes('frostRay 1/2'), b.join());
    await battleLayout();
    await shot('390-synergy');
    await sleep(2300);
    await click('.badge[data-id="frostRay"]');
    await waitFor(`document.querySelector('.synergy-banner')`);
  });
  await step('MapScreen: đủ 5 chương + Vực Thẳm, nút nhảy chương', async () => {
    await open('?country=VN', 390, 844, champ);
    await go('.subrow .btn.teal', '.map');
    assert((await evaluate(`document.querySelectorAll('.node:not(:disabled)').length`)) === 26, 'thiếu node');
    await click('.jump .theme-1');
    await sleep(700);
    await layout();
    await shot('390-map-full');
    await click('.jump .theme-abyss');
    await sleep(900);
    await shot('390-map-abyss');
    await layout();
  });
  await step('lưu giữa trận: qua 1 đợt, chọn thẻ, tải lại trang, Chơi tiếp đúng đợt & đội hình', async () => {
    await enter('3-2', { save: champ });
    await squad([[5, 'turtle', 2], [6, 'lobster', 3], [8, 'turtle', 3], [16, 'seahorse', 3], [17, 'octopus', 3]]);
    await click('.controls .btn.coral');
    await state('(b.queue=[],b.enemies=[],1)');
    await waitFor(`document.querySelectorAll('.blessing').length===3`);
    await sleep(600);
    await click('.blessing');
    await sleep(500);
    const before = await state(`JSON.stringify([b.wave,b.pearls,b.gateHp,b.blessings,b.cells.map(c=>c.unit&&[c.unit.kind,c.unit.tier]),b.cells.map(c=>c.type)])`);
    await send('Page.navigate', { url: `${base}?country=VN&debug=1` });
    await waitFor(`document.querySelector('.title')`);
    await sleep(1200);
    const label = await evaluate(`document.querySelector('.play-sub').textContent`);
    assert(label === 'Hẻm Ốc · 3-2 · Sóng 2', label);
    await shot('390-resume-title');
    await go('.btn.play', '.battle');
    const after = await state(`JSON.stringify([b.wave,b.pearls,b.gateHp,b.blessings,b.cells.map(c=>c.unit&&[c.unit.kind,c.unit.tier]),b.cells.map(c=>c.type)])`);
    assert(before === after, `khác: ${after}`);
    await shot('390-resume-battle');
  });
  await step('lưu giữa đợt sóng: ẩn app → mở lại ở trạng thái tạm dừng; Từ bỏ thì xoá bản lưu', async () => {
    await click('.controls .btn.coral');
    await sleep(2500);
    await click('[aria-label="Tạm dừng"]');
    await click('[data-act="map"]');
    await waitFor(`document.querySelector('.map')`);
    const s = await saved();
    assert(s.activeBattle?.rest.phase === 'battle' && s.activeBattle.stageId === '3-2', 'không lưu');
    await sleep(500);
    await evaluate(`document.querySelector('[data-stage="3-2"]').click()`);
    await waitFor(`document.querySelector('[data-act="abandon"]')`);
    assert((await state('b.wave')) === 1 && (await state('b.enemies.length+b.queue.length')) > 0, 'mất quái');
    await sleep(600);
    await layout();
    await shot('390-pause');
    await click('[data-act="abandon"]');
    await click('[data-act="abandon-yes"]');
    await waitFor(`document.querySelector('.map')`);
    assert((await saved()).activeBattle === null, 'chưa xoá');
  });
  await step('bản lưu trận bị hỏng thì bỏ qua, không sập', async () => {
    await open('?country=VN', 390, 844, { ...champ, version: 3, activeBattle: { version: 1, stageId: '9-9', grid: [] } });
    assert((await evaluate(`document.querySelector('.play-sub').textContent`)) === 'Vực Thẳm', 'đọc bản hỏng');
  });
  await step('Vực Thẳm: Boss mỗi 5 sóng, màn kết riêng, ghi kỷ lục và thưởng', async () => {
    await enter('endless', { save: { ...champ, bestEndlessWave: 3 } });
    await squad(SQUAD);
    await state('(b.wave=9,1)');
    await click('.controls .btn.coral');
    await waitFor(`__battle.state.enemies.some(e=>e.mutant)`);
    await state(`(()=>{const e=b.enemies.find(e=>e.mutant);e.y=-1.4;e.age=3;return 1})()`);
    await invincible();
    await sleep(900);
    await battleLayout();
    await shot('390-endless-boss');
    await state(`(b.gateHp=1,b.gateShield=0,b.level.gateHp=500,b.enemies.push({id:999,kind:'crab',x:0.5,y:4.24,hp:1e9,maxHp:1e9,cooldown:0,slow:0,slowPower:0,freeze:0,age:1,special:9,shield:0,maxShield:0,hitAt:-9,attackedAt:-9,leaked:false,thaw:0,phase:1,mutant:false,guard:0}),b.cells.forEach(c=>c.unit=null),1)`);
    await waitFor(`document.querySelector('.result .record')`);
    await sleep(600);
    await layout();
    await shot('390-endless-over');
    const s = await saved();
    assert(s.bestEndlessWave === 9 && s.activeBattle === null && s.pearls === 120 + 9 * 6 + 30 && s.shells === 8, JSON.stringify([s.bestEndlessWave, s.pearls, s.shells]));
  });
  for (const [w, h] of [[375, 667], [768, 1024], [1024, 768], [1440, 900]]) {
    await step(`${w}x${h} 5-5 và Bản đồ`, async () => {
      await bossWave('5-5', 'ancient', -1.2, { w, h });
      await sleep(900);
      await battleLayout();
      await shot(`${w}x${h}-ch5`);
      await open('?country=VN', w, h, champ);
      await go('.subrow .btn.teal', '.map');
      await layout();
      await shot(`${w}x${h}-map`);
    });
  }
  for (const [id, kind] of [['3-5', 'volcano'], ['4-5', 'octoLord'], ['5-5', 'ancient']]) {
    await step(`?country=JP 375x667 ${id}: tên Boss không tràn`, async () => {
      await bossWave(id, kind, -1.2, { w: 375, h: 667, lang: 'country=JP' });
      await sleep(600);
      await battleLayout();
      await shot(`375-ja-${id}`);
    });
  }
  await step('?country=JP 375x667: thẻ Chúc Phúc mới + màn Tạm dừng', async () => {
    await enter('5-1', { w: 375, h: 667, lang: 'country=JP', save: champ });
    await click('.controls .btn.coral');
    await click('.hud-top .btn.icon');
    await sleep(500);
    await layout();
    await shot('375-ja-pause');
    await click('[data-act="resume"]');
    await state('(b.queue=[],b.enemies=[],1)');
    await waitFor(`document.querySelectorAll('.blessing').length===3`);
    await sleep(500);
    await state(`(b.offers=['bigVortex','twinShell','quakeHammer'],1)`);
    await sleep(500);
    await layout();
    await shot('375-ja-bless');
  });
  await step('bản lưu v1 nâng lên v3 không mất dữ liệu', async () => {
    await open('?country=JP', 390, 844, { version: 1, localeMode: 'manual', manualLocale: 'fr', pearls: 777, shells: 33, sound: false, music: false, unlockedStage: '1-1', stars: {}, ftueDone: false });
    assert((await evaluate('document.documentElement.lang')) === 'fr', 'mất ngôn ngữ');
    await click('[aria-label="Langue"]');
    await click('.btn.lang[lang="de"]');
    const s = await saved();
    assert(s.version === 5 && s.activeBattle === null && s.pearls === 777 && s.shells === 33 && !s.sound && !s.music && s.manualLocale === 'de' && Array.isArray(s.ownedSkinIds) && s.bestEndlessWave === 0, JSON.stringify(s));
  });
  await step('localStorage bị chặn vẫn chạy', async () => {
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const m of ['getItem','setItem','removeItem']) Storage.prototype[m] = () => { throw new Error('blocked') }` });
    await send('Page.navigate', { url: `${base}?country=VN` });
    await waitFor(`document.querySelector('.title')`);
    await click('[aria-label="Âm thanh"]');
    await waitFor(`document.querySelector('[aria-label="Âm thanh"][aria-pressed="false"]')`);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  });
});
