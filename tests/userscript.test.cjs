const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'fortnite-locker-sync.user.js'), 'utf8');
const license = fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').trim();
new vm.Script(source);
assert(source.includes(license), 'The userscript must retain the MIT license notice');

const flush = () => new Promise(resolve => setImmediate(resolve));
class Element {
  get textContent() { return this._text + this.children.map(node => node.textContent || '').join(''); }
  set textContent(value) { this._text = String(value); if (this.children) this.children = []; }
  constructor(tag, document) {
    this.tag = tag; this.document = document; this.children = []; this.style = {};
    this.hidden = false; this.disabled = false; this.textContent = ''; this.open = false;
    this.classList = { add() {}, remove() {} };
    this.contentDocument = null;
    this.contentWindow = { scrollTo() {} };
  }
  append(...nodes) {
    this.children.push(...nodes);
    for (const node of nodes) {
      node.parent = this;
      if (node.tag === 'iframe') this.document.frames.push(node);
    }
  }
  prepend(...nodes) { this.children.unshift(...nodes); }
  after() {}
  setAttribute(name, value) { this[name] = value; }
  attachShadow() { return new Element('shadow', this.document); }
  replaceChildren(...nodes) { this.children = nodes; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  remove() { this.removed = true; }
}
function harness({ url = 'https://fortnite.gg/locker?id=424242', owns = true, framed = false, links = [], language = 'en', browserLanguage = 'en' } = {}) {
  let time = 0, nextTimer = 0;
  const timers = new Map();
  const listeners = new Map();
  const document = {
    documentElement: { lang: language }, frames: [], nodes: [], hidden: false,
    createElement(tag) { const node = new Element(tag, this); this.nodes.push(node); return node; },
    createElementNS(ns, tag) { return this.createElement(tag); },
    querySelector(selector) {
      if (selector === '#change-privacy') return owns ? {} : null;
      return null;
    },
    querySelectorAll() { return links.map(href => ({ href })); },
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); }
  };
  document.body = new Element('body', document);
  const window = {
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); }
  };
  window.self = window; window.top = framed ? {} : window;
  const context = vm.createContext({
    URL, btoa, AbortController, console, document, window,
    navigator: { language: browserLanguage }, location: { href: url, reload() {} },
    Date: class extends Date { static now() { return time; } },
    setTimeout(fn, ms) { const id = ++nextTimer; timers.set(id, { fn, at: time + ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    fetch() { throw Error('Unexpected real fetch'); },
    GM_xmlhttpRequest() { throw Error('Unexpected real GM request'); },
    GM: { async openInTab() {} },
    DOMParser: class { parseFromString() { throw Error('Unexpected HTML parse'); } }
  });
  const exports = `
    globalThis.test = {config, supportedLanguages, normalizeLanguage, lang, translations, tr,
      valid, validDay, lockerURL, readLockerId, locker, mapped, compare, merge, approved,
      deflateLocker, importLink, request, fetchData, collect, login, fresh,
      renderedLocker, descriptions, confirmImport, preview, once, pause,
      launcher, close, dialog, ok, toggle, grid, tools, title, status, count,
      start(controller) { active=true; runController=controller; },
      replace(name, fn) {
        switch(name) {
          case 'request': request=fn; break;
          case 'fetchData': fetchData=fn; break;
          case 'renderedLocker': renderedLocker=fn; break;
          case 'pause': pause=fn; break;
          case 'fresh': fresh=fn; break;
          case 'login': login=fn; break;
          case 'collect': collect=fn; break;
          case 'descriptions': descriptions=fn; break;
          case 'preview': preview=fn; break;
          case 'confirmImport': confirmImport=fn; break;
          default: throw Error('Unknown test stub');
        }
      },
      state() { return {active,committed,reloadReady}; }
    };
  `;
  vm.runInContext(source.replace(/\}\)\(\);\s*$/, exports + '\n})();'), context);
  return {
    context, api: context.test, document, timers, listeners,
    replace(name, fn) {
      context.test.replace(name, fn);
    },
    start() { const controller = new AbortController(); context.test.start(controller); return controller; },
    async fireNext() {
      const entry = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      assert(entry, 'Expected a pending timer');
      timers.delete(entry[0]); time = entry[1].at; entry[1].fn(); await flush();
    }
  };
}
const base = [1, 2, 3];
const catalog = Object.fromEntries(Array.from({ length: 20000 }, (_, i) => ['cosmetic' + i, i + 1]));
const items = Array.from({ length: 3 }, (_, i) => ({ templateId: 'AthenaCharacter:cosmetic' + i, quantity: 1 }));
const signalError = error => error.name === 'AbortError';
const pendingUntilAbort = signal => new Promise((resolve, reject) => {
  signal.addEventListener('abort', () => reject(Object.assign(Error('aborted'), { name: 'AbortError' })), { once: true });
});
const decode = url => {
  const raw = zlib.inflateRawSync(Buffer.from(new URL(url).searchParams.get('import'), 'base64url')).toString();
  const [day, ...deltas] = raw.split(',');
  let id = 0;
  return { day, ids: deltas.map(delta => id += Number(delta)) };
};
let groups = 0;
async function check(name, run) { await run(); groups++; console.log('PASS', name); }

