// Compares every translation file against en.ts and lists missing keys.
// Run: npm run check:i18n
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'i18n');

function load(file) {
  const source = fs
    .readFileSync(path.join(dir, file), 'utf8')
    .replace(/export\s+default/, 'module.exports =');
  const module = { exports: {} };
  // The translation files are plain object literals, so this is safe here.
  new Function('module', 'exports', source)(module, module.exports);
  return module.exports;
}

function flatten(obj, prefix = '', out = []) {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flatten(value, full, out);
    else out.push(full);
  }
  return out;
}

const base = load('en.ts');
const baseKeys = new Set(flatten(base));
const files = ['gu.ts', 'hi.ts'];
let failed = false;

for (const file of files) {
  const keys = new Set(flatten(load(file)));
  const missing = [...baseKeys].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !baseKeys.has(k));

  if (missing.length === 0 && extra.length === 0) {
    console.log(`OK  ${file} (${keys.size} keys)`);
    continue;
  }
  failed = true;
  console.log(`FAIL ${file}`);
  if (missing.length) console.log(`  missing: ${missing.join(', ')}`);
  if (extra.length) console.log(`  extra:   ${extra.join(', ')}`);
}

// Languages declared ready must have a file in this folder.
const languagesSource = fs.readFileSync(path.join(dir, 'languages.ts'), 'utf8');
const ready = [...languagesSource.matchAll(/\{\s*code:\s*'([a-z]{2})'[^}]*ready:\s*true/g)].map(
  (m) => m[1],
);
for (const code of ready) {
  if (code === 'en') continue;
  if (!fs.existsSync(path.join(dir, `${code}.ts`))) {
    failed = true;
    console.log(`FAIL ready language '${code}' has no ${code}.ts file`);
  }
}

if (failed) process.exit(1);
console.log('All translation files match en.ts.');
