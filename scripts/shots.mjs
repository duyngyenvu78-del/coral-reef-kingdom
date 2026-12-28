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
        if(!el.closest('.voyage,.modal-body')&&(b.left<f.left-1||b.right>f.right+1||b.bottom>f.bottom+1||b.top<f.top-1))out.push('lọt khung '+el.className)}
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
    await waitFor(`document.querySelector('.splash-title')`);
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
  await step('localStorage bị chặn vẫn chạy', async () => {
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const m of ['getItem','setItem','removeItem']) Storage.prototype[m] = () => { throw new Error('blocked') }` });
    await send('Page.navigate', { url: `${base}?country=VN` });
    await waitFor(`document.querySelector('.title')`);
    await click('[aria-label="Âm thanh"]');
    await waitFor(`document.querySelector('[aria-label="Âm thanh"][aria-pressed="false"]')`);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  });
});
