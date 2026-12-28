const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const source = read('fortnite-stats.user.js');
new vm.Script(source);
assert(source.includes(read('LICENSE').trim()), 'The userscript must retain the MIT license notice');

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
      node.parent = this; node.isConnected = true;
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
function harness({ url = 'https://fortnite.gg/locker?id=424242', framed = false, links = [], menu = [], language = 'en', browserLanguage = 'en', now = 0 } = {}) {
  let time = now, nextTimer = 0;
  const timers = new Map();
  const listeners = new Map();
  const document = {
    documentElement: { lang: language }, frames: [], nodes: [], hidden: false,
    createElement(tag) { const node = new Element(tag, this); this.nodes.push(node); return node; },
    createElementNS(ns, tag) { return this.createElement(tag); },
    querySelector(selector) {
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
    globalThis.test = {supportedLanguages, lang, translations, tr, eosDeployment, reach,
      statRows, statTotal, statGroups, modeNames, deviceName, obtainedItems, questsDone, teammates, rankedModes,
      rankName, seasonHistory, seasonStarts, seasonRanks, windowRows, lockerUse,
      launcher, close, dialog, grid, title, status,
      start(controller) { active=true; runController=controller; },
      replace(name, fn) {
        switch(name) {
          case 'request': request=fn; break;
          case 'fetchData': fetchData=fn; break;
          case 'login': login=fn; break;
          default: throw Error('Unknown test stub');
        }
      }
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
const catalog = Object.fromEntries(Array.from({ length: 20000 }, (_, i) => ['cosmetic' + i, i + 1]));
const pendingUntilAbort = signal => new Promise((resolve, reject) => {
  signal.addEventListener('abort', () => reject(Object.assign(Error('aborted'), { name: 'AbortError' })), { once: true });
});
let groups = 0;
async function check(name, run) { await run(); groups++; console.log('PASS', name); }

(async () => {
  await check('update metadata matches the userscript, and it asks for exactly the sites it contacts', () => {
    const header = source.slice(0, source.indexOf('// ==/UserScript==') + '// ==/UserScript=='.length) + '\n';
    assert.equal(read('fortnite-stats.meta.js'), header);
    assert.match(header, /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/cezzre\/fortnite-gg-locker-sync\/beta\/fortnite-stats\.meta\.js/);
    assert.match(header, /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/cezzre\/fortnite-gg-locker-sync\/beta\/fortnite-stats\.user\.js/);
    const used = new Set(Array.from(source.slice(header.length).matchAll(/'https:\/\/([a-z0-9.-]+)/g), match => match[1]));
    used.delete('fortnite.gg');
    assert.deepEqual(Array.from(header.matchAll(/@connect\s+(\S+)/g), match => match[1]).sort(), [...used].sort());
  });
  await check('code shared with the locker script stays the same in both', () => {
    // There is no build step, so a fix to sign-in or requests must be made twice.
    const other = read('fortnite-locker-sync.user.js');
    const body = (text, name) => text.match(new RegExp('\\n  (?:async )?function ' + name + '\\([^]*?\\n  }\\n'))?.[0];
    for (const name of ['normalizeLanguage', 'canceled', 'assertRunning', 'pause', 'request', 'fetchData', 'endSession', 'login', 'cosmeticsURL', 'el']) {
      assert(body(source, name), name);
      // Only this script needs to know the HTTP status of a failed request.
      assert.equal(body(source, name).replace(/ +status: r\.status,\n/, ''), body(other, name), name);
    }
    // `reach` differs only in its message: nothing is imported here.
    const plain = text => body(text, 'reach').replace(/tr\([^]*?\);\n/g, '').replace(/\s+/g, ' ');
    assert.equal(plain(source), plain(other));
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
  await check('the script stays out of frames and of the pages used for imports', () => {
    for (const options of [{ framed: true }, { url: 'https://fortnite.gg/locker?custom-sort' }, { url: 'https://fortnite.gg/locker?import=x' }]) assert.equal(harness(options).api, undefined);
    assert(harness({ url: 'https://fortnite.gg/shop' }).api);
  });
  const statsHarness = ({ stats, past, direct, usage, ranked, tracks, team, extras, items, failure, now, wins = [2, 5, 4], created = '1960-01-01T00:00:00.000Z' }) => {
    const h = harness({ now }), calls = [];
    const profile = (profileId, items, attributes) => ({ profileChanges: [{ changeType: 'fullProfileUpdate', profile: { profileId, accountId: 'test', created, items, stats: { attributes } } }] });
    h.replace('login', async () => ({ account_id: 'test', access_token: 'eg1~test', displayName: 'Example player' }));
    h.replace('fetchData', async url => { assert.equal(url, '/api/items.json'); return { ...catalog, cid_1: 501, cid_2: 502, bid_1: 601 }; });
    h.replace('request', async (url, auth, body, signal, method) => {
      calls.push({ url, auth, body, method });
      if (method === 'DELETE') return;
      if (url.startsWith('https://api.epicgames.dev/')) { assert.equal(new URLSearchParams(body).get('external_auth_token'), 'eg1~test'); return { access_token: 'synthetic-eos', deployment_id: h.api.eosDeployment }; }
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
    const run = api.launcher.onclick({ isTrusted: true }); for (let i = 0; i < 25; i++) await flush();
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
    const requests = calls.length; await api.launcher.onclick({ isTrusted: true }); assert.equal(calls.length, requests); assert.equal(api.status.hidden, true);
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
    await page.finish(); assert.equal(api.dialog.open, false); assert.equal(api.status.hidden, false); assert.equal(page.h.document.frames.length, 0);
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
    assert.equal(harness({ menu: [menuLink(site + 'shop')] }).api.launcher.removed, true); assert(!harness().api.launcher.removed);
    // Signed out, the entry precedes the locker. If Notifications appears later, it moves there, once.
    const lone = menuLink(site + 'locker'), late = menuLink(site + 'notifications'), menu = [lone], later = harness({ url: site, menu });
    assert.equal(lone.copies.length, 1); menu.push(late);
    later.pageEvents.click(); await later.fireNext(); await later.fireNext(); later.pageEvents.load();
    assert.deepEqual(copies([lone, late]), [1, 1]); assert.equal(lone.copies[0].removed, true); assert(!late.copies[0].removed); assert.equal(later.timers.size, 0);
  });
  await check('unshared statistics are reported plainly, and only the locker page has a fallback button', async () => {
    const { h, calls } = statsHarness({ failure: { status: 204 } });
    await h.api.launcher.onclick({ isTrusted: true });
    assert.equal(h.api.status.textContent, 'Statistics unavailable.'); assert.equal(h.api.title.textContent, 'Statistics');
    assert.equal(calls.filter(call => call.method === 'DELETE').length, 1);
    assert(!harness({ url: 'https://fortnite.gg/sprites?id=424242' }).api.launcher);
  });
  console.log(`All ${groups} check groups passed. No live network or sign-in was used.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
