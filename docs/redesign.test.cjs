// Run after a Jekyll build using the production or combined development config.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.JEKYLL_TEST_SITE || path.resolve(__dirname, '../_site');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const base = new URL(read('index.html').match(/rel="canonical" href="([^"]+)"/)[1]);

test('main buyer routes have canonical URLs and one heading', () => {
  for (const route of ['', 'features/', 'pricing/', 'book-a-demo/', 'sales-order-management-software/',
    'production-scheduling-software/', 'bill-of-materials-software/', 'case-studies/', 'blog/',
    'erp-for-electronics/', 'security-and-hosting/', 'erp-manufacturing-workflow/',
    'about/', 'integrations/', 'ai-assistant/', 'case-studies/', 'accounting-integrations/',
    'api-integrations/', 'manufacturing-integrations/', 'ecommerce-integrations/',
    'reports/', 'erp-key-performance-indicators/', 'manufacturing-sales-analytics/', 'ai-in-erp/', 'mobile-erp/']) {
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
  const tenx = base.hostname === 'tenx.fraction.app';
  for (const [slug, id, redirect, pdf] of [
    ['erp-failing-signs-checklist', '35b77591-64ce-417f-9ce9-2c0e5af30419', 'lead-magnet-success/', 'erp-warning-signs.pdf'],
    ['spreadsheet-readiness-checklist', 'f80f4546-168f-478a-83e3-d8515921d53a', 'lead-magnet-success/', 'spreadsheet-readiness.pdf'],
    ['lp/erp-strategy-call', 'efc11f49-51aa-4312-bbef-4945ae45aeae', 'strategy-call-success/'],
    ['book-a-demo', '072de23b-0398-4bb2-85b6-c88115fe276b', 'success/'],
    ['erp-manufacturing-workflow', '62895e64-92ee-49af-9cf0-8a491fc47e1f', 'lead-magnet-success/', 'manufacturing-workflow.pdf'],
    ['erp-implementation-guide', '4a432a7b-16c2-4734-8a20-3c2b4af74246', 'lead-magnet-success/', 'erp-implementation-guide.pdf']
  ]) {
    const html = read(slug + '/index.html');
    const form = Array.from(html.matchAll(/<form\b[^>]*>/g), match => match[0])
      .find(tag => tag.includes('data-form-id="' + id + '"'));
    assert.ok(form, slug);
    const endpoint = tenx ? '/markt/api/website/forms' : 'https://tenx.fraction.app/fraction-forms/api/website/forms';
    assert.ok(form.includes('data-cmo-url="' + endpoint + '"'), slug);
    assert.doesNotMatch(form, /data-hubspot-api-form/, slug);
    assert.match(html, /name="marketing"/);
    const target = pdf ? new URL('assets/files/' + pdf, base).pathname : new URL(redirect, base).href;
    assert.ok(form.includes('data-redirect-url="' + target + '"'), slug);
    if (pdf) assert.ok(fs.existsSync(path.join(root, 'assets/files', pdf)), pdf);
    assert.match(html, /hubspot-forms.min.js/);
  }
});

test('product pages and feature directory link to existing pages and sections', () => {
  const menu = read('index.html').match(/<details class="nav-dropdown product-menu">([\s\S]*?)<\/details>/)[1];
  const routes = new Set(['features/', 'pricing/', 'customer-price-lists/',
    'parts-and-inventory/', 'purchasing/', 'supplier-rfqs/', 'consumable-management/']);
  for (const [, href] of menu.matchAll(/href="([^"]+)"/g)) {
    const target = new URL(href, base);
    const route = target.pathname.slice(base.pathname.length);
    if (route) routes.add(route);
  }
  for (const route of routes) {
    const html = read(route + 'index.html');
    assert.equal(html.match(/<h1\b/g)?.length, 1, route);
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    if (!['features/', 'pricing/'].includes(route)) {
      assert.match(main, /id="feature-list-title">[^<]+</, route);
    }
    for (const [, href] of main.matchAll(/href="([^"]+)"/g)) {
      const target = new URL(href, new URL(route, base));
      if (target.origin !== base.origin || !target.pathname.endsWith('/')) continue;
      assert.ok(target.pathname.startsWith(base.pathname), route + ' → ' + href);
      const page = read(target.pathname.slice(base.pathname.length) + 'index.html');
      if (target.hash) assert.ok(page.includes('id="' + target.hash.slice(1) + '"'), route + ' → ' + href);
    }
  }
});

