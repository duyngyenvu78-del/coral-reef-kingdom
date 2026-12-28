// Soát public/assets/sprites: key lạ, file thiếu (sẽ 404), file thừa, vượt ngân sách KB. Dùng: node scripts/check-sprites.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../public/assets/sprites/', import.meta.url);
const budgets = JSON.parse(readFileSync(new URL('sprite-keys.json', import.meta.url)));
const manifest = JSON.parse(readFileSync(new URL('manifest.json', root)));
const used = new Set(['manifest.json']);
const problems = [];
const warnings = [];
let total = 0;

for (const category of ['units', 'buildings', 'props']) {
  for (const [key, file] of Object.entries(manifest[category] ?? {})) {
    used.add(file);
    // cho phép thêm biến thể skin theo cấp: turtle_amber_c3
    const budget = budgets[category][key] ?? budgets[category][key.replace(/_c[1-5]$/, '')];
    if (!budget) problems.push(`key không được game đọc: ${category}.${key}`);
    const url = new URL(file, root);
    if (!existsSync(url)) {
      problems.push(`thiếu file: ${file}`);
      continue;
    }
    const kb = statSync(url).size / 1024;
    total += kb;
    if (budget && kb > budget) warnings.push(`${file} ${kb.toFixed(0)} KB > ${budget} KB`);
  }
}
for (const file of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const path = `${file.parentPath}/${file.name}`.slice(root.pathname.length).replace(/^\//, '');
  if (!used.has(path)) warnings.push(`file không khai báo: ${path}`);
}

for (const w of warnings) console.log(`WARN  ${w}`);
for (const p of problems) console.log(`FAIL  ${p}`);
console.log(`${problems.length ? 'FAIL' : 'PASS'} · ${used.size - 1} ảnh, ${total.toFixed(0)} KB`);
process.exit(problems.length ? 1 : 0);
