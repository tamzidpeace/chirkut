import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve('site');
const PAGES = [
  { file: 'index.html', dir: 'ltr', lang: 'en', canonical: 'https://tamzidpeace.github.io/chirkut/' },
  { file: 'bn/index.html', dir: 'ltr', lang: 'bn', canonical: 'https://tamzidpeace.github.io/chirkut/bn/' },
  { file: 'ar/index.html', dir: 'rtl', lang: 'ar', canonical: 'https://tamzidpeace.github.io/chirkut/ar/' },
];

for (const page of PAGES) {
  const fullPath = path.join(SITE, page.file);
  assert.ok(fs.existsSync(fullPath), `Missing page: ${page.file}`);
  const html = fs.readFileSync(fullPath, 'utf8');

  assert.match(
    html,
    new RegExp(`<html\\s+lang="${page.lang}"\\s+dir="${page.dir}">`),
    `${page.file}: html lang/dir mismatch`
  );

  const h1Matches = html.match(/<h1[\s>]/g) ?? [];
  assert.equal(h1Matches.length, 1, `${page.file}: expected exactly 1 <h1>, got ${h1Matches.length}`);

  assert.ok(
    html.includes(`<link rel="canonical" href="${page.canonical}">`),
    `${page.file}: missing canonical URL`
  );

  for (const hreflang of ['en', 'bn', 'ar', 'x-default']) {
    assert.ok(
      html.includes(`hreflang="${hreflang}"`),
      `${page.file}: missing hreflang="${hreflang}"`
    );
  }

  assert.ok(
    html.includes('application/ld+json') && html.includes('SoftwareApplication'),
    `${page.file}: missing SoftwareApplication JSON-LD`
  );

  // Verify local href/src references resolve inside site/
  const baseDir = path.dirname(fullPath);
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('#') ||
      ref.startsWith('mailto:')
    ) {
      continue;
    }
    const cleanRef = ref.split('#')[0].split('?')[0];
    if (!cleanRef) continue;
    const resolved = path.resolve(baseDir, cleanRef);
    assert.ok(fs.existsSync(resolved), `${page.file}: broken local asset/link "${ref}" -> ${resolved}`);
  }
}

const sitemapPath = path.join(SITE, 'sitemap.xml');
const robotsPath = path.join(SITE, 'robots.txt');
assert.ok(fs.existsSync(sitemapPath), 'Missing site/sitemap.xml');
assert.ok(fs.existsSync(robotsPath), 'Missing site/robots.txt');

const sitemap = fs.readFileSync(sitemapPath, 'utf8');
for (const page of PAGES) {
  assert.ok(sitemap.includes(`<loc>${page.canonical}</loc>`), `sitemap.xml missing ${page.canonical}`);
}

const robots = fs.readFileSync(robotsPath, 'utf8');
assert.ok(robots.includes('https://tamzidpeace.github.io/chirkut/sitemap.xml'), 'robots.txt missing Sitemap');

console.log(`Site OK: verified ${PAGES.length} pages, hreflang alternates, assets, sitemap.xml, robots.txt`);
