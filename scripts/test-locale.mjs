// Test detectLocale (Node ≥22.18 đọc thẳng TypeScript). Dùng: npm run test:locale
import assert from 'node:assert/strict';
import { detectLocale, fetchCountry, matchNavigator, readUrlOverride } from '../src/i18n/detectLocale.ts';

setTimeout(() => process.exit(1), 30000).unref();
let failed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}: ${e.message}`);
  }
};
const base = { mode: 'auto', manualLocale: null, search: '', languages: ['ko-KR'] };
const geo = (country) => () => Promise.resolve(country);
const reply = (body, ok = true) => async () => ({ ok, json: async () => body });

for (const [country, want] of [['VN', 'vi'], ['JP', 'ja'], ['KR', 'ko'], ['TW', 'zh-TW'], ['HK', 'zh-TW'], ['CN', 'zh-CN'], ['SG', 'zh-CN'], ['TH', 'th'], ['ID', 'id'], ['FR', 'fr'], ['DE', 'de'], ['ES', 'es'], ['MX', 'es'], ['BR', 'pt'], ['PT', 'pt'], ['US', 'en']]) {
  await test(`${country} → ${want}`, async () => {
    const r = await detectLocale({ ...base, getCountry: geo(country) });
    assert.equal(r.locale, want);
    assert.equal(r.source, 'geo');
  });
}
await test('nước không có trong bảng → navigator', async () => {
  const r = await detectLocale({ ...base, getCountry: geo('IN') });
  assert.deepEqual([r.locale, r.source], ['ko', 'navigator']);
});
await test('không khớp gì → en', async () => {
  const r = await detectLocale({ ...base, languages: ['sw'], getCountry: geo('') });
  assert.deepEqual([r.locale, r.source], ['en', 'fallback']);
});
await test('lỗi mạng → navigator', async () => {
  const fetcher = async () => { throw new Error('offline'); };
  const r = await detectLocale({ ...base, getCountry: () => fetchCountry(fetcher) });
  assert.equal(r.locale, 'ko');
});
await test('timeout 1500ms → navigator, request bị abort', async () => {
  let aborted = false;
  const hang = (_url, { signal }) => new Promise(() => signal.addEventListener('abort', () => (aborted = true)));
  const start = Date.now();
  const r = await detectLocale({ ...base, getCountry: () => fetchCountry(hang) });
  const took = Date.now() - start;
  assert.equal(r.locale, 'ko');
  assert.ok(aborted && took >= 1450 && took < 2500, `aborted=${aborted}, ${took}ms`);
});
await test('HTTP lỗi / JSON lạ → rỗng', async () => {
  assert.equal(await fetchCountry(reply({ country: 'JP' }, false)), '');
  assert.equal(await fetchCountry(reply({ country: 42 })), '');
  assert.equal(await fetchCountry(reply(null)), '');
  assert.equal(await fetchCountry(reply({ country: 'jp' })), 'JP');
});
await test('chọn tay thắng /api/geo và không gọi geo', async () => {
  let called = 0;
  const r = await detectLocale({ ...base, mode: 'manual', manualLocale: 'fr', getCountry: async () => (called++, 'JP') });
  assert.deepEqual([r.locale, r.source, called], ['fr', 'manual', 0]);
});
await test('chọn tay thắng cả ?country=', async () => {
  const r = await detectLocale({ ...base, mode: 'manual', manualLocale: 'fr', search: '?country=JP' });
  assert.equal(r.locale, 'fr');
});
await test('?country=JP giả lập vị trí, đánh dấu không lưu', async () => {
  const r = await detectLocale({ ...base, search: '?country=jp', getCountry: geo('VN') });
  assert.deepEqual([r.locale, r.country, r.simulated], ['ja', 'JP', true]);
});
await test('?lang=ko thử UI trực tiếp (không phân biệt hoa thường)', async () => {
  const r = await detectLocale({ ...base, mode: 'manual', manualLocale: 'fr', search: '?lang=ko' });
  assert.deepEqual([r.locale, r.source], ['ko', 'url']);
  assert.equal(readUrlOverride('?lang=ZH-tw').lang, 'zh-TW');
  assert.equal(readUrlOverride('?lang=xx').lang, null);
});
await test('navigator: zh-Hant, zh-Hans-HK, in-ID, pt-BR', async () => {
  assert.deepEqual(['zh-Hant', 'zh-Hans-HK', 'in-ID', 'pt-BR', 'zh'].map((l) => matchNavigator([l])), ['zh-TW', 'zh-CN', 'id', 'pt', 'zh-CN']);
});

console.log(failed ? `\n${failed} FAIL` : '\nTất cả PASS');
process.exit(failed ? 1 : 0);
