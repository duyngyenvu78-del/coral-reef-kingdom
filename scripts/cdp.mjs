// Bộ điều khiển Chrome đã cài sẵn qua DevTools Protocol, dùng cho các smoke test.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

export async function run(shotsDir, body) {
  const CHROME = process.env.CHROME_BIN ?? ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
  if (!CHROME) {
    console.log('SKIP: máy không có sẵn Chrome/Chromium');
    process.exit(0);
  }
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const tmp = mkdtempSync(join(existsSync('/dev/shm') ? '/dev/shm' : tmpdir(), 'crk-cdp-'));
  const within = (p, label, ms = 25000) =>
    Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout: ${label}`)), ms).unref())]);
  const pending = new Map();
  const errors = [];
  const badRequests = [];
  const urls = new Map();
  const results = [];
  let server, chrome, ws;
  let seq = 0;

  const send = (method, params = {}) =>
    within(
      new Promise((resolve, reject) => {
        const id = ++seq;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      }),
      method,
    );
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const waitFor = async (expr, ms = 9000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await evaluate(`!!(${expr})`)) return;
      await sleep(80);
    }
    throw new Error(`không thấy: ${expr}`);
  };
  const tap = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(70);
  };
  const click = async (selector) => {
    const q = JSON.stringify(selector);
    await waitFor(`document.querySelector(${q})`);
    await sleep(320);
    const p = await evaluate(`(()=>{const el=document.querySelector(${q});el.scrollIntoView({block:'nearest'});const b=el.getBoundingClientRect();
      const x=b.x+b.width/2,y=b.y+b.height/2,top=document.elementFromPoint(x,y);return {x,y,ok:el===top||el.contains(top),by:top&&top.className}})()`);
    assert(p.ok, `${selector} bị che bởi ${p.by}`);
    await tap(p.x, p.y);
  };
  const shot = async (name) => {
    if (!shotsDir) return;
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(shotsDir, `${name}.png`), Buffer.from(r.data, 'base64'));
  };
  const step = async (name, fn) => {
    try {
      const info = await within(fn(), name, 30000);
      results.push(['PASS', name, info ?? '']);
    } catch (e) {
      results.push(['FAIL', name, e.message]);
    }
    console.log(results.at(-1).join('  '));
  };
  const resize = async (w, h) => {
    const touch = w < 1200;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
  };

  let fatal = false;
  try {
    server = await within(preview({ preview: { port: 4329, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' }), 'preview');
    const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
    chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${tmp}`, `--disk-cache-dir=${tmp}/cache`, '--no-first-run', '--mute-audio', process.env.CRK_GPU ? '--enable-gpu' : '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
    const portFile = join(tmp, 'DevToolsActivePort');
    for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
    await sleep(200);
    const port = readFileSync(portFile, 'utf8').split('\n')[0];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(10000) })).json();
    ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await within(new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }), 'websocket');
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? p?.reject(new Error(msg.error.message)) : p?.resolve(msg.result);
      } else if (msg.method === 'Network.requestWillBeSent') urls.set(msg.params.requestId, msg.params.request.url);
      else if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) badRequests.push(`${msg.params.response.status} ${msg.params.response.url}`);
      else if (msg.method === 'Network.loadingFailed' && !msg.params.canceled) badRequests.push(`${msg.params.errorText} ${urls.get(msg.params.requestId)}`);
      else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(msg.params.entry.text);
      else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
      else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Log.enable');
    await within(body({ base, send, evaluate, waitFor, tap, click, shot, step, resize }), 'toàn bộ', 900000);
    await step('không có lỗi console / exception', async () => assert(!errors.length, errors.slice(0, 3).join(' | ')));
    await step('không có request 404 / hỏng', async () => assert(!badRequests.length, badRequests.slice(0, 3).join(' | ')));
  } catch (e) {
    fatal = true;
    console.log('FATAL', e.message);
  } finally {
    try { ws?.close(); } catch {}
    if (chrome) {
      const gone = new Promise((r) => chrome.once('exit', r));
      chrome.kill('SIGTERM');
      await Promise.race([gone, sleep(4000).then(() => chrome.kill('SIGKILL'))]);
    }
    try { server?.httpServer.close(); } catch {}
    await sleep(300);
    try { rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  }
  const failed = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\n${results.length - failed}/${results.length} PASS`);
  process.exit(failed || fatal ? 1 : 0); // 0 khi mọi bước PASS
}
