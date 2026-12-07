import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://khung-long-chay.vercel.app';

test('index.html has complete SEO meta tags, canonical, OG/Twitter cards, JSON-LD, crawlable content, and valid JS', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  assert.match(html, /<html[^>]*lang="vi"/i);
  assert.match(html, /<title>[^<]*Khủng Long Chạy Online[^<]*<\/title>/);

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  assert.ok(descMatch, 'Missing meta description');
  assert.ok(descMatch[1].length >= 100 && descMatch[1].length <= 175, `Description length out of range: ${descMatch[1].length}`);
  assert.match(descMatch[1], /khủng long chạy/i);

  assert.match(html, /<meta\s+name="robots"\s+content="index,\s*follow[^"]*"/i);
  assert.ok(html.includes('name="google-site-verification" content="oJaGIbTibxuXLGQhvqtK3rMbgvzjUv2yFnd_cdaQtPo"'));
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}/"`), 'Missing canonical URL');
  assert.match(html, /<link\s+rel="icon"[^>]+href="\/favicon\.svg"/i);
  assert.match(html, /<link\s+rel="manifest"\s+href="\/manifest\.webmanifest"/i);

  // Open Graph & Twitter Card
  assert.ok(html.includes(`property="og:url" content="${SITE_URL}/"`));
  assert.ok(html.includes(`property="og:image" content="${SITE_URL}/og-image.jpg"`));
  assert.match(html, /property="og:title"\s+content="[^"]*Khủng Long Chạy[^"]*"/i);
  assert.match(html, /name="twitter:card"\s+content="summary_large_image"/i);
  assert.ok(html.includes(`name="twitter:image" content="${SITE_URL}/og-image.jpg"`));

  // JSON-LD structured data (WebSite + VideoGame + FAQPage)
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  assert.ok(ldMatches.length >= 1, 'Missing JSON-LD script');
  const parsed = JSON.parse(ldMatches[0][1]);
  const raw = JSON.stringify(parsed);
  assert.ok(raw.includes('"WebSite"'));
  assert.ok(raw.includes('"VideoGame"'));
  assert.ok(raw.includes('"FAQPage"'));
  assert.ok(raw.includes(SITE_URL));

  // Crawlable H1 and game guide details
  assert.match(html, /<h1[^>]*>[\s\S]*Khủng Long Chạy[\s\S]*<\/h1>/i);
  assert.match(html, /<details[^>]*class="seo-guide"/i);
  assert.match(html, /Xe tăng/);
  assert.match(html, /Đĩa bay UFO/);

  // Every FAQPage question in JSON-LD must appear verbatim in visible HTML
  const faqNode = parsed['@graph'].find((n) => n['@type'] === 'FAQPage');
  for (const q of faqNode.mainEntity) {
    const bodyHtml = html.split('</head>')[1];
    assert.ok(bodyHtml.includes(q.name), `FAQ question missing from visible body: ${q.name}`);
  }

  // Inline game script syntax check (must not break game JS!)
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scriptMatches.length, 1, 'Expected exactly one inline game script');
  assert.doesNotThrow(() => new Function(scriptMatches[0][1]));
});

test('root directory contains robots.txt, sitemap.xml, favicon.svg, og-image.jpg, and manifest.webmanifest', () => {
  for (const file of ['robots.txt', 'sitemap.xml', 'favicon.svg', 'og-image.jpg', 'manifest.webmanifest']) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `Missing ${file}`);
  }

  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('Allow: /'));
  assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));

  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<urlset'));
  assert.ok(sitemap.includes(`<loc>${SITE_URL}/</loc>`));

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.match(manifest.name, /Khủng Long Chạy/);
});