test('production planning redirects to the scheduling page', () => {
  const redirect = read('production-planning-software/index.html');
  const destination = new URL('production-scheduling-software/', base);
  assert.ok(redirect.includes('http-equiv="refresh" content="0; url=' + destination + '"'));
  assert.ok(!read('features/index.html').includes('href="' + base.pathname + 'production-planning-software/"'));
});

test('KPI and report catalogues pair each title with an icon and explanation', () => {
  for (const route of ['reports/', 'erp-key-performance-indicators/']) {
    const html = read(route + 'index.html');
    const entries = html.split('id="measure-heading"')[1].split('</main>')[0].match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
    assert.equal(entries.length, 15, route);
    for (const entry of entries) {
      assert.match(entry, /<path d="M[^"]+"/);
      assert.match(entry, /<h4>[^<]+<\/h4>/);
      assert.match(entry, /<p>[^<]+<\/p>/);
    }
  }
});

test('customer and industry directories link to the full stories and worked examples', () => {
  for (const [route, grid, count, marker] of [
    ['case-studies', 'story-grid', 3, 'class="wrap customer-story"'],
    ['industries', 'industry-grid', 4, 'id="example"']
  ]) {
    const directory = read(route + '/index.html').split('class="wrap ' + grid + '"')[1].split('</div>')[0];
    const destinations = new Set([...directory.matchAll(/href="([^"]+)"/g)].map(match => match[1]));
    assert.equal(destinations.size, count);
    for (const href of destinations) {
      assert.ok(href.startsWith(base.pathname), href);
      const html = read(href.slice(base.pathname.length) + 'index.html');
      assert.ok(html.includes(marker), href);
      assert.equal(html.match(/<h1\b/g)?.length, 1, href);
    }
  }
});

test('sitemap entries and local redirects lead directly to canonical pages', () => {
  const redirects = JSON.parse(read('redirects.json'));
  const listed = new Set();
  for (const [, url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    assert.ok(url.startsWith(base.href), url);
    assert.ok(!listed.has(url), url);
    listed.add(url);
    const route = decodeURIComponent(url.slice(base.href.length));
    if (route && !route.endsWith('/')) continue;
    const html = read(route + 'index.html');
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), url);
    assert.match(html, /name="description" content="[^"]+"/, url);
  }
  for (const [from, to] of Object.entries(redirects)) {
    if (!to.startsWith(base.href)) continue;
    const route = new URL(to).pathname.slice(base.pathname.length);
    assert.ok(!redirects['/' + route], from + ' → ' + to);
    assert.ok(fs.existsSync(path.join(root, route, 'index.html')), from + ' → ' + to);
  }
});

test('homepage job steps lead to product pages and plan features stay visible', () => {
  const home = read('index.html');
  const steps = [...home.matchAll(/data-url="([^"]+)" data-link="/g)];
  assert.equal(steps.length, 7);
  for (const [, url] of steps) {
    assert.ok(url.startsWith(base.pathname));
    assert.match(read(url.slice(base.pathname.length) + 'index.html'), /<h1\b/);
  }
  assert.doesNotMatch(home, /class="workflow-stages"|full-size screenshot/);
  const plans = read('pricing/index.html').split('class="plan-grid"')[1].split('</section>')[0];
  assert.equal(plans.match(/class="plan-features"/g)?.length, 4);
  assert.doesNotMatch(plans, /<details\b/);
});

test('all form placements use CMO with explicit marketing choice', () => {
  const methods = new Set();
  const endpoint = base.hostname === 'tenx.fraction.app' ? '/markt/api/website/forms' :
    'https://tenx.fraction.app/fraction-forms/api/website/forms';
  function scan(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { scan(file); continue; }
      if (!file.endsWith('.html')) continue;
      const html = fs.readFileSync(file, 'utf8');
      for (const [form] of html.matchAll(/<form\b[^>]*data-form-id="[^"]*"[^>]*>[\s\S]*?<\/form>/g)) {
        const id = form.match(/data-form-id="([^"]+)"/)[1];
        methods.add(id);
        assert.ok(form.includes('data-cmo-url="' + endpoint + '"'), file);
        assert.match(html, /hubspot-forms.min.js/, file);
        const checkbox = form.match(/<input [^>]*name="marketing"[^>]*>/);
        if (id.startsWith('8171a28f-')) { assert.equal(checkbox, null); continue; }
        assert.ok(checkbox, file);
        assert.doesNotMatch(checkbox[0], /checked/);
        assert.equal(checkbox[0].includes('required'), id.startsWith('63ddf8b0-'));
      }
    }
  }
  scan(root);
  assert.equal(methods.size, 9);
  assert.doesNotMatch(read('assets/js/hubspot-forms.min.js'), /hsforms\.com/);
});
