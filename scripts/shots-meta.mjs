// Kiểm chứng vòng giữ chân và kiếm tiền (cần `npm run build`). Dùng: node scripts/shots-meta.mjs [thư_mục_ảnh]
import { assert, run, sleep } from './cdp.mjs';

const OUT = process.argv[2] ?? '/dev/shm/crk-meta';
const ALL = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
const fresh = { version: 4, ftueDone: true };
const rich = { version: 4, ftueDone: true, pearls: 3000, shells: 200, unlockedStage: '2-5', stars: { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '2-4': 2 } };

await run(OUT, async ({ base, send, evaluate, waitFor, tap, click, shot, step, resize }) => {
  const saved = () => evaluate(`JSON.parse(localStorage.getItem('crk.save'))`);
  const open = async (query = '?country=VN&debug=1', w = 390, h = 844, save = null) => {
    await resize(w, h);
    await send('Page.navigate', { url: `${base}favicon.svg` });
    await sleep(150);
    await evaluate(`localStorage.clear(); ${save ? `localStorage.setItem('crk.save', ${JSON.stringify(JSON.stringify(save))})` : ''}`);
    await send('Page.navigate', { url: `${base}${query}` });
    await waitFor(`document.querySelector('.title')`);
    await evaluate('document.fonts.ready.then(() => 1)');
    await sleep(900);
  };
  /** Trong khung, nút ≥44px, chữ không tràn, thẻ không nở ngang. */
  const layout = async () => {
    const out = await evaluate(`(()=>{const out=[];const f=document.querySelector('.frame').getBoundingClientRect();
      const veils=document.querySelectorAll('.veil');const root=veils[veils.length-1]??document.querySelector('.screen');
      for(const el of root.querySelectorAll('button')){const b=el.getBoundingClientRect();
        if(b.width<43.5||b.height<43.5)out.push('nút nhỏ '+el.className+' '+Math.round(b.width)+'x'+Math.round(b.height));
        if(!el.closest('.voyage,.modal-body,.shop-tabs')&&(b.left<f.left-1||b.right>f.right+1||b.bottom>f.bottom+1||b.top<f.top-1))out.push('lọt khung '+el.className)}
      for(const el of root.querySelectorAll('.fit')){if(el.firstElementChild.getBoundingClientRect().width>el.getBoundingClientRect().width+1.5)out.push('tràn chữ '+el.textContent)}
      for(const el of root.querySelectorAll('.good,.mission,.daily-chest,.btn,.modal-body,.pill')){if(el.scrollWidth>el.clientWidth+2&&!el.matches('.pill.add'))out.push('tràn ngang '+el.className+' '+el.textContent.slice(0,30))}
      const boxes=[...document.querySelectorAll('.screen.title>.topbar,.screen.title>.logo-block,.screen.title>.actions')].map(e=>e.getBoundingClientRect());
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push('khối đè nhau')}
      return out})()`);
    assert(!out.length, [...new Set(out)].slice(0, 5).join(' | '));
  };
  const close = async () => {
    await click('[data-act="close"]');
    await sleep(250);
  };
  const enter = async (stage) => {
    await click('.subrow .btn.teal');
    await waitFor(`document.querySelector('.map')`);
    await sleep(700);
    await click(`[data-stage="${stage}"]`);
    await waitFor(`window.__battle && document.querySelector('.battle')`);
    await sleep(900);
  };
  /** Điểm trên màn hình của một biểu thức toạ độ canvas. */
  const onCanvas = (expr) => evaluate(`(()=>{const c=document.querySelector('canvas.field').getBoundingClientRect();const p=${expr};return {x:c.x+p.x,y:c.y+p.y}})()`);
  const state = (expr) => evaluate(`(()=>{const s=window.__battle.state;return ${expr}})()`);
  const summonSome = async (n) => {
    for (let i = 0; i < n; i++) await click('.btn.summon');
    await sleep(500);
  };
  const clearWave = () => state('(s.queue=[],s.enemies=[],s.projectiles=[],1)');

  await step('Living Kingdom: mốc 0 so với mốc 5', async () => {
    await open('?country=VN', 390, 844, fresh);
    await layout();
    await shot('390-title-new');
    await open('?country=VN', 390, 844, { ...rich, chapterClearCount: ALL, unlockedStage: '5-5' });
    await layout();
    await shot('390-title-restored');
    await click('.subrow .btn.teal');
    await waitFor(`document.querySelector('.map')`);
    await sleep(800);
    assert((await evaluate(`document.querySelectorAll('.landmark.lit').length`)) === 5, 'thiếu huy hiệu sáng');
    await layout();
    await shot('390-map');
  });

  await step('mua Búa + Sao, chặn bấm đúp', async () => {
    await open(undefined, 390, 844, rich);
    await click('[data-wallet="pearls"]');
    await waitFor(`document.querySelector('.sheet.shop [data-tab="gear"].on')`);
    await sleep(500);
    await layout();
    await shot('390-shop-gear');
    await click('[data-item="hammer"] [data-qty="3"]');
    await evaluate(`document.querySelector('[data-item="hammer"] [data-qty="3"]').click()`);
    await sleep(600);
    await click('[data-item="star"] [data-qty="3"]');
    const s = await saved();
    assert(s.consumables.hammer === 3 && s.consumables.star === 3 && s.pearls === 2760 && s.shells === 190, JSON.stringify(s.consumables) + s.pearls);
  });

  await step('mua & trang bị skin bàn Neon, skin Hổ Phách, FX Sao Băng', async () => {
    for (const [tab, id] of [['board', 'neon'], ['unit', 'amber'], ['fx', 'meteor']]) {
      await click(`[data-tab="${tab}"]`);
      await sleep(600);
      await layout();
      await click(`[data-skin="${id}"] [data-act="buy"]`);
      await sleep(550);
      await shot(`390-shop-${tab}`);
    }
    const s = await saved();
    assert(s.equippedBoardSkin === 'neon' && s.equippedUnitSkin === 'amber' && s.equippedMergeFx === 'meteor' && s.shells === 123, JSON.stringify([s.shells, s.equippedBoardSkin]));
  });

  await step('gói ProMax: hỏi xác nhận, mô phỏng', async () => {
    await click('[data-tab="packs"]');
    await sleep(500);
    await layout();
    await shot('390-shop-packs');
    await click('[data-pack="noAds"] [data-act="premium"]');
    await click('[data-act="no"]');
    assert((await saved()).noAds === false, 'huỷ mà vẫn mở');
    await click('[data-pack="noAds"] [data-act="premium"]');
    await sleep(500);
    await click('[data-act="yes"]');
    assert((await saved()).noAds === true, 'chưa mở noAds');
    await close();
  });

  await step('Đội Quân: xem C5, nâng 1 cấp', async () => {
    await click('.subrow .btn.violet');
    await sleep(500);
    await layout();
    await shot('390-army-c1');
    const before = await evaluate(`document.querySelector('[data-unit="turtle"] [data-stat="hp"]').textContent`);
    await click('[data-unit="turtle"] [data-act="upgrade"]');
    await sleep(120);
    await shot('390-army-upgrade');
    const after = await evaluate(`document.querySelector('[data-unit="turtle"] [data-stat="hp"]').textContent`);
    assert((await saved()).unitUpgrades.turtle === 2 && before !== after, `${before} → ${after}`);
    await click('[data-tier="5"]');
    await sleep(500);
    await shot('390-army-c5');
    await close();
    return `HP ${before} → ${after}`;
  });

  await step('reload giữ nguyên bản lưu v4', async () => {
    await send('Page.navigate', { url: `${base}?country=VN&debug=1` });
    await waitFor(`document.querySelector('.title')`);
    await sleep(900);
    const s = await saved();
    assert(s.version === 4 && s.consumables.hammer === 3 && s.equippedBoardSkin === 'neon' && s.equippedUnitSkin === 'amber' && s.equippedMergeFx === 'meteor' && s.unitUpgrades.turtle === 2 && s.noAds, JSON.stringify(s));
    await shot('390-title-amber');
  });

  await step('trong trận: Sao nâng cấp, Búa đánh quái, nâng cấp áp vào quân', async () => {
    await enter('1-3');
    await summonSome(8);
    await layout();
    await shot('390-battle-neon');
    const cell = await state('s.cells.findIndex(c=>c.unit&&c.unit.tier<5)');
    const tier = await state(`s.cells[${cell}].unit.tier`);
    await click('.item[data-item="star"]');
    const at = await onCanvas(`window.__battle.cellPos(${cell})`);
    await tap(at.x, at.y);
    await sleep(150);
    await shot('390-battle-star');
    assert((await state(`s.cells[${cell}].unit.tier`)) === tier + 1, 'Sao không nâng cấp');
    assert((await saved()).consumables.star === 2, 'không trừ Sao');
    await click('.btn.ctl.coral');
    await waitFor(`window.__battle.state.enemies.length > 1`, 15000);
    await sleep(1500);
    await evaluate('window.__battle.hold(true)');
    const hp = await state('s.enemies.reduce((n,e)=>n+e.hp,0)+s.enemies.length*1000');
    await click('.item[data-item="hammer"]');
    const foe = await onCanvas('window.__battle.project(window.__battle.state.enemies[0].x, window.__battle.state.enemies[0].y)');
    await tap(foe.x, foe.y);
    await sleep(200);
    await shot('390-battle-hammer');
    assert((await state('s.enemies.reduce((n,e)=>n+e.hp,0)+s.enemies.length*1000')) < hp, 'Búa không gây sát thương');
    assert((await saved()).consumables.hammer === 2, 'không trừ Búa');
    await evaluate('window.__battle.hold(false)');
  });

  await step('Reroll Chúc Phúc bằng video (1 lần/đợt)', async () => {
    await clearWave();
    await waitFor(`document.querySelector('[data-act="reroll"]')`);
    await sleep(500);
    await layout();
    await shot('390-reroll');
    const before = await state('s.offers.join()');
    await click('[data-act="reroll"]');
    await waitFor(`document.querySelector('.veil.ad')`);
    await shot('390-ad');
    await waitFor(`!document.querySelector('.veil.ad')`, 6000);
    await sleep(500);
    const after = await state('s.offers.join()');
    assert(!(await evaluate(`!!document.querySelector('[data-act="reroll"]')`)) && (await state('s.rerolled')) === 1, 'vẫn còn nút reroll');
    return `${before} → ${after}`;
  });

  await step('Cá Voi Xanh: huỷ không thưởng, xem hết thì cứu', async () => {
    await open(undefined, 390, 844, { ...rich, consumables: { shield: 1 } });
    await enter('2-5');
    await summonSome(5);
    await click('.btn.ctl.coral');
    await waitFor(`window.__battle.state.enemies.length > 1`, 15000);
    await sleep(2500);
    await state('(s.gateHp=0,1)');
    await waitFor(`document.querySelector('[data-act="whale"]')`, 6000);
    await sleep(400);
    await layout();
    await shot('390-lose');
    await click('[data-act="whale"]');
    await sleep(1000);
    await click('[data-act="ad-cancel"]');
    await sleep(400);
    assert((await state('s.phase')) === 'lost' && !(await state('s.whaled')), 'huỷ mà vẫn được cứu');
    await click('[data-act="whale"]');
    await waitFor(`!document.querySelector('.veil.ad')`, 6000);
    await sleep(1300);
    await shot('390-whale');
    const s = await state('({phase:s.phase,hp:s.gateHp,max:s.level.gateHp,whaled:s.whaled})');
    assert(s.phase === 'battle' && s.whaled && s.hp > 0 && s.hp <= Math.round(s.max * 0.4), JSON.stringify(s));
    await sleep(2500);
    await state('(s.gateHp=0,1)');
    await waitFor(`document.querySelector('.result')`, 6000);
    await sleep(300);
    assert(!(await evaluate(`!!document.querySelector('[data-act="whale"]')`)), 'gọi được Cá Voi lần 2');
    return `cổng ${s.hp}/${s.max}`;
  });

  await step('×2 thưởng: một lần, chống bấm đúp', async () => {
    await open(undefined, 390, 844, rich);
    await enter('1-4');
    await state('(s.wave=s.level.waves.length-1,1)');
    await summonSome(3);
    await click('.btn.ctl.coral');
    await sleep(300);
    await clearWave();
    await waitFor(`document.querySelector('[data-act="double"]')`, 6000);
    await sleep(500);
    await layout();
    await shot('390-win');
    const before = await saved();
    await click('[data-act="double"]');
    await evaluate(`document.querySelector('[data-act="double"]')?.click()`);
    await waitFor(`!document.querySelector('.veil.ad')`, 6000);
    await sleep(500);
    const after = await saved();
    assert(after.pearls > before.pearls && !(await evaluate(`!!document.querySelector('[data-act="double"]')`)) && after.adDailyCounts.counts.double === 1, JSON.stringify(after.adDailyCounts));
    await shot('390-win-doubled');
    return `+${after.pearls - before.pearls} ngọc thêm`;
  });

  await step('quà video Shop: huỷ không thưởng, giới hạn 3/ngày', async () => {
    await open(undefined, 390, 844, fresh);
    assert(await evaluate(`!!document.querySelector('[data-nav="shop"] .dot-badge')`), 'còn video mà không chấm');
    await click('[data-nav="shop"]');
    await click('[data-gift="pearls"] [data-act="video"]');
    await sleep(900);
    await click('[data-act="ad-cancel"]');
    assert(((await saved()).pearls ?? 120) === 120, 'huỷ vẫn được ngọc');
    for (let i = 0; i < 3; i++) {
      await click('[data-gift="pearls"] [data-act="video"]');
      await waitFor(`!document.querySelector('.veil.ad')`, 6000);
    }
    const s = await saved();
    assert(s.pearls === 300 && (await evaluate(`document.querySelector('[data-gift="pearls"] [data-act="video"]').disabled`)), `ngọc ${s.pearls}`);
  });

  await step('nhiệm vụ ngày: nhận thưởng, chấm báo tắt', async () => {
    const date = await evaluate(`(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()`);
    const dailyMissions = { date, ids: ['win', 'merge', 'staff', 'kill'], progress: { merge: 10, kill: 12 }, claimed: [], chest: false };
    await open(undefined, 390, 844, { ...fresh, dailyMissions });
    assert(await evaluate(`!!document.querySelector('[data-nav="missions"] .dot-badge')`), 'không có chấm');
    await click('[data-nav="missions"]');
    await sleep(500);
    await layout();
    await shot('390-missions');
    await click('[data-mission="merge"] [data-act="claim"]');
    const s = await saved();
    assert(s.pearls === 160 && s.shells === 6 && s.dailyMissions.claimed[0] === 'merge', JSON.stringify(s.dailyMissions));
    await close();
    assert(!(await evaluate(`!!document.querySelector('[data-nav="missions"] .dot-badge')`)), 'chấm chưa tắt');
  });

  await step('ghép trong trận được tính vào nhiệm vụ', async () => {
    await open(undefined, 390, 844, rich);
    await enter('1-3');
    await summonSome(6);
    const [a, b] = await state('(()=>{for(let i=0;i<20;i++)for(let j=0;j<20;j++){const x=s.cells[i].unit,y=s.cells[j].unit;if(i!==j&&x&&y&&x.kind===y.kind&&x.tier===y.tier)return [i,j]}return [-1,-1]})()');
    assert(a >= 0, 'không có cặp');
    for (const i of [a, b]) {
      const p = await onCanvas(`window.__battle.cellPos(${i})`);
      await tap(p.x, p.y);
    }
    await sleep(250);
    await shot('390-battle-merge-fx');
    await click('[aria-label="Tạm dừng"]');
    await click('[data-act="map"]');
    await sleep(900);
    const m = (await saved()).dailyMissions;
    assert(!m.ids.includes('merge') || m.progress.merge === 1, JSON.stringify(m));
  });

  const stocked = { ...rich, chapterClearCount: ALL, unlockedStage: '5-5', consumables: { hammer: 2, star: 1, charge: 3, shield: 1 }, ownedSkinIds: ['neon', 'festival'], equippedBoardSkin: 'neon', equippedUnitSkin: 'festival' };
  for (const [w, h, lang] of [[375, 667, 'VN'], [768, 1024, 'VN'], [1024, 768, 'VN'], [1440, 900, 'VN'], [375, 667, 'JP'], [375, 667, 'DE']]) {
    await step(`${w}x${h} ${lang}: title, shop, đội quân, nhiệm vụ, bàn + đạo cụ`, async () => {
      const tag = `${w}-${lang.toLowerCase()}`;
      await open(`?country=${lang}&debug=1`, w, h, stocked);
      await layout();
      await shot(`${tag}-title`);
      await click('[data-nav="shop"]');
      await sleep(500);
      await layout();
      await shot(`${tag}-shop`);
      for (const tab of ['board', 'unit', 'fx', 'packs']) {
        await click(`[data-tab="${tab}"]`);
        await sleep(350);
        await layout();
        if (tab === 'unit') await shot(`${tag}-shop-unit`);
      }
      await close();
      await click('.subrow .btn.violet');
      await sleep(500);
      await layout();
      await shot(`${tag}-army`);
      await close();
      await click('[data-nav="missions"]');
      await sleep(400);
      await layout();
      await shot(`${tag}-missions`);
      await close();
      await click('.subrow .btn.teal');
      await waitFor(`document.querySelector('.map')`);
      await sleep(700);
      await layout();
      await click('[data-stage="1-1"]');
      await waitFor(`window.__battle && document.querySelector('.battle')`);
      await sleep(900);
      await summonSome(4);
      await layout();
      await shot(`${tag}-battle`);
      return await evaluate(`(()=>{const p=window.__battle.cellPos(0);return 'ô '+Math.round(p.size)+'px, lưới shop '+document.querySelector('.frame').clientWidth})()`);
    });
  }
});