(async () => {
  await check('update metadata matches the userscript and points to the public distribution files', () => {
    const header = source.slice(0, source.indexOf('// ==/UserScript==') + '// ==/UserScript=='.length) + '\n';
    assert.equal(fs.readFileSync(path.join(root, 'fortnite-locker-sync.meta.js'), 'utf8'), header);
    assert.match(header, /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/cezzre\/fortnite-gg-locker-sync\/main\/fortnite-locker-sync\.meta\.js/);
    assert.match(header, /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/cezzre\/fortnite-gg-locker-sync\/main\/fortnite-locker-sync\.user\.js/);
    assert.match(header, /@grant\s+GM\.xmlHttpRequest/);
    assert.match(header, /@grant\s+GM_xmlhttpRequest/);
  });
  await check('modern GM requests work with promise-only and callback-plus-promise transports', async () => {
    for (const callbacks of [false, true]) {
      const h = harness(), controller = h.start(); let calls = 0;
      h.context.GM.xmlHttpRequest = details => {
        calls++; assert.equal(details.anonymous, true); assert.equal(details.redirect, 'error');
        const response = { status: 200, responseText: '{"ok":true}' };
        const promise = Promise.resolve().then(() => { if (callbacks) details.onload(response); return response; });
        promise.abort = () => {}; return promise;
      };
      const data = await h.api.request('https://example.invalid/test', undefined, undefined, controller.signal);
      assert.equal(data.ok, true); assert.equal(calls, 1); assert.equal(h.timers.size, 0);
    }
  });
  await check('modern request cancellation and rejected promises preserve cleanup', async () => {
    const h = harness(), controller = h.start(); let aborts = 0;
    h.context.GM.xmlHttpRequest = () => {
      let reject;
      const promise = new Promise((resolve, rej) => { reject = rej; });
      promise.abort = () => { aborts++; reject(Error('aborted')); }; return promise;
    };
    const canceled = assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, controller.signal), signalError);
    controller.abort(); await canceled; await flush();
    assert.equal(aborts, 1); assert.equal(h.timers.size, 0);
    const other = h.start();
    h.context.GM.xmlHttpRequest = () => Promise.reject(Error('transport error'));
    await assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, other.signal), /Could not connect/);
    assert.equal(h.timers.size, 0);
  });
  await check('all 13 languages cover every interface message and preserve text boundaries', () => {
    const codes = ['en', 'ar', 'de', 'es', 'es-419', 'fr', 'it', 'ja', 'ko', 'pl', 'pt-BR', 'ru', 'tr'];
    const pairs = new Map(Array.from(source.matchAll(/tr\('((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'\)/g), match => [match[1], match[2]]));
    assert(pairs.size >= 60);
    assert.deepEqual(Array.from(harness().api.supportedLanguages), codes);
    for (const language of codes) {
      const { api } = harness({ language });
      assert.equal(api.lang, language);
      for (const [en, it] of pairs) {
        const actual = api.tr(en, it);
        assert.equal(typeof actual, 'string', language + ': ' + en);
        assert(actual.trim(), language + ': ' + en);
        if (language === 'en') assert.equal(actual, en);
        else if (language === 'it') assert.equal(actual, it);
        else {
          assert(Object.hasOwn(api.translations[language], en), language + ': ' + en);
          assert.equal(actual, api.translations[language][en]);
        }
        assert.equal(/^\s/.test(actual), /^\s/.test(en), language + ': leading boundary');
        if (/\s$/.test(en)) assert(/\s$/.test(actual), language + ': trailing boundary');
      }
      assert.equal(api.tr('Future untranslated text'), 'Future untranslated text');
    }
  });
  await check('regional language tags and browser fallback resolve consistently', () => {
    for (const [language, expected] of [
      ['es-419', 'es-419'], ['es_MX', 'es-419'], ['es-AR', 'es-419'], ['es-419-u-nu-latn', 'es-419'],
      ['es-ES', 'es'], ['pt_BR', 'pt-BR'], ['PT-pt', 'pt-BR'], ['ja-JP', 'ja'],
      ['ko-KR', 'ko'], ['ar-SA', 'ar'], ['fr-CA', 'fr'], ['EN-us', 'en']
    ]) assert.equal(harness({ language }).api.lang, expected);
    assert.equal(harness({ language: '', browserLanguage: 'pl-PL' }).api.lang, 'pl');
    assert.equal(harness({ language: 'zh-CN', browserLanguage: 'ja-JP' }).api.lang, 'ja');
    assert.equal(harness({ language: 'fr', browserLanguage: 'ru' }).api.lang, 'fr');
    assert.equal(harness({ language: 'unknown', browserLanguage: 'unknown' }).api.lang, 'en');
  });
  await check('localized preview controls render for every language, with RTL only for Arabic', async () => {
    const labels = { en: 'Import', ar: 'استيراد', de: 'Importieren', es: 'Importar', 'es-419': 'Importar', fr: 'Importer', it: 'Importa', ja: 'インポート', ko: '가져오기', pl: 'Importuj', 'pt-BR': 'Importar', ru: 'Импорт', tr: 'İçe aktar' };
    for (const [language, label] of Object.entries(labels)) {
      const h = harness({ language }), controller = h.start();
      assert.equal(h.api.launcher.textContent, label);
      assert.equal(h.api.dialog.lang, language);
      assert.equal(h.api.dialog.dir, language === 'ar' ? 'rtl' : 'ltr');
      const preview = h.api.preview([
        { id: 1, name: 'Example A', type: 'Outfit', known: true },
        { id: 2, name: 'Example B', type: 'Outfit', known: false }
      ], 10000, controller.signal);
      assert.equal(h.api.count.textContent, h.api.tr('Selected: ', 'Selezionati: ') + '1 / 2');
      assert.equal(h.api.ok.textContent, h.api.tr('Import (', 'Importa (') + '1)');
      controller.abort(); assert.deepEqual(Array.from(await preview), []);
      assert.equal(h.timers.size, 0);
    }
  });
  await check('public cosmetic requests use the detected locale without account credentials', async () => {
    for (const language of harness().api.supportedLanguages) {
      const h = harness({ language }), controller = h.start(); let calls = 0;
      h.replace('request', async (url, auth, body) => {
        calls++; assert.equal(new URL(url).searchParams.get('language'), language);
        assert.equal(auth, undefined); assert.equal(body, undefined);
        return { data: [{ id: 'example', name: 'Example', type: { displayValue: 'Example type' } }] };
      });
      const rows = await h.api.descriptions([1], new Map([[1, { key: 'example', prefix: 'AthenaCharacter' }]]), controller.signal);
      assert.equal(rows[0].known, true); assert.equal(calls, 1);
    }
  });
  await check('startup scope, license, and all numeric safety settings', () => {
    for (const options of [
      { url: 'https://fortnite.gg/shop?id=2' },
      { url: 'https://fortnite.gg/locker?id=424242&custom-sort' },
      { url: 'https://fortnite.gg/locker?id=424242&import=test' },
      { framed: true }
    ]) assert.equal(harness(options).api, undefined);
    const config = harness().api.config;
    assert.equal('lockerId' in config, false); assert.equal('createdDay' in config, false);
    for (const [key, value] of Object.entries({ minCatalogEntries: 20000, maxEncodedLength: 31000, requestTimeoutMs: 60000, snapshotTimeoutMs: 9000, renderIdleTimeoutMs: 7000, sessionFallbackSeconds: 7200, sessionSafetyMarginMs: 30000 })) assert.equal(config[key], value);
  });
  await check('detect the current owned locker and reject invalid or ambiguous destinations', () => {
    assert.equal(harness().api.readLockerId(), '424242');
    assert.equal(harness({ url: 'https://fortnite.gg/locker?id=7' }).api.readLockerId(), '7');
    assert.equal(harness({ url: 'https://fortnite.gg/locker', links: ['https://fortnite.gg/locker?id=8'] }).api.readLockerId(), '8');
    for (const options of [
      { url: 'https://fortnite.gg/locker?id=0' },
      { url: 'https://fortnite.gg/locker?id=7&id=8' },
      { url: 'https://fortnite.gg/locker', links: ['https://attacker.invalid/locker?id=8'] },
      { url: 'https://fortnite.gg/locker', links: ['/locker?id=7', '/locker?id=8'] },
      { owns: false }
    ]) assert.throws(() => harness(options).api.readLockerId());
  });
  await check('254 DEFLATE round trips and complete import URL decoding', () => {
    const { deflateLocker, importLink } = harness().api;
    let seed = 0x12345678;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
    const samples = ['', '2021-02-03,1', '1,'.repeat(40000), '0'.repeat(100000)];
    for (let trial = 0; trial < 250; trial++) samples.push('2021-02-03,' + Array.from({ length: 1 + Math.floor(random() * 12000) }, () => 1 + Math.floor(random() ** 3 * 5000)).join(','));
    for (const raw of samples) assert.equal(zlib.inflateRawSync(Buffer.from(deflateLocker(raw))).toString(), raw);
    assert.deepEqual(decode(importLink([...base, 10], '2021-02-03', '424242')), { day: '2021-02-03', ids: [...base, 10] });
    assert.equal(new URL(importLink([10], '2022-04-05', '17')).searchParams.get('id'), '17');
    assert.equal(decode(importLink([10], '2022-04-05', '17')).day, '2022-04-05');
    assert.equal(importLink([...base, 10], '2021-02-03', '424242') instanceof Promise, false);
    assert.throws(() => importLink([1, 1], '2021-02-03', '424242'), /Invalid item list/);
    assert.throws(() => importLink([1], '2023-02-29', '424242'), /Invalid Epic profile creation date/);
    assert.throws(() => importLink([1], '2021-02-03', 'invalid'), /Invalid locker link/);
    let id = 0;
    const oversized = Array.from({ length: 12000 }, () => id += 1 + Math.floor(random() * 1e9));
    assert.throws(() => importLink(oversized, '2021-02-03', '424242'), /Import link too long/);
  });
  await check('ID and catalog safeguards support small accounts, first imports, and selected-only additions', () => {
    const { valid, mapped, compare, approved } = harness().api;
    for (const ids of [[], [0], [-1], [1, 1], [1.5], [Number.MAX_SAFE_INTEGER + 1]]) assert.equal(valid(ids), false);
    assert.throws(() => mapped(items, {}), /Incomplete catalog/);
    assert.equal(mapped(items.slice(1), catalog).result.size, 2);
    assert.equal(mapped(items, catalog).result.size, 3);
    assert.equal(mapped([...items, { templateId: 'AthenaCharacter:cosmetic3', quantity: 0 }], catalog).result.size, 3);
    assert.throws(() => mapped([{ templateId: 'AthenaCharacter:unmapped' }], catalog), /No cosmetics could be mapped/);
    assert.equal(mapped([], catalog).result.size, 0);
    const collision = mapped([...items, { templateId: 'AthenaCharacter:cosmetic3' }], { ...catalog, COSMETIC0: 19999 });
    assert.equal(collision.result.has(1), false); assert(collision.skipped.has('cosmetic0'));
    const incoming = new Set([...base, 10, 11]);
    assert.deepEqual(Array.from(compare(base, incoming)), [10, 11]);
    assert.throws(() => compare([...base, 1], incoming), /Incomplete locker/);
    assert.throws(() => compare(base, new Set([0])), /Incomplete locker/);
    assert.deepEqual(Array.from(compare([], incoming)), [...base, 10, 11]);
    assert.equal(compare([], new Set(Array.from({ length: 1000 }, (_, i) => i + 1))).length, 1000);
    assert.deepEqual(Array.from(approved([...base, 20], incoming, [10, 30])), [...base, 10, 20]);
    assert.deepEqual(Array.from(approved([], incoming, [10])), [10]);
  });
  await check('locker parsing still rejects partial, duplicate, invalid, and non-owned snapshots', () => {
    const { locker } = harness().api;
    const snapshot = (ids, count = ids.length, owns = true) => ({
      querySelector: selector => selector === '#change-privacy' ? owns && {} : { textContent: String(count) },
      querySelectorAll: selector => selector.startsWith('script') ? [{ textContent: 'var LockerItems=' + JSON.stringify(ids) }] : ids.map(id => ({ href: 'https://fortnite.gg/cosmetics?id=' + id }))
    });
    assert.deepEqual(Array.from(locker(snapshot([1, 2]))), [1, 2]);
    assert.deepEqual(Array.from(locker(snapshot([]))), []);
    const unconfirmedEmpty = snapshot([]); unconfirmedEmpty.querySelectorAll = () => [];
    assert.throws(() => locker(unconfirmedEmpty), /Incomplete locker/);
    assert.throws(() => locker(snapshot([], '')), /Incomplete locker/);
    for (const doc of [snapshot([1, 2], 3), snapshot([1, 1]), snapshot([1, 0]), snapshot([1, 2], 2, false)]) assert.throws(() => locker(doc), /Incomplete locker/);
  });
  await check('GM cancellation aborts transport, clears deadline, and rejects already-canceled work', async () => {
    const h = harness(), controller = h.start(); let calls = 0, aborts = 0;
    h.context.GM_xmlhttpRequest = details => { calls++; return { abort() { aborts++; details.onabort(); } }; };
    const result = assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, controller.signal), signalError);
    controller.abort(); await result;
    assert.equal(aborts, 1); assert.equal(h.timers.size, 0);
    await assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, controller.signal), signalError);
    assert.equal(calls, 1);
  });
  await check('GM independent timeout works without manager timeout callbacks', async () => {
    const h = harness(), controller = h.start(); let aborts = 0;
    h.context.GM_xmlhttpRequest = () => ({ abort() { aborts++; } });
    const result = assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, controller.signal), /Request timed out/);
    await h.fireNext(); await result;
    assert.equal(aborts, 1); assert.equal(h.timers.size, 0);
  });
  await check('GM success, HTTP error codes, cookie omission, and redirect protections', async () => {
    const h = harness(), controller = h.start(); let captured, aborts = 0;
    h.context.GM_xmlhttpRequest = details => {
      captured = details; queueMicrotask(() => details.onload({ status: 200, responseText: '{"ok":true}' }));
      return { abort() { aborts++; } };
    };
    assert.equal((await h.api.request('https://example.invalid/test', 'Bearer test', '{}', controller.signal)).ok, true);
    assert.equal(captured.anonymous, true); assert.equal(captured.redirect, 'error');
    assert.equal(captured.method, 'POST'); assert.equal(captured.headers['Content-Type'], 'application/json');
    assert.equal(h.timers.size, 0); controller.abort(); assert.equal(aborts, 0);
    const other = new AbortController();
    h.context.GM_xmlhttpRequest = details => { queueMicrotask(() => details.onload({ status: 400, responseText: '{"errorCode":"authorization_pending"}' })); return {}; };
    await assert.rejects(h.api.request('https://example.invalid/test', undefined, undefined, other.signal), error => error.code === 'authorization_pending');
    assert.equal(h.timers.size, 0);
  });
  await check('fetch cancellation and response-body deadlines abort native transport', async () => {
    const h = harness(), controller = h.start(); let inner;
    h.context.fetch = async (url, options) => { inner = options.signal; return { ok: true, json: () => pendingUntilAbort(inner) }; };
    const result = assert.rejects(h.api.fetchData('/api/items.json', { credentials: 'omit' }, 'json', controller.signal), /Request timed out/);
    await flush(); await h.fireNext(); await result;
    assert.equal(inner.aborted, true); assert.equal(h.timers.size, 0);
    const second = h.start();
    h.context.fetch = (url, options) => { inner = options.signal; return pendingUntilAbort(inner); };
    const canceled = assert.rejects(h.api.fetchData('/api/items.json', {}, 'json', second.signal), signalError);
    second.abort(); await canceled; assert.equal(inner.aborted, true); assert.equal(h.timers.size, 0);
  });
  await check('collect stops between profiles when canceled and preserves profile identity checks', async () => {
    const h = harness(), controller = h.start(); let calls = 0;
    h.replace('request', async () => { calls++; controller.abort(); return { profileChanges: [{ profile: { created: '2021-02-03', items: {} } }] }; });
    await assert.rejects(h.api.collect({ account_id: 'test', access_token: 'test' }, controller.signal), signalError);
    assert.equal(calls, 1);
    const h2 = harness(), c2 = h2.start();
    h2.replace('request', async () => ({ profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId: 'common_core', accountId: 'test', items: {} } }] }));
    await assert.rejects(h2.api.collect({ account_id: 'test', access_token: 'test' }, c2.signal), /does not match/);
    h2.replace('request', async () => ({ profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId: 'athena', accountId: 'other', created: '2021-02-03', items: {} } }] }));
    await assert.rejects(h2.api.collect({ account_id: 'test', access_token: 'test' }, c2.signal), /does not match/);
    h2.replace('request', async () => ({ profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId: 'athena', accountId: 'test', created: 'not-a-date', items: {} } }] }));
    await assert.rejects(h2.api.collect({ account_id: 'test', access_token: 'test' }, c2.signal), /Invalid Epic profile creation date/);
    h2.replace('request', async () => ({ profileChanges: [{ changeType: 'itemAdded', profile: { profileId: 'athena', accountId: 'test', created: '2021-02-03', items: {} } }] }));
    await assert.rejects(h2.api.collect({ account_id: 'test', access_token: 'test' }, c2.signal), /Incomplete profile/);
  });
  await check('derive the creation date and cosmetics from the signed-in account on each operation', async () => {
    const h = harness(), controller = h.start(); let calls = 0;
    h.replace('request', async (url, auth, body) => {
      calls++; assert.equal(auth, 'Bearer test'); assert.equal(body, '{}');
      const profileId = new URL(url).searchParams.get('profileId');
      return { profileChanges: [{ changeType: 'fullProfileUpdate', profile: {
        profileId, accountId: 'test', created: '2022-04-05T12:00:00Z',
        items: profileId === 'athena' ? { cosmetic: items[0] } : {}
      } }] };
    });
    h.replace('fetchData', async (url, options) => {
      assert.equal(url, '/api/items.json'); assert.equal(options.credentials, 'omit'); return catalog;
    });
    const result = await h.api.collect({ account_id: 'test', access_token: 'test' }, controller.signal);
    assert.equal(result.createdDay, '2022-04-05'); assert.equal(result.result.size, 1); assert.equal(calls, 2);
    assert.equal(h.api.validDay('2024-02-29'), true);
    assert.equal(h.api.validDay('2023-02-29'), false);
  });
  await check('metadata stays unauthenticated, local to each run, and cancellation propagates', async () => {
    const h = harness(), controller = h.start(); let calls = 0;
    const details = new Map([[10, { key: 'test', prefix: 'AthenaCharacter' }]]);
    h.replace('request', async (url, auth, body) => { calls++; assert.equal(auth, undefined); assert.equal(body, undefined); return { data: [{ id: 'TEST', name: 'Test', type: { displayValue: 'Outfit' } }] }; });
    assert.equal((await h.api.descriptions([10], details, controller.signal))[0].known, true);
    await h.api.descriptions([10], details, controller.signal); assert.equal(calls, 2);
    h.replace('request', async () => { controller.abort(); return { data: [] }; });
    await assert.rejects(h.api.descriptions([10], details, controller.signal), signalError);
  });
  await check('login uses a foreground Epic tab, handles polling, and cleans listeners on cancel', async () => {
    const h = harness(), controller = h.start(); const calls = []; let tab;
    h.replace('request', async (url, auth, body) => {
      calls.push(body);
      if (calls.length === 1) return { access_token: 'client-test' };
      if (calls.length === 2) return { verification_uri_complete: 'https://www.epicgames.com/activate?code=test', device_code: 'test', expires_in: 600, interval: 5 };
      return { access_token: 'session-test', account_id: 'test', expires_in: 3600 };
    });
    // Model a manager that interprets this parameter as a background boolean.
    // Passing {active:true} would be truthy and reproduce the background-tab bug.
    h.context.GM.openInTab = async (url, background) => { tab = { url, background, active: !background }; };
    const login = h.api.login(controller.signal); await flush();
    assert.equal(tab.background, false); assert.equal(tab.active, true); await h.fireNext();
    assert.equal((await login).account_id, 'test'); assert.equal(calls.length, 3); assert.equal(h.listeners.size, 0);
    const c2 = h.start(); calls.length = 0;
    const canceled = assert.rejects(h.api.login(c2.signal), signalError); await flush(); c2.abort(); await canceled;
    assert.equal(calls.length, 2); assert.equal(h.listeners.size, 0); assert.equal(h.timers.size, 0);
    const h2 = harness(), c3 = h2.start(); let count = 0;
    h2.replace('request', async () => ++count === 1 ? { access_token: 'test' } : { verification_uri_complete: 'https://epicgames.com.attacker.invalid/' });
    await assert.rejects(h2.api.login(c3.signal), /Invalid Epic Games link/);
  });
  await check('snapshot cancellation never starts a fallback iframe; rendered cancellation removes it', async () => {
    const h = harness(), controller = h.start(); let fallbacks = 0;
    h.replace('fetchData', async () => { controller.abort(); throw Error('read canceled'); });
    h.replace('renderedLocker', async () => { fallbacks++; return base; });
    await assert.rejects(h.api.fresh('424242', controller.signal), /read canceled/); assert.equal(fallbacks, 0);
    const h2 = harness(), c2 = h2.start();
    const rendered = assert.rejects(h2.api.renderedLocker('424242', c2.signal), signalError);
    c2.abort(); await rendered;
    assert.equal(h2.document.frames.length, 1); assert.equal(h2.document.frames[0].removed, true); assert.equal(h2.timers.size, 0);
  });
  await check('confirmation recovers from thrown and incomplete reads, with no resubmission', async () => {
    const h = harness(), controller = h.start(); const delays = []; let reads = 0;
    h.replace('pause', async ms => { delays.push(ms); });
    h.replace('fresh', async () => { reads++; if (reads === 1) throw Error('temporary HTTP 503'); return reads === 2 ? [1] : [1, 2]; });
    assert.deepEqual(Array.from(await h.api.confirmImport([1, 2], '424242', controller.signal)), [1, 2]);
    assert.equal(reads, 3); assert.deepEqual(delays, [1500, 2500, 4500]); assert.equal(h.document.frames.length, 0);
    reads = 0;
    h.replace('fresh', async () => { reads++; throw Error('temporary HTTP 503'); });
    await assert.rejects(h.api.confirmImport([1, 2], '424242', controller.signal), /Import not confirmed.*temporary HTTP 503/);
    assert.equal(reads, 3);
  });
  await check('preview requires a trusted confirmation, leaves unknown items unchecked, and cancels promptly', async () => {
    const h = harness(), controller = h.start();
    const rows = [{ id: 1, name: 'Known', type: 'Outfit', known: true }, { id: 2, name: 'Unknown', type: 'Outfit', known: false }];
    const preview = h.api.preview(rows, 10000, controller.signal);
    const checks = h.document.nodes.filter(node => node.tag === 'input');
    assert.equal(checks[0].checked, true); assert.equal(checks[1].checked, false);
    h.api.ok.onclick({ isTrusted: false }); assert.equal(h.api.ok.hidden, false);
    h.api.ok.onclick({ isTrusted: true }); assert.deepEqual(Array.from(await preview), [1]); assert.equal(h.timers.size, 0);
    const canceled = h.api.preview(rows, 10000, controller.signal); controller.abort();
    assert.deepEqual(Array.from(await canceled), []); assert.equal(h.api.ok.hidden, true); assert.equal(h.timers.size, 0);
    const c2 = h.start(), expired = h.api.preview(rows, 10, c2.signal); await h.fireNext();
    assert.deepEqual(Array.from(await expired), []);
  });

  function prepareFlow(h, { incoming = new Set([...base, 10, 11]), current = base, latest = [...base, 20], expires = 3600, selected = [10] } = {}) {
    let reads = 0, previews = 0;
    const confirmations = [];
    h.replace('login', async () => ({ account_id: 'test', access_token: 'test', expires_in: expires, displayName: 'Example player' }));
    h.replace('collect', async () => ({ result: incoming, skipped: new Set(), details: new Map(), createdDay: '2021-02-03' }));
    h.replace('descriptions', async ids => ids.map(id => ({ id, name: String(id), type: 'Outfit', known: true })));
    h.replace('preview', async () => {
      previews++; assert.match(h.api.status.textContent, /Example player/);
      assert.match(h.api.status.textContent, /locker #424242/); return selected;
    });
    h.replace('fresh', async lockerId => { assert.equal(lockerId, '424242'); reads++; if (reads === 1) return current; if (reads === 2) return latest; if (reads === 3) throw Error('temporary read error'); return [...latest, ...selected]; });
    h.replace('pause', async () => {});
    return { get reads() { return reads; }, get previews() { return previews; }, confirmations };
  }
  await check('complete workflow rereads before commit, preserves concurrent additions, and submits once', async () => {
    const h = harness(); const flow = prepareFlow(h);
    await h.api.launcher.onclick({ isTrusted: true });
    assert.equal(flow.reads, 4); assert.equal(h.document.frames.length, 1); assert.equal(h.document.frames[0].removed, true);
    assert.deepEqual(decode(h.document.frames[0].src).ids, [...base, 10, 20]);
    assert.equal(h.document.frames[0].referrerPolicy, 'no-referrer');
    assert.equal(h.api.status.textContent, 'Items added: 1. Total: 5.');
    assert.equal(h.api.close.textContent, 'Reload'); assert.equal(h.api.launcher.disabled, false);
    assert.equal(h.api.state().active, false); assert.equal(h.api.state().committed, false);
  });
  await check('existing selections, expired sessions, and invalid latest data prevent submission', async () => {
    for (const options of [{ latest: [...base, 10] }, { expires: 1 }, { latest: [1, 1] }]) {
      const h = harness(); prepareFlow(h, options); await h.api.launcher.onclick({ isTrusted: true });
      assert.equal(h.document.frames.length, 0);
      assert.match(h.api.status.textContent, /already in your locker|Session expired|Incomplete locker/);
    }
    const h = harness();
    const flow = prepareFlow(h, { current: [], latest: [], incoming: new Set(Array.from({ length: 1000 }, (_, i) => i + 1)) });
    await h.api.launcher.onclick({ isTrusted: true }); assert.equal(flow.previews, 1); assert.equal(h.document.frames.length, 1);
    assert.deepEqual(decode(h.document.frames[0].src).ids, [10]);
  });
  await check('untrusted launch, ownership, cross-tab lock, and commit-phase dismissal safeguards', async () => {
    const untrusted = harness(); prepareFlow(untrusted); await untrusted.api.launcher.onclick({ isTrusted: false }); assert.equal(untrusted.document.frames.length, 0);
    const nonowner = harness({ owns: false }); await nonowner.api.launcher.onclick({ isTrusted: true }); assert.match(nonowner.api.status.textContent, /Open your own locker/);
    const locked = harness(); prepareFlow(locked);
    locked.context.navigator.locks = { request: async (name, options, callback) => { assert.equal(name, 'locker-sync-424242'); assert.equal(options.ifAvailable, true); return callback(null); } };
    await locked.api.launcher.onclick({ isTrusted: true }); assert.match(locked.api.status.textContent, /Another tab/); assert.equal(locked.document.frames.length, 0);
    const h = harness(); prepareFlow(h); let finish;
    h.replace('confirmImport', ids => new Promise(resolve => { finish = () => resolve(ids); }));
    const run = h.api.launcher.onclick({ isTrusted: true }); await flush();
    assert.equal(h.api.state().committed, true); assert.equal(h.api.close.disabled, true);
    h.api.close.onclick(); assert.equal(h.api.dialog.open, true); assert.equal(h.api.state().active, true);
    let prevented = false; h.api.dialog.oncancel({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true); assert.equal(h.api.dialog.open, true);
    finish(); await run; assert.equal(h.document.frames.length, 1); assert.equal(h.api.close.disabled, false);
  });
  console.log(`All ${groups} check groups passed. No live network, sign-in, or import was used.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
