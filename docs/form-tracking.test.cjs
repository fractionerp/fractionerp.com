// Run with node --test docs/form-tracking.test.cjs. No network calls.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const scripts = ['cookie-consent', 'hubspot-forms'].map(name =>
  fs.readFileSync('assets/js/' + name + '.min.js', 'utf8'));

function visit(search, cookies, sessionStorage, ok = true, optIn = false, path = '/book-a-demo/', referrer = '') {
  const events = [];
  let submit, payload;
  const form = {
    dataset: {cmoUrl: 'https://tenx.fraction.app/fraction-forms/api/website/forms', formId: '072de23b-0398-4bb2-85b6-c88115fe276b'},
    querySelector: name => name.includes('website') ? {value: ''} : name.includes('marketing') ? {checked: optIn, nextElementSibling: {textContent:'Consent text'}} : null,
    querySelectorAll: () => [], hasAttribute: () => false,
    dispatchEvent() {}, reset() {}, addEventListener(name, fn) { submit = fn; }
  };
  const window = {
    location: new URL('https://fractionerp.com' + path + search),
    crypto: require('node:crypto'), sessionStorage, setTimeout, clearTimeout,
    gtag(type, name, params) {
      if (type === 'event') { events.push(name); params.event_callback(); }
    }
  };
  const document = {referrer, cookie: cookies, readyState: 'complete', getElementById: () => null,
    querySelectorAll: () => [form]};
  const context = vm.createContext({window, document, URL, URLSearchParams,
    FormData: class extends Map { constructor() { super([['lead_source_detail', 'Demo']]); } }, CustomEvent: class {},
    fetch: async (_, options) => {
      payload = JSON.parse(options.body);
      return {ok, json: async () => ({accepted: true})};
    }});
  scripts.forEach(script => vm.runInContext(script, context));
  return async id => {
    if (id) form.dataset.formId = id;
    submit({preventDefault() {}});
    await new Promise(resolve => setImmediate(resolve));
    return {url: payload.page, events, payload};
  };
}

const analytics = 'cookie_consent=accepted';
const all = analytics + '; ad_measurement=accepted';
const tags = '?utm_source=google&gclid=abc&email=private';
test('a tagged entry carries only permitted fields across pages and honours withdrawal', async () => {
  const storage = {setItem(k,v) {this[k]=v;}, getItem(k) {return this[k];}, removeItem(k) {delete this[k];}};
  visit(tags, all, storage, true, false, '/pricing/', 'https://search.example/private?q=secret');
  const demo = await visit('', all, storage)();
  assert.equal(new URL(demo.url).search, '?utm_source=google&gclid=abc');
  assert.equal(demo.payload.fields.lead_source_detail, 'Demo | Landing: /pricing/ | Referrer: search.example');
  assert.deepEqual(demo.events, ['demo_request']);
  const newsletter = await visit('', analytics, storage)('63ddf8b0-3b4f-49a7-8ed2-d457c2f07ace');
  assert.equal(new URL(newsletter.url).search, '?utm_source=google');
  assert.deepEqual(newsletter.events, ['newsletter_signup']);
  const denied = await visit(tags, 'cookie_consent=rejected', storage)();
  assert.equal(new URL(denied.url).search, '');
  assert.deepEqual(denied.events, []);
  assert.equal(denied.payload.fields.lead_source_detail, 'Demo');
  assert.equal(storage.fraction_entry, undefined);
  assert.equal(storage.fraction_campaign, undefined);
});
test('failed submissions never count and blocked storage does not prevent submission', async () => {
  assert.deepEqual((await visit(tags, all, undefined, false)()).events, []);
  const result = await visit(tags, all)('efc11f49-51aa-4312-bbef-4945ae45aeae');
  assert.deepEqual(result.events, ['strategy_call']);
  assert.equal(new URL(result.url).searchParams.get('gclid'), 'abc');
});

test('CMO retries use one ID, require acceptance and never fall back to HubSpot', async () => {
  const calls = [];
  let submit, accepted = 0;
  const status = {appendChild() {}};
  const form = {
    dataset: {formId: '4a432a7b-16c2-4734-8a20-3c2b4af74246', cmoUrl: '/markt/api/website/forms'},
    querySelector: name => name === '.fraction-form-status' ? status : name.includes('website') ? {value: ''} : null,
    querySelectorAll: () => [], hasAttribute: key => key === 'data-cmo-url',
    dispatchEvent() { accepted++; }, reset() {}, addEventListener(name, fn) { submit = fn; }
  };
  let download;
  const window = { location: {href: 'https://tenx.fraction.app/fractionerp.com/contact/', assign(url) {download = url;}},
    crypto: require('node:crypto'), sessionStorage: undefined };
  const document = {createElement: () => ({}), cookie:'cookie_consent=accepted; ad_measurement=accepted', readyState:'complete',
    getElementById: () => null, querySelectorAll: () => [form]};
  const context = vm.createContext({window, document, URL, URLSearchParams, CustomEvent: class {},
    FormData: class extends Map { constructor() {super([['email','a@example.org'], ['website','']]);} },
    fetch: async (url, options) => {
      calls.push({url, data:JSON.parse(options.body)});
      return {ok: calls.length > 1, status: calls.length === 1 ? 401 : 200, json:async () => ({accepted:true, pdf_version:"bb690127-c871-48d0-b3ac-aa3bd74d6d5f"})};
    }});
  scripts.forEach(script => vm.runInContext(script, context));
  for (let i=0;i<2;i++) {
    submit({preventDefault() {}});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(accepted,i);
    if (!i) assert.match(status.textContent, /something went wrong.*call us on .*1219/);
  }
  assert.equal(download,"https://tenx.fraction.app/markt/api/lead-magnets/pdf/bb690127-c871-48d0-b3ac-aa3bd74d6d5f");
  assert.equal(calls.length,2);
  assert.ok(calls.every(call => call.url === form.dataset.cmoUrl));
  assert.equal(calls[0].data.id,calls[1].data.id);
  assert.equal(calls[0].data.marketing,false);
  assert.equal(calls[0].data.form,'implementation_guide');
  assert.deepEqual(calls[0].data.fields,{email:'a@example.org', lead_source_detail:'Landing: /fractionerp.com/contact/'});
});

test('marketing permission is independent of analytics and ads', async () => {
  const {payload} = await visit(tags, all)();
  assert.equal(payload.marketing, false);
  assert.equal(payload.notice, '');
  assert.equal(payload.form, 'demo_request');
  const consent = (await visit(tags, '', undefined, true, true)()).payload;
  assert.equal(consent.marketing, true);
  assert.equal(consent.notice, 'Consent text');
  assert.equal(consent.analytics, false);
});
