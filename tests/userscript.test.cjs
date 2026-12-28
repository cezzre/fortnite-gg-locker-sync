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
  getBoundingClientRect() { return { left: 0, width: 0 }; }
  setAttribute(name, value) { this[name] = value; }
  attachShadow() { return new Element('shadow', this.document); }
  replaceChildren(...nodes) { this.children = nodes; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  remove() { this.removed = true; }
}
function harness({ url = 'https://fortnite.gg/locker?id=424242', owns = true, framed = false, links = [], menu = [], language = 'en', browserLanguage = 'en', now = 0 } = {}) {
  let time = now, nextTimer = 0;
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
    querySelectorAll(selector) { return selector === 'nav a[href]' ? menu : links.map(href => ({ href })); },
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
    URL, URLSearchParams, btoa, AbortController, console, document, window, crypto: require('node:crypto').webcrypto,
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
      valid, validDay, lockerURL, readLockerId, locker, mapped, compare, merge, approved, remaining,
      deflateLocker, importLink, request, reach, fetchData, collect, login, fresh,
      renderedLocker, descriptions, confirmImport, preview, once, pause,
      isSprites, spriteMessages, spriteMessageKeys, spritePreviewLabels, st, spriteModules, spriteDeployment,
      spriteURL, readSpriteId, spriteSnapshot, spriteCatalog, spriteLevel, spriteInventory,
      collectSprites, spritePlan, freshSprites, spriteWritePending, confirmSprites, onceSprites,
      statRows, statTotal, statGroups, modeNames, deviceName, obtainedItems, questsDone, teammates, rankedModes, rankName, seasonHistory, seasonStarts, seasonRanks, windowRows, lockerUse, collectStats, onceStats, statsLauncher, host, launcher, close, dialog, ok, toggle, grid, title, status, count,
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
          case 'readSpriteId': readSpriteId=fn; break;
          case 'spriteSnapshot': spriteSnapshot=fn; break;
          case 'collectSprites': collectSprites=fn; break;
          case 'freshSprites': freshSprites=fn; break;
          case 'confirmSprites': confirmSprites=fn; break;
          default: throw Error('Unknown test stub');
        }
      },
      state() { return {active,committed,reloadReady}; }
    };
  `;
  vm.runInContext(source.replace(/\}\)\(\);\s*$/, exports + '\n})();'), context);
  // These two stay for the life of the page; everything else must be cleaned up.
  const pageEvents = { click: listeners.get('click'), load: listeners.get('load') };
  listeners.delete('click'); listeners.delete('load');
  return {
    context, api: context.test, document, timers, listeners, pageEvents,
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
    const pairs = new Map(Array.from(source.matchAll(/\btr\(\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',?\s*\)/g), match => [match[1], match[2]]));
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
  await check('locker preview groups items by type, keeps unnamed items last, and shares the site stylesheets', async () => {
    const h = harness(), controller = h.start(), { api } = h;
    assert.deepEqual(h.document.nodes.filter(node => node.tag === 'link').map(node => node.href),
      ['https://fortnite.gg/css/global.css', 'https://fortnite.gg/css/sprites.css']);
    const pending = api.preview([
      { id: 1, name: 'Unnamed', type: 'AthenaDance', known: false }, { id: 2, name: 'Wave', type: 'Emote', known: true },
      { id: 3, name: 'Dance', type: 'Emote', known: true }, { id: 4, name: 'Knight', type: 'Outfit', known: true }
    ], 10000, controller.signal);
    assert.deepEqual(h.document.nodes.filter(node => node.tag === 'h3').map(node => node.textContent), ['Emote 2', 'Outfit 1', 'ID only 1']);
    assert.equal(api.toggle.hidden, false); assert.equal(api.ok.textContent, 'Import (3)');
    const [emotes] = h.document.nodes.filter(node => node.className === 'sprite-chip' && node !== api.toggle);
    assert.equal(emotes.textContent, 'Deselect all'); emotes.onclick();
    assert.equal(api.ok.textContent, 'Import (1)'); assert.equal(emotes.textContent, 'Select all');
    api.toggle.onclick(); assert.equal(api.ok.textContent, 'Import (4)');
    api.toggle.onclick(); assert.equal(api.ok.disabled, true); emotes.onclick();
    api.ok.onclick({ isTrusted: true }); assert.deepEqual(Array.from(await pending).sort(), [2, 3]);
    assert.equal(api.toggle.hidden, true);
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
      { url: 'https://fortnite.gg/locker?id=424242&custom-sort' },
      { url: 'https://fortnite.gg/locker?id=424242&import=test' },
      { framed: true }
    ]) assert.equal(harness(options).api, undefined);
    // Other pages get only the menu entry: no import button, dialog or stylesheet.
    for (const url of ['https://fortnite.gg/shop?id=2', 'https://fortnite.gg/', 'https://fortnite.gg/cosmetics?id=2']) {
      const h = harness({ url }); assert.equal(h.document.body.children.length, 0); assert(!h.api.launcher.parent); assert(!h.api.statsLauncher);
    }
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
  await check('locker parsing reads the aliased list and requires cards when the counter is blank', () => {
    const { locker } = harness().api;
    const page = ({ ids = [1, 2, 3], cards = [1, 2], count = '', owns = true, counter = true, code } = {}) => ({
      querySelector: selector => selector === '#change-privacy' ? (owns ? {} : null) : counter ? { textContent: String(count) } : null,
      querySelectorAll: selector => selector.startsWith('script')
        ? (code || ['var ThisItems=' + JSON.stringify(ids) + ';', 'LockerItems=ThisItems;IsMy=true;']).map(textContent => ({ textContent }))
        : cards.map(id => ({ href: 'https://fortnite.gg/cosmetics?id=' + id }))
    });
    assert.deepEqual(Array.from(locker(page())), [1, 2, 3]);
    assert.deepEqual(Array.from(locker(page({ count: '3' }))), [1, 2, 3]);
    assert.deepEqual(Array.from(locker(page({ ids: [], cards: [], count: '0' }))), []);
    for (const options of [
      { cards: [1, 9] }, { cards: [] }, { ids: [], cards: [] }, { ids: [1, 1, 2] }, { count: '4' },
      { owns: false }, { counter: false }, { code: ['var ThisItems=[1,2,3];'] }, { code: ['LockerItems=ThisItems;'] },
      { code: ['var ThisItems=[1,2,', 'LockerItems=ThisItems;'] }
    ]) assert.throws(() => locker(page(options)), /Incomplete locker/, JSON.stringify(options));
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
      if (url.startsWith('https://fortnite-api.com/')) { assert.equal(auth, undefined); assert.equal(body, undefined); return { data: [] }; }
      calls++; assert.equal(auth, 'Bearer test'); assert.equal(body, '{}');
      const profileId = new URL(url).searchParams.get('profileId');
      return { profileChanges: [{ changeType: 'fullProfileUpdate', profile: {
        profileId, accountId: 'test', created: '2022-04-05T12:00:00Z',
        items: profileId === 'athena' ? { cosmetic: items[0] } : {}
      } }] };
    });
    h.replace('fetchData', async (url, options) => {
      assert.equal(options.credentials, 'omit'); if (url === '/api/bundles.json') return {};
      assert.equal(url, '/api/items.json'); return catalog;
    });
    const result = await h.api.collect({ account_id: 'test', access_token: 'test' }, controller.signal);
    assert.equal(result.createdDay, '2022-04-05'); assert.equal(result.result.size, 1); assert.equal(calls, 2);
    assert.equal(h.api.validDay('2024-02-29'), true);
    assert.equal(h.api.validDay('2023-02-29'), false);
  });
  await check('built-in emotes and complete bundles are derived only from owned items', () => {
    const { mapped } = harness().api;
    const cosmetics = [
      { id: 'COSMETIC0', builtInEmoteIds: ['Cosmetic50', 'cosmetic1', 'missing'] },
      { id: 'cosmetic9', builtInEmoteIds: ['cosmetic51'] }, { id: 'cosmetic2' }, null
    ];
    const bundles = {
      Cosmetic100: { items: ['Cosmetic0', 'cosmetic50'] }, // Complete, thanks to a built-in emote.
      cosmetic101: { items: ['cosmetic0', 'cosmetic9'] }, cosmetic102: { items: ['cosmetic0', false] },
      cosmetic103: { items: ['cosmetic0', 'missing'] }, cosmetic104: { items: [] }, cosmetic105: {}, cosmetic106: null,
      cosmetic107: { items: ['cosmetic100'] }, missing: { items: ['cosmetic0'] }
    };
    const { result, details } = mapped(items, catalog, cosmetics, bundles);
    assert.deepEqual([...result], [1, 2, 3, 51, 101]);
    assert.equal(details.get(51).key, 'cosmetic50'); assert.equal(details.get(2).prefix, 'AthenaCharacter');
    assert.equal(details.get(101).parts, 2); assert.equal(details.get(51).parts, undefined);
    assert.equal(mapped([{ ...items[0], quantity: 0 }], catalog, cosmetics, bundles).result.size, 0);
    assert.deepEqual([...mapped(items, catalog, null, null).result], [1, 2, 3]);
  });
  await check('missing bundle or emote lists never stop an import, and cancellation still does', async () => {
    const run = async (failing, abort) => {
      const h = harness(), controller = h.start();
      const fail = () => { if (abort) controller.abort(); throw Error('unavailable'); };
      h.replace('request', async url => {
        if (url.startsWith('https://fortnite-api.com/')) return failing === 'emotes' ? fail() : { data: [{ id: 'cosmetic0', builtInEmoteIds: ['cosmetic50'] }] };
        const profileId = new URL(url).searchParams.get('profileId');
        return { profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId, accountId: 'test', created: '2022-04-05', items: profileId === 'athena' ? { a: items[0] } : {} } }] };
      });
      h.replace('fetchData', async url => url === '/api/items.json' ? catalog : failing === 'bundles' ? fail() : { cosmetic100: { items: ['cosmetic0'] } });
      return h.api.collect({ account_id: 'test', access_token: 'test' }, controller.signal);
    };
    for (const [failing, ids] of [[null, [1, 51, 101]], ['emotes', [1, 101]], ['bundles', [1, 51]]]) {
      const { result, partial } = await run(failing);
      assert.deepEqual([...result], ids); assert.equal(partial, failing !== null);
    }
    await assert.rejects(run('emotes', true)); await assert.rejects(run('bundles', true));
  });
  await check('possible bundles stay unselected in their own last group and need no name lookup', async () => {
    const h = harness(), controller = h.start(); let calls = 0;
    h.replace('request', async () => { calls++; return { data: [] }; });
    const details = new Map([[1, { key: 'example', prefix: 'AthenaCharacter' }], [2, { key: 'LH_AkimboEnvoyGear_Bundle', prefix: 'Bundle', parts: 4 }]]);
    const rows = await h.api.descriptions([1, 2], details, controller.signal, [{ id: 'example', name: 'Example', type: { displayValue: 'Outfit' } }]);
    assert.equal(calls, 0);
    const bundle = rows.find(row => row.id === 2);
    assert.equal(bundle.name, 'LH Akimbo Envoy Gear'); assert.equal(bundle.known, false);
    const pending = h.api.preview([bundle, { id: 3, name: 'raw', type: 'AthenaDance', known: false }, rows.find(row => row.id === 1)], 10000, controller.signal);
    assert.deepEqual(h.document.nodes.filter(node => node.tag === 'h3').map(node => node.textContent), ['Outfit 1', 'ID only 1', 'Bundles you may own 1']);
    assert(h.document.nodes.some(node => node.className === 'note' && node.textContent === 'Items owned: 4'));
    h.api.ok.onclick({ isTrusted: true }); assert.deepEqual(Array.from(await pending), [1]);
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
  await check('banner names use the v1 endpoint and stay distinguishable', async () => {
    const h = harness(), controller = h.start(); const paths = [];
    h.replace('request', async url => {
      const { pathname } = new URL(url); paths.push(pathname);
      if (pathname !== '/v1/banners') return { data: [] };
      return { data: [{ id: 'BannerA', devName: 'ClawPad', name: 'Banner Icon' }, { id: 'BannerB', name: 'Banner Icon' }] };
    });
    const rows = await h.api.descriptions([1, 2], new Map([[1, { key: 'bannera', prefix: 'HomebaseBannerIcon' }], [2, { key: 'bannerb', prefix: 'HomebaseBannerIcon' }]]), controller.signal);
    assert.deepEqual(Array.from(rows, row => [row.id, row.name, row.type, row.known]), [[2, 'Banner Icon', 'Banner', true], [1, 'ClawPad', 'Banner', true]]);
    assert(paths.includes('/v2/cosmetics/br')); assert.equal(paths.at(-1), '/v1/banners');
  });
  await check('sign-in polling survives transient errors but stops on real rejections', async () => {
    const run = async responses => {
      const h = harness(), controller = h.start(); let calls = 0;
      h.context.GM_xmlhttpRequest = details => {
        const reply = [{ access_token: 'client' }, { verification_uri_complete: 'https://www.epicgames.com/activate', device_code: 'test', expires_in: 600, interval: 5 }, ...responses][calls++];
        queueMicrotask(() => reply === 'offline' ? details.onerror()
          : details.onload({ status: reply.status || 200, responseText: JSON.stringify(reply) }));
        return { abort() {} };
      };
      const result = h.api.login(controller.signal).then(session => session.account_id, error => error);
      await flush(); await flush();
      for (let i = 0; i < responses.length; i++) { await h.fireNext(); await flush(); }
      const value = await result; assert.equal(h.listeners.size, 0); assert.equal(h.timers.size, 0);
      return { value, polls: calls - 2 };
    };
    const session = { access_token: 'session', account_id: 'test' };
    assert.deepEqual(await run(['offline', { status: 503 }, { status: 429 }, { status: 400, errorCode: 'authorization_pending' }, session]), { value: 'test', polls: 5 });
    const denied = await run([{ status: 400, errorCode: 'access_denied' }]);
    assert.equal(denied.value.code, 'access_denied'); assert.equal(denied.polls, 1);
  });
  await check('requests blocked by a permission prompt resume, stay bounded, and never repeat real rejections', async () => {
    const start = (replies, wait) => {
      const h = harness(), controller = h.start(); const calls = [];
      h.api.status.textContent = 'Before';
      h.context.GM_xmlhttpRequest = details => {
        calls.push(details.url); const reply = replies[Math.min(calls.length, replies.length) - 1];
        queueMicrotask(() => reply ? details.onload({ status: reply, responseText: '{"ok":true}' }) : details.onerror());
        return { abort() {} };
      };
      const result = h.api.reach('https://example.invalid/test', undefined, undefined, controller.signal, wait).then(data => data.ok, error => error);
      return { h, controller, calls, result };
    };
    const ok = start([0, 0, 200]); await flush();
    assert.match(ok.h.api.status.textContent, /example\.invalid\. If your browser asks for permission/);
    await ok.h.fireNext(); await ok.h.fireNext();
    assert.equal(await ok.result, true); assert.equal(ok.calls.length, 3); assert.equal(ok.h.api.status.textContent, 'Before'); assert.equal(ok.h.timers.size, 0);
    const rejected = start([403]); assert.match((await rejected.result).message, /HTTP 403/); assert.equal(rejected.calls.length, 1);
    const blocked = start([0], 4000); await flush(); await blocked.h.fireNext(); await blocked.h.fireNext();
    assert.match((await blocked.result).message, /Could not connect/); assert.equal(blocked.calls.length, 3); assert.equal(blocked.h.timers.size, 0);
    const canceled = start([0]); await flush(); canceled.controller.abort();
    assert(signalError(await canceled.result)); assert.equal(canceled.calls.length, 1); assert.equal(canceled.h.timers.size, 0);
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
  await check('unowned items need an exact Epic ID and complete lists, and never include bundles', () => {
    const { mapped, remaining } = harness().api;
    const names = [0, 5, 6, 7, 8].map(i => ({ id: 'Cosmetic' + i, name: 'Item ' + i, type: { value: 'outfit' } }));
    const cosmetics = [...names, { id: 'cosmetic9' }, { id: 'missing', name: 'Missing' }, null, { id: 'cosmetic1', name: 'Owned', builtInEmoteIds: ['cosmetic5'] }];
    const bundles = { cosmetic6: { items: ['cosmetic0', 'cosmetic8'] } };
    const find = (...args) => [...mapped(...args).unowned.keys()];
    assert.deepEqual(find(items, catalog, cosmetics, bundles), [8, 9]);
    assert.deepEqual(find(items, { ...catalog, COSMETIC7: 19999 }, cosmetics, bundles), [9]); // Ambiguous catalog key.
    for (const args of [[items, catalog, null, bundles], [items, catalog, cosmetics, null], [items, catalog, cosmetics, {}], [[], catalog, cosmetics, bundles]])
      assert.deepEqual(find(...args), []);
    const unowned = new Map([[8, {}], [9, {}]]);
    assert.deepEqual(Array.from(remaining([9, 3, 8, 1], unowned, [8, 3])), [1, 3, 9]);
    assert.throws(() => remaining([1, 1], unowned, [8]), /Incomplete locker/);
  });
  const prepareRemoval = (h, { current = [1, 2, 3, 8, 9], latest = [1, 2, 3, 8, 9, 20], incoming = base, skipped = [], after = [1, 2, 3, 9, 20] } = {}) => {
    let reads = 0; const preview = h.api.preview;
    prepareFlow(h);
    h.replace('preview', preview);
    h.replace('collect', async () => ({ result: new Set(incoming), skipped: new Set(skipped), details: new Map(), createdDay: '2021-02-03', unowned: new Map([[8, {}], [9, {}], [30, {}]]) }));
    h.replace('fresh', async () => { reads++; return reads === 1 ? current : reads === 2 ? latest : after; });
    const last = test => h.document.nodes.filter(test).at(-1);
    return {
      show: () => last(node => node.className === 'sprite-chip' && node.textContent === 'Show').onclick(),
      pick: name => { const box = last(node => node.tag === 'input' && node['aria-label'] === name); box.checked = !box.checked; box.onchange(); }
    };
  };
  await check('removal starts unselected, needs a trusted click, and drops only the selected unowned items', async () => {
    const h = harness(), { api } = h, ui = prepareRemoval(h);
    const run = api.launcher.onclick({ isTrusted: true }); await flush();
    assert.match(api.status.textContent, /No new items found/); assert.equal(api.ok.hidden, true); assert.equal(api.close.textContent, 'Close');
    ui.show(); await flush();
    assert.equal(api.title.textContent, 'Not owned on Epic: 2'); assert.match(api.status.textContent, /Example player.*locker #424242/);
    assert.equal(api.ok.textContent, 'Remove (0)'); assert.equal(api.ok.disabled, true); assert.equal(api.close.textContent, 'Back');
    ui.pick('8'); assert.equal(api.ok.textContent, 'Remove (1)');
    api.ok.onclick({ isTrusted: false }); await flush(); assert.equal(h.document.frames.length, 0);
    api.ok.onclick({ isTrusted: true }); await run;
    assert.equal(h.document.frames.length, 1); assert.deepEqual(decode(h.document.frames[0].src).ids, [1, 2, 3, 9, 20]);
    assert.equal(api.status.textContent, 'Items removed: 1. Total: 5.'); assert.equal(api.close.textContent, 'Reload');
  });
  await check('switching views keeps both selections and never mixes imports with removals', async () => {
    const h = harness(), { api } = h, ui = prepareRemoval(h, { incoming: [...base, 10, 11], after: [1, 2, 3, 8, 9, 10, 20] });
    const run = api.launcher.onclick({ isTrusted: true }); await flush();
    assert.equal(api.ok.textContent, 'Import (2)'); ui.pick('11'); ui.show(); await flush();
    ui.pick('9'); api.close.onclick(); await flush();
    assert.equal(api.dialog.open, true); assert.equal(api.ok.textContent, 'Import (1)'); assert.equal(api.close.textContent, 'Cancel');
    ui.show(); await flush(); assert.equal(api.ok.textContent, 'Remove (1)'); api.close.onclick(); await flush();
    api.ok.onclick({ isTrusted: true }); await run;
    assert.deepEqual(decode(h.document.frames[0].src).ids, [1, 2, 3, 8, 9, 10, 20]);
    assert.equal(api.status.textContent, 'Items added: 1. Total: 7.');
  });
  await check('removal is locked by unrecognized items and reports stale or unconfirmed results', async () => {
    const locked = harness(), lockedUi = prepareRemoval(locked, { skipped: ['unknown'] });
    const run = locked.api.launcher.onclick({ isTrusted: true }); await flush(); lockedUi.show(); await flush(); lockedUi.pick('8');
    assert.match(locked.api.status.textContent, /Removal is off/); assert.equal(locked.api.ok.disabled, true);
    locked.api.ok.onclick({ isTrusted: true }); await flush(); assert.equal(locked.api.title.textContent, 'Not owned on Epic: 2');
    locked.api.dialog.oncancel({ preventDefault() {} }); await run; assert.equal(locked.document.frames.length, 0); assert.equal(locked.api.dialog.open, false);
    for (const [options, frames, message] of [
      [{ latest: base }, 0, /no longer in your locker/],
      // A site that merged the list instead of replacing it must not look like a success.
      [{ after: [1, 2, 3, 8, 9, 20] }, 1, /Removal not confirmed/]
    ]) {
      const h = harness(), ui = prepareRemoval(h, options);
      const pending = h.api.launcher.onclick({ isTrusted: true }); await flush(); ui.show(); await flush(); ui.pick('8');
      h.api.ok.onclick({ isTrusted: true }); await pending;
      assert.equal(h.document.frames.length, frames); assert.match(h.api.status.textContent, message);
    }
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
  const spriteHarness = options => harness({ url: 'https://fortnite.gg/sprites?id=424242', ...options });
  const fakeSnapshot = (rows = [{ id: 1, key: 'example:base', level: 1, stamps: 2 }]) => {
    const items = new Map(rows.map(row => [row.id, { name: 'Example Sprite', unreleased: false, ...row }]));
    return { id: '424242', items, keys: new Map([...items.values()].map(row => [row.key, row])) };
  };
  const fakeCatalog = () => ({ status: 200, count: 1, data: [{ variants: [{ mappingId: 'ExampleSprite_Variant_A', variant: 'A' }] }] });
  const account = '0123456789abcdef0123456789abcdef';
  const fakeInventory = (api, counts, metadata) => ({
    accountId: account, deploymentId: api.spriteDeployment, domain: 'FN1', workspace: 'default', linkMode: 'live',
    inventory: [{ moduleId: api.spriteModules.C8S1, counts, entitlementMetadata: metadata }]
  });

  const statsHarness = ({ stats, past, direct, usage, ranked, tracks, team, extras, items, failure, now, wins = [2, 5, 4], created = '1960-01-01T00:00:00.000Z' }) => {
    const h = harness({ now }), calls = [];
    const profile = (profileId, items, attributes) => ({ profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId, accountId: 'test', created, items, stats: { attributes } } }] });
    h.replace('login', async () => ({ account_id: 'test', access_token: 'eg1~test', displayName: 'Example player' }));
    h.replace('fetchData', async url => { assert.equal(url, '/api/items.json'); return { ...catalog, cid_1: 501, cid_2: 502, bid_1: 601 }; });
    h.replace('request', async (url, auth, body, signal, method) => {
      calls.push({ url, auth, body, method });
      if (method === 'DELETE') return;
      if (url.startsWith('https://api.epicgames.dev/')) { assert.equal(new URLSearchParams(body).get('external_auth_token'), 'eg1~test'); return { access_token: 'synthetic-eos', deployment_id: h.api.spriteDeployment }; }
      if (url.startsWith('https://fngw-svc-gc-livefn.ol.epicgames.com/')) {
        assert.equal(auth, 'Bearer synthetic-eos');
        if (!usage) throw Object.assign(Error('locker refused'), { status: 403 });
        return url.endsWith('/items') ? equipped('test') : { cosmeticUsage: usage };
      }
      if (url.includes('v2/cosmetics/br')) { assert.equal(auth, undefined); return { data: [{ id: 'CID_1', name: 'Example Outfit' }] }; }
      if (url.endsWith('/tracks/query')) { if (!tracks) throw Error('unavailable'); return tracks; }
      if (url.startsWith('https://interactions-service-prod.ol.epicgames.com/')) {
        assert.equal(url, 'https://interactions-service-prod.ol.epicgames.com/api/v2/interactions/aggregated/Fortnite/test?limit=200'); assert.equal(auth, 'Bearer eg1~test');
        if (!team) throw Object.assign(Error('refused'), { status: 403 });
        return { aggregatedInteractions: team };
      }
      if (url.includes('/account/api/public/account?')) { assert.equal(auth, 'Bearer eg1~test'); return new URL(url).searchParams.getAll('accountId').filter(id => id !== 'nameless').map(id => ({ id, displayName: 'Mate ' + id })); }
      if (/profileId=(campaign|collections)&/.test(url)) {
        if (!extras) throw Object.assign(Error('refused'), { status: 403 });
        return url.includes('=campaign&') ? profile('campaign', {}, { level: 38, matches_played: 210 }) : profile('collections', { a: { templateId: 'CollectableCharacter:x', attributes: { collected: [{ count: 1 }] } }, b: { templateId: 'CollectableCharacter:y', attributes: { collected: [] } } }, { current_season: extras });
      }
      if (url.includes('QueryProfile')) return profile('athena', { a: { templateId: 'AthenaCharacter:cid_1', quantity: 1 }, b: { templateId: 'AthenaCharacter:CID_1', quantity: 1 }, c: { templateId: 'AthenaDance:eid_1' }, d: { templateId: 'AthenaDance:emoji_1' }, e: { templateId: 'VictoryCrown:default', attributes: { victory_crown_account_data: { total_royal_royales_achieved_count: 77, total_victory_crowns_bestowed_count: 88 } } }, ...items }, { accountLevel: 321, level: 45, season_num: 5, lifetime_wins: 11, book_purchased: true, past_season_passes: [{ seasonTemplateId: 'AthenaSeason:athenaseason31', level: 100, purchased: true }, { seasonTemplateId: 'Sparks:MusicPass12', level: 88, purchased: true }, null], season: { numWins: wins[0] }, past_seasons: [{ seasonNumber: 3, seasonLevel: 70, numWins: wins[2], purchasedVIP: true }, { seasonNumber: 4, seasonLevel: 80, numWins: wins[1] }] });
      if (url.startsWith('https://fortnite-api.com/')) return { data: [{ id: 'Playlist_DefaultSolo', name: 'Solo' }, { id: 'Playlist_Other_Solo', name: 'Solo', subName: 'Solo' }] };
      if (url === 'https://fn-service-habanero-live-public.ogs.live.on.epicgames.com/api/v1/games/fortnite/trackprogress/test') {
        if (!ranked) throw Object.assign(Error('refused'), { status: 403 });
        return ranked;
      }
      assert.equal(new URL(url).hostname, 'statsproxy-public-service-live.ol.epicgames.com');
      if (failure) throw Object.assign(Error('failed'), failure);
      const query = new URL(url).searchParams, end = Number(query.get('endTime'));
      const start = Number(query.get('startTime')), whole = start === 1508889600;
      assert(whole || (end > 1e11 ? start === 0 : start === day('2018-02-22') || start === day('2018-05-01')));
      const found = end > 1e11 ? stats : whole ? past?.(end) : direct?.(start);
      if (!found) throw Error('unavailable');
      return { accountId: 'test', stats: found };
    });
    return { h, calls };
  };
  // Seasons start at 08:00 UTC unless Epic's ranked list says otherwise.
  const day = date => Date.parse(date + 'T08:00:00Z') / 1000;
  const played = (matches, wins, kills) => ({ br_matchesplayed_keyboardmouse_m0_playlist_defaultsolo: matches, br_placetop1_keyboardmouse_m0_playlist_defaultsolo: wins, br_kills_keyboardmouse_m0_playlist_defaultsolo: kills });
  const openStats = async (options) => {
    const { h, calls } = statsHarness(options), { api } = h;
    const run = api.statsLauncher.onclick({ isTrusted: true }); for (let i = 0; i < 25; i++) await flush();
    const [hero, , strip, body] = api.grid.children, [skin, sum] = hero.children, [title, when, tiles, warning, facts] = sum.children, [always, bars] = strip.children;
    return { h, api, calls, hero, skin, title, when, tiles, warning, facts, strip, always, bars: bars.children, body, values: () => tiles.children.map(node => node.children[0].textContent), finish: async () => { api.close.onclick(); await run; assert.equal(h.timers.size, 0); } };
  };
  const equipped = accountId => ({ activeLoadoutGroup: { accountId, loadouts: { 'CosmeticLoadout:LoadoutSchema_Character': { loadoutSlots: [{ slotTemplate: 'CosmeticLoadoutSlotTemplate:LoadoutSlot_Backpack', equippedItemId: 'AthenaBackpack:bid_1' }, { slotTemplate: 'CosmeticLoadoutSlotTemplate:LoadoutSlot_Character', equippedItemId: 'AthenaCharacter:CID_2' }] } } } });
  const exampleStats = {
    br_kills_keyboardmouse_m0_playlist_defaultsolo: 30, br_matchesplayed_keyboardmouse_m0_playlist_defaultsolo: 20, br_placetop1_keyboardmouse_m0_playlist_defaultsolo: 5,
    br_placetop10_keyboardmouse_m0_playlist_defaultsolo: 9, br_minutesplayed_keyboardmouse_m0_playlist_defaultsolo: 240,
    br_kills_gamepad_m0_playlist_other_solo: 6, br_matchesplayed_gamepad_m0_playlist_other_solo: 4,
    br_matchesplayed_touch_m0_playlist_unknown_mode_duo: 1, br_kills_touch_m0_playlist_unknown_mode_duo: -1,
    br_arena_something: 9, s11_social_bp_level: 100, mash_bestscore: 1
  };
  await check('statistics add up counters once and ignore unrelated or invalid ones', () => {
    const { statRows, statTotal, statGroups, modeNames, deviceName } = harness().api;
    const rows = statRows(exampleStats); assert.equal(rows.length, 3);
    const total = statTotal(rows);
    assert.deepEqual([total.kills, total.matches, total.wins, total.minutes], [36, 25, 5, 240]);
    assert.equal(JSON.stringify([...total.places]), '[[10,9]]');
    const modes = statGroups(rows, modeNames([{ id: 'Playlist_DefaultSolo', name: 'Solo' }, { id: 'Playlist_Other_Solo', name: 'Solo' }, null, { id: 'x' }]));
    assert.deepEqual(Array.from(modes, x => [x.name, x.matches]), [['Solo', 24], ['unknown mode duo', 1]]);
    assert.deepEqual(Array.from(statGroups(rows, deviceName), x => x.name), ['Keyboard and mouse', 'Controller', 'Touch']);
    for (const bad of [null, [], { br_kills_gamepad_m0_playlist_x: '3' }, { br_kills_gamepad_m0_playlist_x: 1.5 }]) assert.equal(statRows(bad).length, 0);
  });
  await check('statistics open on the current season, keep each page to itself, and end the session first', async () => {
    // Season 5 begins with 15 of the 25 matches, 3 of the 5 wins and 30 of the 36 eliminations.
    const now = Date.parse('2018-08-10T12:00:00Z'), use = (usageCounter, lastUsedTimestamp) => ({ usageCounter, lastUsedTimestamp });
    const usage = { 'AthenaCharacter:cid_1': use(20, '2018-08-09T12:00:00Z'), 'AthenaCharacter:CID_2': use(1032, '2018-07-01T12:00:00Z'), 'AthenaCharacter:unlisted': use(50, '2018-08-09T12:00:00Z'), 'AthenaDance:emoji_1': use(9), 'AthenaBackpack:bid_1': use(7), 'AthenaPickaxe:cosmetic1': use(0) };
    const stats = { ...exampleStats, br_lastmodified_keyboardmouse_m0_playlist_defaultsolo: now / 1000 - 3600, br_lastmodified_gamepad_m0_playlist_other_solo: day('2018-07-01') };
    const mate = (toAccountId, interactionCount, happenedAt, interactionType = 'GamePlayed') => ({ toAccountId, interactionCount, latestInteraction: { interactionType, happenedAt } });
    const team = [mate('a', 5, Date.parse('2018-08-10T10:00:00Z')), mate('b', 90, Date.parse('2018-06-01T10:00:00Z')), mate('nameless', 50, now)];
    const items = { n1: { templateId: 'AthenaCharacter:CID_2', attributes: { creation_time: '2018-07-20T10:00:00Z' } }, n2: { templateId: 'AthenaBackpack:bid_1', attributes: { creation_time: '2018-05-20T10:00:00Z' } }, q: { templateId: 'Quest:x', attributes: { quest_state: 'Claimed', challenge_bundle_id: 'y', last_state_change_time: '2018-08-01T10:00:00Z' } } };
    const page = await openStats({ stats, usage, team, items, now, extras: 'Season5', past: end => (end === day('2018-07-12') ? played(15, 3, 30) : {}) });
    const { api, calls, skin, title, when, tiles, warning, facts, always, bars, body, values } = page;
    assert.equal(api.title.textContent, 'Statistics'); assert.equal(api.close.textContent, 'Close');
    assert.equal(api.launcher.disabled, true); assert.equal(api.ok.hidden, true); assert.equal(api.status.hidden, true);
    assert.equal(skin.children[0].src, '/img/items/502/icon.jpg'); assert.match(skin.textContent, /Example player.*Account level: 321Playing since: 1960/);
    assert.equal(title.textContent, 'Season 5Current'); assert.equal(when.textContent, 'July 12, 2018 – today');
    assert.deepEqual(values(), ['2', '0.75', '6', '4h']); assert.match(tiles.textContent, /20% · Matches: 10.*Your average: 1\.80.*Per match: 0\.6/); assert.equal(warning.hidden, true);
    assert.equal(facts.textContent, 'Level 45Battle Pass ✓Quests completed 1Items obtained 1Characters met 1');
    const links = () => body.children[0].children.at(-1).children.map(link => [link.href, link.target, link.rel, link.textContent]);
    assert.deepEqual(links(), [['/cosmetics?id=501', '_blank', 'noopener', 'Example Outfityesterday']]);
    for (const part of [/Used this season/, /ModesSolo/, /New in your lockercid_2/, /Recent activitySolotoday/, /Recent teammatesMMate atoday/]) assert.match(body.textContent, part);
    for (const total of [/Crown/, /Save the World/, /×/, /Mate b/, /best seasons/]) assert.doesNotMatch(api.grid.textContent, total);
    // Choosing a bar replaces the whole page.
    assert.deepEqual(bars.map(bar => bar.title), ['Season 3 · Level 70', 'Season 4 · Level 80', 'Season 11 · Level 1', 'Season 31 · Level 100', 'Season 5 · Level 45']);
    assert.equal(bars[4]['aria-pressed'], 'true'); bars[1].onclick(); assert.equal(bars[1]['aria-pressed'], 'true'); assert.equal(bars[4]['aria-pressed'], 'false');
    assert.equal(title.textContent, 'Season 4'); assert.equal(when.textContent, 'May 1, 2018 – July 12, 2018'); assert.match(body.textContent, /New in your lockerbid_1/); assert.doesNotMatch(api.grid.textContent, /Used this season|teammates|activity|Quests|Characters/);
    always.onclick(); assert.equal(always['aria-pressed'], 'true'); assert.equal(title.textContent, 'All time');
    assert.deepEqual(values(), ['11', '1.80', '36', '4h']); assert.match(tiles.textContent, /Crowned Victories: 77/);
    assert.equal(facts.textContent, 'Seasons played 5Battle Pass 3Cosmetics owned 4Crowns received 88Save the World Level 38 · Matches: 210');
    assert.deepEqual(body.children[1].children[1].children.map(link => link.textContent), ['cid_21,032×', 'Example Outfit20×']);
    assert.match(body.textContent, /Most played withMMate b.*90×MMate atoday5×/); assert.doesNotMatch(body.textContent, /nameless|New in your locker/);
    const record = body.children[0].children[1].children.find(card => /Highest level100Season 31/.test(card.textContent)); record.onclick(); assert.equal(title.textContent, 'Season 31');
    const kill = calls.findIndex(call => call.method === 'DELETE'), names = calls.filter(call => call.url.startsWith('https://fortnite-api.com/'));
    assert(kill > 0 && names.length === 2); for (const call of names) { assert(calls.indexOf(call) > kill); assert.equal(call.auth, undefined); assert.doesNotMatch(call.url, /cid_/i); }
    await page.finish(); assert.equal(api.dialog.open, false); assert.equal(api.launcher.disabled, false); assert.equal(api.status.hidden, false); assert.equal(page.h.document.frames.length, 0);
  });
  await check('season figures are checked against the wins in the profile', async () => {
    // Totals at the start of seasons 3, 4 and 5.
    const past = end => ({ [day('2018-02-22')]: {}, [day('2018-05-01')]: played(5, 4, 9), [day('2018-07-12')]: played(15, 5, 30) })[end] || {};
    const direct = start => (start === day('2018-05-01') ? played(12, 5, 24) : undefined);
    const stats = played(40, 9, 60), unreliable = 'Epic has no reliable statistics for this season beyond level and wins.';
    const read = async (options, expected) => {
      const page = await openStats({ stats, past, ...options });
      for (const [index, first, note] of expected) { page.bars[index].onclick(); assert.deepEqual(page.values().slice(0, 3), first); assert.equal(page.warning.textContent, note); assert.equal(page.warning.hidden, !note); }
      const asked = page.calls.map(call => new URL(call.url)).filter(url => url.hostname.startsWith('statsproxy') && !['0', '1508889600'].includes(url.searchParams.get('startTime')));
      await page.finish(); return asked.length;
    };
    // Season 3 adds up. Season 4 is off by four wins, and asking for it directly is right.
    assert.equal(await read({ wins: [4, 5, 4], direct }, [[0, ['4', '9.00', '9'], ''], [1, ['5', '3.43', '24'], ''], [3, ['4', '1.43', '30'], '']]), 1);
    // Nothing matches: only what the profile knows is shown. One win of difference is approximate.
    await read({ wins: [4, 9, 5], direct }, [[1, ['9', '—', '—'], unreliable], [0, ['5', '9.00', '9'], 'Approximate figures.']]);
    // The season in progress may lag behind by a few wins, but not by many.
    await read({ wins: [6, 5, 4] }, [[3, ['6', '1.43', '30'], '']]); await read({ wins: [20, 5, 4] }, [[3, ['20', '—', '—'], unreliable]]);
  });
  await check('season figures are left out when Epic ignores the dates or refuses them', async () => {
    for (const past of [() => exampleStats, undefined]) {
      const page = await openStats({ stats: exampleStats, past });
      assert.deepEqual(page.values(), ['2', '—', '—', '—']);
      assert.equal(page.warning.textContent, 'Epic has no reliable statistics for this season beyond level and wins.');
      assert.match(page.api.grid.textContent, /Most used items unavailable\. \(locker refused\)/); assert.doesNotMatch(page.api.grid.textContent, /teammates/);
      assert(page.calls.filter(call => call.url.includes('statsproxy')).length <= 9);
      await page.finish();
    }
  });
  await check('obtained items, quests and teammates skip bulk dates and unusable entries', () => {
    const { obtainedItems, questsDone, teammates, seasonStarts } = harness().api, starts = seasonStarts(null);
    const item = (id, creation_time) => ({ templateId: 'AthenaCharacter:' + id, attributes: { creation_time } });
    const bulk = Array.from({ length: 60 }, (_, index) => item('bulk' + index, '2025-07-01T10:00:00Z'));
    const found = obtainedItems({ ...bulk, a: item('a', '2025-08-08T10:00:00Z'), b: item('b', '2025-08-09T10:00:00Z'), again: item('B', '2025-08-09T10:00:00Z'), c: item('c', 'never'), d: { templateId: 'AthenaCharacter:d' }, e: null, f: { templateId: 'Token:x', attributes: { creation_time: '2025-08-08T10:00:00Z' } } }, starts);
    assert.deepEqual(Array.from(found, ([season, list]) => [season, Array.from(list, x => x.id)]), [[37, ['b', 'a']]]);
    const quest = (quest_state, last_state_change_time, challenge_bundle_id = 'x') => ({ templateId: 'Quest:q', attributes: { quest_state, last_state_change_time, challenge_bundle_id } });
    assert.equal(questsDone([quest('Claimed', '2025-08-08T10:00:00Z'), quest('Active', '2025-08-08T10:00:00Z'), quest('Claimed', '2025-08-08T10:00:00Z', ''), quest('Claimed', '2025-01-08T10:00:00Z'), quest('Claimed'), { templateId: 'Quest:q' }, {}], starts.get(37)), 1);
    const row = (toAccountId, interactionCount, interactionType) => ({ toAccountId, interactionCount, latestInteraction: { interactionType, happenedAt: 7 } });
    assert.equal(JSON.stringify(teammates({ aggregatedInteractions: [row('a', 1, 'PartyJoined'), row('b', 9, 'PingSent'), row('test', 9, 'GamePlayed'), row('c', 9, 'FriendshipDelete'), row('d', 0, 'GamePlayed'), row(4, 9), null] }, 'test')), JSON.stringify([{ id: 'b', count: 9, last: 0 }, { id: 'a', count: 1, last: 7 }]));
    for (const bad of [null, [], { aggregatedInteractions: {} }]) assert.equal(teammates(bad, 'test').length, 0);
  });
  await check('season dates, season differences and locker data reject unusable input', () => {
    const { seasonStarts, seasonRanks, windowRows, statRows, statTotal, lockerUse } = harness().api;
    const track = (rankingType, id, beginTime) => ({ rankingType, leaderboardTrackingEventId: id, beginTime });
    const starts = seasonStarts([track('ranked-br-combined', 'epicgames_ranked_br_season40', '2026-03-19T06:00:01Z'), track('ranked-br', 'epicgames_ranked_br_season24', '2023-04-01T00:00:00Z'), track('ranked_blastberry_build', 'x_season60', '2026-02-19T09:00:01Z'), track('ranked-zb', 'x_season43', '2026-11-12T08:00:00Z'), track('ranked-br', 'x_season43', '2026-11-20T08:00:00Z'), track('ranked-zb', 'x_season44', 'never'), null]);
    assert.equal(starts.get(40), Date.parse('2026-03-19T06:00:01Z')); assert.equal(starts.get(24), Date.parse('2023-03-10T08:00:00Z')); assert.equal(starts.get(43), Date.parse('2026-11-12T08:00:00Z'));
    assert(!starts.has(60) && !starts.has(44)); assert.equal(seasonStarts(null).size, 42);
    const order = [...seasonStarts(null).values()]; assert(order.every((start, index) => !index || start > order[index - 1]));
    const ranks = seasonRanks([['2026-04-01T00:00:00Z', 5], ['2026-01-01T00:00:00Z', 9], ['1970-01-01T00:00:00Z', 0]].map(([lastUpdated, division]) => ({ accountId: 'test', rankingType: 'ranked-br', lastUpdated, currentDivision: division, highestDivision: division })), starts, 'test');
    assert.deepEqual(Array.from(ranks, ([season, list]) => [season, list[0].division]), [[40, 5], [39, 9]]);
    const rows = windowRows(statRows({ ...exampleStats, br_lastmodified_gamepad_m0_playlist_other_solo: 9 }), statRows({ br_matchesplayed_gamepad_m0_playlist_other_solo: 9, br_kills_keyboardmouse_m0_playlist_defaultsolo: 10 })), total = statTotal(rows);
    assert.deepEqual([total.matches, total.kills, total.modified], [21, 26, 0]);
    assert.equal(lockerUse(equipped('test'), null, 'test').outfit, 'cid_2'); assert.equal(lockerUse(equipped('other'), null, 'test').outfit, null);
    for (const bad of [null, {}, { cosmeticUsage: [] }, { cosmeticUsage: { 'AthenaCharacter:x': { usageCounter: '3' }, 'AthenaCharacter:': { usageCounter: 3 }, y: null } }]) assert.equal(JSON.stringify(lockerUse(bad, bad, 'test')), '{"outfit":null,"used":[]}');
  });
  await check('ranked modes keep the latest rank and the best one, and seasons join both sources', async () => {
    const { rankedModes, rankName, seasonHistory } = harness().api;
    const track = (rankingType, lastUpdated, currentDivision, highestDivision, more) => ({ accountId: 'test', rankingType, lastUpdated, currentDivision, highestDivision, promotionProgress: 0.5, currentPlayerRanking: null, ...more });
    const tracks = [
      track('ranked-br', '2025-01-01T00:00:00Z', 12, 16), track('ranked-br', '2026-01-01T00:00:00Z', 4, 5), track('ranked-zb', '1970-01-01T00:00:00Z', 0, 0),
      track('ranked_blastberry_nobuild', '2026-02-01T00:00:00Z', 17, 17, { currentPlayerRanking: 1234 }), track('ranked-new_mode', '2024-01-01T00:00:00Z', 0, 0),
      track('ranked-br', '2026-03-01T00:00:00Z', 9, 9, { accountId: 'other' }), track('ranked-br', '2026-03-01T00:00:00Z', 18, 18), null
    ];
    const modes = rankedModes(tracks, 'test');
    assert.equal(JSON.stringify(modes.map(x => [x.name, x.division, x.best])), JSON.stringify([['Reload · Zero Build', 17, 17], ['Battle Royale', 4, 16], ['new mode', 0, 0]]));
    assert.equal(rankedModes(tracks.toReversed(), 'test')[1].best, 16);
    assert.deepEqual([0, 4, 14, 15, 16, 17].map(rankName), ['Bronze I', 'Silver II', 'Diamond III', 'Elite', 'Champion', 'Unreal']);
    const history = seasonHistory([{ seasonNumber: 20, seasonLevel: 70, seasonXp: 5, numWins: 1, purchasedVIP: true }, null], { s20_social_bp_level: 7050, s21_social_bp_level: 2274, s22_social_bp_level: 300, s23_social_other: 9 }, 22, [
      { seasonTemplateId: 'AthenaSeason:athenaseason20', level: 65, purchased: false }, { seasonTemplateId: 'AthenaSeason:athenaseason19', level: 33, purchased: false, purchasedAtLeastOnce: true },
      { seasonTemplateId: 'AthenaSeason:athenaseason22', level: 9, purchased: true }, { seasonTemplateId: 'LegoSeason:LegoPass_Season21', level: 9, purchased: true }, null
    ]);
    assert.equal(JSON.stringify(history), JSON.stringify([{ number: 21, pass: 22.74 }, { number: 20, level: 70, wins: 1, xp: 5, purchased: true, pass: 70.5 }, { number: 19, purchased: true, pass: 33 }]));
    for (const ranked of [tracks, [], undefined]) {
      const page = await openStats({ stats: { ...exampleStats, s4_social_bp_level: 8050 }, ranked }), { api, calls } = page;
      page.always.onclick();
      const text = page.body.textContent;
      if (!ranked) assert.match(text, /Ranked data unavailable\./);
      else if (ranked.length) assert.match(text, /Best ranksUUnrealReload · Zero BuildCChampionBattle RoyaleIBronze Inew mode/);
      else assert.doesNotMatch(text, /anks/);
      page.bars[3].onclick(); assert.equal(page.facts.textContent, 'Pass level 100Battle Pass ✓');
      const at = calls.findIndex(call => call.url.includes('trackprogress'));
      assert(at < calls.findIndex(call => call.method === 'DELETE')); assert.equal(calls[at].auth, 'Bearer eg1~test'); assert.equal(calls[at].body, undefined);
      await page.finish();
    }
  });
  await check('the menu entry precedes Notifications in both menus, falls back without it, and opens statistics', async () => {
    // Mirrors the live menus: matched by address, because the site translates the text.
    const menuLink = (href, textContent = 'x', raw = href) => {
      const link = { href, textContent, copies: [], getAttribute: () => raw, before(copy) { this.copies.push(copy); } };
      link.cloneNode = deep => { assert.equal(deep, false); return Object.assign(harness().document.createElement('a'), { isConnected: true, dropped: [], removeAttribute(name) { this.dropped.push(name); }, addEventListener(name, fn) { this[name] = fn; } }); };
      return link;
    };
    const site = 'https://fortnite.gg/', copies = links => links.map(link => link.copies.length);
    const wide = menuLink(site + 'notifications', 'Notifiche'), phone = menuLink(site + 'notifications', '🔔\u00a0 Notifiche'), locker = menuLink(site + 'locker?id=424242'), shop = menuLink(site + 'shop'), foreign = menuLink('https://attacker.invalid/notifications'), toggle = menuLink(site + 'notifications#', 'x', '#');
    const h = harness({ url: site + 'shop', menu: [foreign, toggle, shop, locker, wide, phone] });
    assert.deepEqual(copies([foreign, toggle, shop, locker, wide, phone]), [0, 0, 0, 0, 1, 1]);
    const [entry] = wide.copies; assert.equal(entry.textContent, 'Statistics'); assert.equal(phone.copies[0].textContent, '🎯\u00a0 Statistics'); assert.equal(entry.href, '#'); assert(entry.dropped.includes('id'));
    let prevented = 0; const event = isTrusted => ({ isTrusted, preventDefault() { prevented++; }, stopPropagation() {} });
    entry.click(event(false)); assert.equal(h.api.dialog.open, false); assert.equal(h.document.body.children.length, 0);
    h.replace('login', async signal => pendingUntilAbort(signal));
    entry.click(event(true)); await flush(); assert.equal(h.api.dialog.open, true); assert.equal(h.api.title.textContent, 'Statistics'); assert.equal(prevented, 2);
    h.api.close.onclick(); await flush(); await flush(); assert.equal(h.api.dialog.open, false);
    entry.click(event(true)); await flush(); assert.equal(h.document.body.children.length, 1); h.api.close.onclick(); await flush();
    assert.equal(harness({ menu: [menuLink(site + 'shop')] }).api.statsLauncher.removed, true); assert(!harness().api.statsLauncher.removed);
    // Signed out, the entry precedes the locker. If Notifications appears later, it moves there, once.
    const lone = menuLink(site + 'locker'), late = menuLink(site + 'notifications'), menu = [lone], later = harness({ url: site, menu });
    assert.equal(lone.copies.length, 1); menu.push(late);
    later.pageEvents.click(); await later.fireNext(); await later.fireNext(); later.pageEvents.load();
    assert.deepEqual(copies([lone, late]), [1, 1]); assert.equal(lone.copies[0].removed, true); assert(!late.copies[0].removed); assert.equal(later.timers.size, 0);
  });
  await check('unshared statistics are reported plainly, and Sprites pages have no statistics button', async () => {
    const { h, calls } = statsHarness({ failure: { status: 204 } });
    await h.api.statsLauncher.onclick({ isTrusted: true });
    assert.equal(h.api.status.textContent, 'Statistics unavailable.'); assert.equal(h.api.title.textContent, 'Statistics');
    assert.equal(calls.filter(call => call.method === 'DELETE').length, 1);
    assert(!harness({ url: 'https://fortnite.gg/sprites?id=424242' }).api.statsLauncher);
  });
  await check('Sprite scope and every Sprite message retain all 13 languages', () => {
    assert.equal(spriteHarness().api.isSprites, true);
    const single = harness({ url: 'https://fortnite.gg/sprites/1-example' }); assert.equal(single.api.isSprites, false); assert(!single.api.launcher.parent); assert.equal(single.document.body.children.length, 0);
    assert.match(source, /@connect\s+api\.epicgames\.dev/);
    assert.match(source, /@connect\s+gc\.svc\.live\.fngw\.ol\.epicgames\.com/);
    assert.deepEqual(source.match(/@match\s+\S+/g).map(line => line.split(/\s+/)[1]), ['https://fortnite.gg/*']);
    for (const language of harness().api.supportedLanguages) {
      const { api } = spriteHarness({ language });
      assert.equal(api.spriteMessages[language].length, api.spriteMessageKeys.length);
      for (const key of api.spriteMessageKeys) assert(api.st(key)?.trim(), language + ': ' + key);
    }
  });
  function spriteDocument({ owns = true, navId = '424242', cards } = {}) {
    const card = (id, parent, variant, level = 1, stamps = '2') => ({
      dataset: { sprite: String(id), parent, variant, level: String(level), stamps },
      querySelector(selector) {
        if (selector === '.sprite-owned-checkbox input') return { checked: level > 0 };
        if (selector === '.sprite-mastered-checkbox input') return { checked: level === 5 };
        if (selector === '.sprite-name') return { textContent: 'Example Sprite' };
        if (selector === '.sprite-art img') return { getAttribute: name => name === 'src' ? '/img/x/sprites/example.webp' : null };
        return null;
      }
    });
    const values = cards || [card(1, 'Example', 'base')];
    return {
      values, card,
      querySelector(selector) {
        if (selector === '#sprites-copy') return { getAttribute: () => 'https://fortnite.gg/sprites?id=424242' };
        return owns && ['#sprites-clear', '.sprites-grid'].includes(selector) ? {} : null;
      },
      querySelectorAll(selector) {
        return selector.startsWith('header') ? [{ getAttribute: () => '/sprites?id=' + navId }] : values;
      }
    };
  }
  await check('Sprite snapshots reject non-owners, comparison pages, duplicate IDs, invalid levels, and partial controls', () => {
    const { api } = spriteHarness();
    const doc = spriteDocument();
    assert.equal(api.spriteSnapshot(doc).items.get(1).stamps, 2);
    assert.equal(api.spriteSnapshot(doc).items.get(1).img, 'https://fortnite.gg/img/x/sprites/example.webp');
    assert.throws(() => api.spriteSnapshot(spriteDocument({ owns: false })), /own Sprite/);
    assert.throws(() => api.spriteSnapshot(spriteDocument({ navId: '77' })), /own Sprite/);
    assert.throws(() => spriteHarness({ url: 'https://fortnite.gg/sprites?id=424242&compare=1' }).api.spriteSnapshot(doc), /own Sprite/);
    assert.throws(() => spriteHarness({ url: 'https://fortnite.gg/sprites?id=424242&id=77' }).api.spriteSnapshot(doc), /own Sprite/);
    for (const values of [[], [doc.values[0], doc.values[0]], [doc.card(1, 'Example', 'base', 0)], [doc.card(1, 'Example', 'base', 1, '9')]]) {
      assert.throws(() => api.spriteSnapshot(spriteDocument({ cards: values })), /Incomplete or ambiguous/);
    }
    const broken = doc.card(1, 'Example', 'base'); broken.querySelector = () => null;
    assert.throws(() => api.spriteSnapshot(spriteDocument({ cards: [broken] })), /Incomplete or ambiguous/);
  });
  await check('Sprite catalog maps backend variations uniquely and keeps Gold separate from Fortune', () => {
    const { api } = spriteHarness();
    const snap = fakeSnapshot([
      { id: 1, key: 'example:gold', level: 1, stamps: 0 },
      { id: 2, key: 'example:jeweled', level: 1, stamps: 0 },
      { id: 3, key: 'second:holofoil', level: 1, stamps: 0 }
    ]);
    const data = { status: 200, count: 2, data: [
      { variants: [{ mappingId: 'Example_Variant_LiquidGold', variant: 'LiquidGold' }, { mappingId: 'Example_Variant_Jeweled', variant: 'Jeweled' }] },
      { variants: [{ mappingId: 'Second_Variation_Holofoil', variant: 'Holofoil' }] }
    ] };
    const map = api.spriteCatalog(data, snap);
    assert.equal(map.get('example_variant_liquidgold'), 1);
    assert.equal(map.get('example_variant_jeweled'), 2);
    assert.equal(map.get('second_variation_holofoil'), 3);
    const swapped = structuredClone(data); swapped.data[0].variants[0].variant = 'Jeweled';
    assert.throws(() => api.spriteCatalog(swapped, snap), /Incomplete or ambiguous/);
    const bad = structuredClone(data); bad.data[0].variants.push(bad.data[0].variants[0]);
    assert.throws(() => api.spriteCatalog(bad, snap), /Incomplete or ambiguous/);
    assert.throws(() => api.spriteCatalog(data, fakeSnapshot()), /Incomplete or ambiguous/);
    assert.throws(() => api.spriteCatalog({ ...data, count: 9 }, snap), /Incomplete or ambiguous/);
  });
  await check('Sprite inventory validates identity, modules, quantities, and permanent mastery independently of XP', () => {
    const { api } = spriteHarness();
    const catalog = new Map([['examplesprite_variant_a', 1], ['example_variant_gold', 2]]);
    const inv = fakeInventory(api, { ExampleSprite_Variant_A: 2, Example_Variant_Gold: 1, Currency_ExtractionPoints: 123 }, {
      ExampleSprite_Variant_A: JSON.stringify({ xp: 0, ml: true, bdg: 3 }),
      Example_Variant_Gold: JSON.stringify({ xp: 1650, ml: false })
    });
    const result = api.spriteInventory(inv, account, catalog);
    assert.equal(result.incoming.get(1).level, 5);
    assert.equal(result.incoming.get(1).currentLevel, 1);
    assert.equal(result.incoming.get(1).stamps, 3);
    assert.equal(result.incoming.get(2).level, 3);
    assert.equal(result.incoming.get(2).stamps, undefined);
    assert.throws(() => api.spriteInventory({ ...inv, accountId: 'different' }, account, catalog), /Incomplete or ambiguous/);
    for (const patch of [{ deploymentId: 'other' }, { domain: 'other' }, { workspace: 'other' }, { linkMode: 'other' }]) {
      assert.throws(() => api.spriteInventory({ ...inv, ...patch }, account, catalog), /Incomplete or ambiguous/);
    }
    const duplicate = structuredClone(inv); duplicate.inventory.push(duplicate.inventory[0]);
    assert.throws(() => api.spriteInventory(duplicate, account, catalog), /Incomplete or ambiguous/);
    const invalid = structuredClone(inv); invalid.inventory[0].counts.ExampleSprite_Variant_A = -1;
    assert.throws(() => api.spriteInventory(invalid, account, catalog), /Incomplete or ambiguous/);
    const partial = structuredClone(inv); partial.inventory[0].entitlementMetadata.Example_Variant_Gold = '{}';
    assert.deepEqual([...api.spriteInventory(partial, account, catalog).incomplete], ['Example_Variant_Gold']);
    assert.equal(api.spriteInventory(partial, account, catalog).skipped.size, 0);
    const missing = structuredClone(inv); missing.inventory[0].entitlementMetadata = {};
    assert.throws(() => api.spriteInventory(missing, account, catalog), /Incomplete or ambiguous/);
    const unknownBadge = structuredClone(inv); unknownBadge.inventory[0].entitlementMetadata.ExampleSprite_Variant_A = { xp: 0, ml: true, bdg: 8 };
    assert.equal(api.spriteInventory(unknownBadge, account, catalog).incoming.get(1).stamps, undefined);
  });
  await check('Sprite level boundaries never infer permanent mastery; preview omits unknown stamp writes and all removals', () => {
    const { api } = spriteHarness();
    for (const [xp, level] of [[0, 1], [399, 1], [400, 2], [999, 2], [1000, 3], [2199, 3], [2200, 4], [3999, 4], [4000, 5], [5000, 5]]) assert.equal(api.spriteLevel(xp), level);
    for (const xp of [-1, NaN, 1.5, '4000']) assert.throws(() => api.spriteLevel(xp));
    const source = api.spriteInventory(fakeInventory(api, { ExampleSprite_Variant_A: 2 }, { ExampleSprite_Variant_A: { xp: 4000, ml: false } }), account, new Map([['examplesprite_variant_a', 1]])).incoming;
    assert.equal(source.get(1).level, 4);
    const snap = fakeSnapshot(); const rows = api.spritePlan(snap, source);
    assert.equal(rows.length, 1); assert.equal(rows[0].patch.level, 4);
    assert.equal(Object.hasOwn(rows[0].patch, 'stamps'), false);
    assert.match(rows[0].type, /Unknown: preserved/); assert.match(rows[0].type, /without mastery/);
    assert.equal(api.spritePlan(snap, new Map()).length, 0);
    source.set(1, { ...source.get(1), stamps: 0 });
    assert.equal(api.spritePlan(snap, source)[0].patch.stamps, 0);
  });
  await check('Sprite collection uses EG1 and EOS; public metadata receives no credentials and all four modules are requested', async () => {
    const h = spriteHarness(), controller = h.start(), calls = [];
    const session = { account_id: account, access_token: 'eg1~synthetic', expires_in: 3600 };
    let lifetime = 60;
    h.replace('request', async (url, auth, body) => {
      calls.push({ url, auth, body });
      if (calls.length === 1) { assert.equal(auth, undefined); assert.equal(body, undefined); return fakeCatalog(); }
      if (calls.length === 2) {
        assert.equal(new URL(url).hostname, 'api.epicgames.dev');
        assert.equal(new URLSearchParams(body).get('external_auth_token'), session.access_token);
        return { access_token: 'synthetic-eos', features: ['MagpieService'], deployment_id: h.api.spriteDeployment, expires_in: lifetime };
      }
      assert.equal(auth, 'Bearer synthetic-eos'); assert.equal(body, undefined);
      assert.equal(new URL(url).searchParams.get('includeMetadata'), 'true');
      for (const module of Object.values(h.api.spriteModules)) assert(new URL(url).searchParams.get('moduleFilters').includes(module + ':*'));
      return fakeInventory(h.api, { ExampleSprite_Variant_A: 2 }, { ExampleSprite_Variant_A: { xp: 0, ml: true } });
    });
    const data = await h.api.collectSprites(session, fakeSnapshot(), controller.signal);
    assert.equal(calls.length, 3); assert.equal(data.expires, 30000); assert.equal(data.incoming.get(1).level, 5);
    lifetime = '60'; calls.length = 0;
    assert.equal((await h.api.collectSprites(session, fakeSnapshot(), controller.signal)).expires, 30000);
    lifetime = 'invalid'; calls.length = 0;
    await assert.rejects(h.api.collectSprites(session, fakeSnapshot(), controller.signal), /Incomplete or ambiguous/);
    assert.equal(calls.length, 2); calls.push({});
    await assert.rejects(h.api.collectSprites({ ...session, access_token: 'opaque' }, fakeSnapshot(), controller.signal), /Incomplete or ambiguous/);
    assert.equal(calls.length, 3);
  });
  await check('Sprite optimistic checks preserve unrelated stamp edits, reject changed keys, and require a new preview for conflicting fields', () => {
    const { api } = spriteHarness();
    const row = { id: 1, key: 'example:base', before: { level: 1, stamps: 2 }, patch: { level: 3 } };
    assert.equal(api.spriteWritePending(row, fakeSnapshot()), true);
    assert.equal(api.spriteWritePending(row, fakeSnapshot([{ id: 1, key: row.key, level: 1, stamps: 3 }])), true);
    assert.equal(api.spriteWritePending(row, fakeSnapshot([{ id: 1, key: row.key, level: 3, stamps: 0 }])), false);
    assert.throws(() => api.spriteWritePending(row, fakeSnapshot([{ id: 1, key: row.key, level: 2, stamps: 2 }])), /Collection changed/);
    assert.throws(() => api.spriteWritePending(row, fakeSnapshot([{ id: 1, key: 'other:base', level: 1, stamps: 2 }])), /Incomplete or ambiguous/);
  });
  function prepareSpriteFlow(h, { selected = [1], expires = 3600000, conflict = false, failWrite = false, failAt = 0, target = 3, stamps } = {}) {
    const before = fakeSnapshot(), saved = { id: 1, key: 'example:base', level: 1, stamps: 2 };
    let reads = 0, previewed = false, posts = 0;
    h.replace('readSpriteId', () => '424242'); // The open page may lack filtered cards (list view); the flow must not read it.
    h.replace('spriteSnapshot', () => { throw Error('open page read'); });
    h.replace('login', async (signal, sprites) => { assert.equal(sprites, true); return { account_id: account, access_token: 'eg1~synthetic', displayName: 'Synthetic account' }; });
    h.replace('collectSprites', async (session, snapshot) => (assert.equal(snapshot, before), { incoming: new Map([[1, { level: target, currentLevel: target, xp: 1000, mastered: target === 5, stamps }]]), skipped: new Set(), incomplete: new Set(), expires }));
    h.replace('preview', async rows => {
      assert.equal(posts, 0); assert.equal(rows.length, 1); assert.equal(Object.hasOwn(rows[0].patch, 'stamps'), stamps !== undefined);
      previewed = true; return selected;
    });
    h.replace('freshSprites', async id => {
      assert.equal(id, '424242'); reads++;
      if (conflict && previewed) return fakeSnapshot([{ id: 1, key: 'example:base', level: 2, stamps: 2 }]);
      return posts ? fakeSnapshot([{ ...saved }]) : before;
    });
    h.replace('pause', async () => {});
    h.replace('fetchData', async (url, options) => {
      assert.equal(url, '/sprites'); assert.equal(previewed, true); assert.equal(h.api.state().committed, true);
      assert.equal(options.method, 'POST'); assert.equal(options.credentials, 'same-origin'); assert.equal(options.redirect, 'error');
      const fields = new URLSearchParams(options.body);
      const field = fields.has('level') ? 'level' : 'stamps';
      assert.deepEqual([...fields.keys()].sort(), [field, 'sprite'].sort());
      assert.equal(fields.get(field), String(field === 'level' ? target : stamps));
      saved[field] = Number(fields.get(field));
      posts++; if (failWrite || posts === failAt) throw Error('HTTP 503'); return '';
    });
    return { get posts() { return posts; }, get reads() { return reads; } };
  }
  await check('Sprite import previews first, rereads, posts selected fields once, and confirms with read-only requests', async () => {
    const h = spriteHarness(), flow = prepareSpriteFlow(h);
    await h.api.launcher.onclick({ isTrusted: true });
    assert.equal(flow.posts, 1); assert.equal(flow.reads, 5);
    assert.equal(h.api.status.textContent, 'Sprites updated: 1.'); assert.equal(h.api.close.textContent, 'Reload');
    assert.equal(h.document.frames.length, 0); assert.equal(h.api.state().active, false);
  });
  await check('the Epic session is ended once after reading, including on failure and cancellation', async () => {
    const kill = token => 'https://account-public-service-prod.ol.epicgames.com/account/api/oauth/sessions/kill/' + token;
    const track = (h, reply = details => details.onload({ status: 204, responseText: '' })) => {
      const calls = [];
      h.context.GM_xmlhttpRequest = details => { calls.push(details); queueMicrotask(() => reply(details)); return { abort() {} }; };
      return calls;
    };
    const verify = (calls, token = 'test') => {
      assert.equal(calls.length, 1); assert.equal(calls[0].url, kill(token)); assert.equal(calls[0].method, 'DELETE');
      assert.equal(calls[0].headers.Authorization, 'Bearer ' + token); assert.equal(calls[0].data, undefined); assert.equal(calls[0].anonymous, true);
    };
    // Ended before the preview, and a failed sign-out neither retries nor blocks the import.
    for (const reply of [undefined, details => details.onload({ status: 500, responseText: '' }), details => details.onerror()]) {
      const h = harness(); prepareFlow(h); const calls = track(h, reply); let before;
      h.replace('preview', async () => { before = calls.length; return [10]; });
      await h.api.launcher.onclick({ isTrusted: true }); await flush();
      assert.equal(before, 1); verify(calls); assert.equal(h.document.frames.length, 1); assert.equal(h.timers.size, 0);
      assert.equal(h.api.status.textContent, 'Items added: 1. Total: 5.');
    }
    const failed = harness(); prepareFlow(failed); const failedCalls = track(failed);
    failed.replace('collect', async () => { throw Error('Incomplete profile.'); });
    await failed.api.launcher.onclick({ isTrusted: true }); verify(failedCalls);
    assert.equal(failed.api.status.textContent, 'Incomplete profile.');
    const canceled = harness(); prepareFlow(canceled); const canceledCalls = track(canceled);
    canceled.replace('collect', async () => { canceled.api.close.onclick(); throw Object.assign(Error('aborted'), { name: 'AbortError' }); });
    await canceled.api.launcher.onclick({ isTrusted: true }); verify(canceledCalls);
    const sprites = spriteHarness(); prepareSpriteFlow(sprites); const spriteCalls = track(sprites);
    await sprites.api.launcher.onclick({ isTrusted: true }); verify(spriteCalls, 'eg1~synthetic');
    // Canceled while Epic was returning the token: login must end it itself.
    const h = harness(), controller = h.start(); const requests = []; let count = 0;
    h.replace('request', async (url, auth, body, signal, method) => {
      requests.push([url, method, signal.aborted]);
      if (++count === 1) return { access_token: 'client' };
      if (count === 2) return { verification_uri_complete: 'https://www.epicgames.com/activate', device_code: 'test', expires_in: 600, interval: 5 };
      if (count === 3) controller.abort();
      return { access_token: 'late', account_id: 'test' };
    });
    const late = assert.rejects(h.api.login(controller.signal), signalError); await flush(); await h.fireNext(); await late;
    assert.deepEqual(requests.slice(3), [[kill('late'), 'DELETE', false]]);
  });
  await check('Sprite deselection, expiry, untrusted launch, and concurrent edits prevent all writes', async () => {
    for (const options of [{ selected: [] }, { expires: -1 }, { conflict: true }]) {
      const h = spriteHarness(), flow = prepareSpriteFlow(h, options);
      await h.api.launcher.onclick({ isTrusted: true }); assert.equal(flow.posts, 0);
    }
    const h = spriteHarness(), flow = prepareSpriteFlow(h);
    await h.api.launcher.onclick({ isTrusted: false }); assert.equal(flow.posts, 0);
  });
  await check('ambiguous Sprite write failures are never retried and require reload before another import', async () => {
    const h = spriteHarness(), flow = prepareSpriteFlow(h, { failWrite: true });
    await h.api.launcher.onclick({ isTrusted: true }); assert.equal(flow.posts, 1);
    assert.match(h.api.status.textContent, /Import not confirmed/); assert.equal(h.api.close.textContent, 'Reload');
  });
  await check('known stamps use a separate native POST; partial two-field failures stop without replaying either write', async () => {
    const h = spriteHarness(), flow = prepareSpriteFlow(h, { stamps: 3 });
    await h.api.launcher.onclick({ isTrusted: true }); assert.equal(flow.posts, 2);
    assert.equal(h.api.status.textContent, 'Sprites updated: 1.');
    const failed = spriteHarness(), partial = prepareSpriteFlow(failed, { stamps: 3, failAt: 2 });
    await failed.api.launcher.onclick({ isTrusted: true }); assert.equal(partial.posts, 2);
    assert.match(failed.api.status.textContent, /Import not confirmed.*Sprites updated: 1\./);
  });
  await check('Sprite confirmation retries only reads and keeps the separate cross-tab lock', async () => {
    const h = spriteHarness(), c = h.start(); let reads = 0;
    h.replace('pause', async () => {});
    h.replace('freshSprites', async () => { reads++; if (reads === 1) throw Error('temporary'); return fakeSnapshot(); });
    const row = { id: 1, key: 'example:base', patch: { level: 1 } };
    await h.api.confirmSprites([row], '424242', c.signal); assert.equal(reads, 2);
    const locked = spriteHarness(); locked.replace('readSpriteId', () => '424242');
    locked.context.navigator.locks = { request: async (name, options, callback) => {
      assert.equal(name, 'sprites-sync-424242'); return callback(null);
    } };
    await locked.api.launcher.onclick({ isTrusted: true }); assert.match(locked.api.status.textContent, /Another tab/);
  });
  await check('Sprite preview excludes identical entries and explains only actual differences', () => {
    const { api } = spriteHarness();
    const snapshot = fakeSnapshot([{ id: 1, key: 'example:base', level: 5, stamps: 3 }]);
    const source = { level: 5, currentLevel: 1, xp: 0, mastered: true, stamps: 3 };
    assert.equal(api.spritePlan(snapshot, new Map([[1, source]])).length, 0);
    const stamps = api.spritePlan(snapshot, new Map([[1, { ...source, stamps: 1 }]]));
    assert.equal(stamps.length, 1); assert.match(stamps[0].type, /Stamps:/);
    assert.doesNotMatch(stamps[0].type, /Fortnite.GG:|Epic level/);
    const mastery = api.spritePlan(snapshot, new Map([[1, { ...source, level: 3, currentLevel: 3, xp: 1650, mastered: false }]]));
    assert.equal(mastery.length, 1); assert.match(mastery[0].type, /5 → 3/);
    assert.match(mastery[0].type, /Permanent mastery: ✓ → —/);
    assert.doesNotMatch(mastery[0].type, /Stamps:/);
    assert.equal(api.spritePlan(fakeSnapshot([{ id: 1, key: 'example:base', level: -1, stamps: 0 }]), new Map([[1, source]])).length, 1);
  });
  await check('Sprite preview groups changes, leaves decreases unselected, and keeps the site class names', async () => {
    const h = spriteHarness(), controller = h.start(), { api } = h;
    const theme = spriteDocument(), plain = theme.values[0].querySelector;
    theme.values[0].querySelector = selector => selector === '.sprite-art' ? { className: 'sprite-art sprite-theme-gold sprite-mastered' } : plain(selector);
    assert.equal(api.spriteSnapshot(theme).items.get(1).theme, 'sprite-theme-gold');
    const snapshot = fakeSnapshot([
      { id: 1, key: 'a:base', level: 5, stamps: 0 }, { id: 2, key: 'b:base', level: -1, stamps: 0 },
      { id: 3, key: 'c:base', level: 2, stamps: 0 }, { id: 4, key: 'd:base', level: 3, stamps: 3 },
      { id: 5, key: 'e:base', level: 3, stamps: 1 }
    ]);
    const entry = (level, stamps, mastered = false) => ({ level, currentLevel: level, xp: 0, mastered, stamps });
    const rows = api.spritePlan(snapshot, new Map([[1, entry(3)], [2, entry(1, 1)], [3, entry(5, 0, true)], [4, entry(4, 1)], [5, entry(3, 3)]]));
    assert.deepEqual(Array.from(rows, r => [r.id, r.group, r.known, r.gained, r.lost]),
      [[2, 0, true, 1, 0], [3, 1, true, 0, 0], [5, 1, true, 2, 0], [1, 2, false, 0, 0], [4, 2, false, 0, 2]]);
    const pending = api.preview(rows, 10000, controller.signal);
    const picks = h.document.nodes.filter(node => node.className === 'checkbox-v2 pick');
    assert.deepEqual(picks.map(node => node.checked), [true, true, true, false, false]);
    assert.equal(api.ok.textContent, 'Import (3)');
    const buttons = h.document.nodes.filter(node => node.className === 'sprite-chip' && node !== api.toggle);
    assert.equal(api.toggle.hidden, true); assert.equal(buttons.length, 3); buttons[2].onclick();
    assert.equal(api.ok.textContent, 'Import (5)'); buttons[2].onclick(); buttons[0].onclick();
    assert.equal(api.ok.textContent, 'Import (2)');
    api.ok.onclick({ isTrusted: true });
    assert.deepEqual(Array.from(await pending).sort(), [3, 5]);
    for (const language of api.supportedLanguages) {
      assert.equal(spriteHarness({ language }).api.spritePreviewLabels[language].length, 15);
    }
  });
  await check('Sprite saving finishes after the Epic session expires, and pre-write conflicts are reported plainly', async () => {
    const h = spriteHarness(), flow = prepareSpriteFlow(h, { stamps: 3, expires: 1000 });
    // The clock passes the session's expiry as soon as the first field is saved.
    h.context.Date = class extends Date { static now() { return flow.posts ? 5000 : 0; } };
    await h.api.launcher.onclick({ isTrusted: true });
    assert.equal(flow.posts, 2);
    const other = spriteHarness(), conflict = prepareSpriteFlow(other, { conflict: true });
    await other.api.launcher.onclick({ isTrusted: true });
    assert.equal(conflict.posts, 0); assert.doesNotMatch(other.api.status.textContent, /not confirmed/);
  });
  console.log(`All ${groups} check groups passed. No live network, sign-in, or import was used.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
