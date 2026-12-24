// Run after a Jekyll build using the production or combined development config.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../_site');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const base = new URL(read('index.html').match(/rel="canonical" href="([^"]+)"/)[1]);

test('main buyer routes have canonical URLs and one heading', () => {
  for (const route of ['', 'features/', 'pricing/', 'book-a-demo/', 'sales-order-management-software/',
    'production-scheduling-software/', 'bill-of-materials-software/', 'case-studies/', 'blog/',
    'erp-for-electronics/', 'security-and-hosting/', 'erp-manufacturing-workflow/']) {
    const html = read(route + 'index.html');
    assert.ok(html.includes('rel="canonical" href="' + new URL(route, base) + '"'), route);
    assert.equal(html.match(/<h1\b/g)?.length, 1, route);
    assert.doesNotMatch(html, /class="compare"|href="[^"]*\/concepts\/three\//);
    assert.match(html, /class="nav-actions"/);
  }
  assert.doesNotMatch(read('sitemap.xml'), /\/concepts\//);
});

test('each product gallery has matching images and controls', () => {
  for (const name of fs.readdirSync(root)) {
    const file = path.join(name, 'index.html');
    if (!fs.existsSync(path.join(root, file))) continue;
    const html = read(file);
    if (!html.includes('id="screenshots"')) continue;
    for (const [, id] of html.matchAll(/aria-controls="(view-\d+)"/g)) {
      assert.ok(html.includes('id="' + id + '"'), file + ' ' + id);
    }
    for (const [, src] of html.matchAll(/<img [^>]*src="([^"]+)"/g)) {
      if (!src.startsWith(base.pathname)) continue;
      assert.ok(fs.existsSync(path.join(root, decodeURIComponent(src.slice(base.pathname.length)))), src);
    }
  }
});

test('demo and guide forms keep submission and redirect targets', () => {
  for (const [slug, id, redirect] of [
    ['book-a-demo', '072de23b-0398-4bb2-85b6-c88115fe276b', 'success/'],
    ['erp-manufacturing-workflow', '62895e64-92ee-49af-9cf0-8a491fc47e1f', 'lead-magnet-success/'],
    ['erp-implementation-guide', '4a432a7b-16c2-4734-8a20-3c2b4af74246', 'lead-magnet-success/']
  ]) {
    const html = read(slug + '/index.html');
    assert.ok(html.includes('data-form-id="' + id + '"'));
    assert.ok(html.includes('data-redirect-url="' + new URL(redirect, base) + '"'));
    assert.match(html, /hubspot-forms.min.js/);
  }
});
