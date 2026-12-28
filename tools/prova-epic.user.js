// ==UserScript==
// @name         Prova dati Epic (temporaneo)
// @namespace    local.fortnite.probe
// @version      3.0.0
// @description  Confronta le statistiche per stagione con il profilo Epic. Sola lettura, non mostra punteggi.
// @match        https://fortnite.gg/*
// @inject-into  content
// @noframes
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM.openInTab
// @connect      account-public-service-prod.ol.epicgames.com
// @connect      fortnite-public-service-prod11.ol.epicgames.com
// @connect      statsproxy-public-service-live.ol.epicgames.com
// @connect      fn-service-habanero-live-public.ogs.live.on.epicgames.com
// @connect      api.epicgames.dev
// @connect      fngw-svc-ds-livefn.ol.epicgames.com
// ==/UserScript==
(() => {
  'use strict';
  // Static public client ID of the console app, the same one the sync script uses.
  const client =
    'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
  const oauth = 'https://account-public-service-prod.ol.epicgames.com/account/api/oauth/';
  const game = 'https://fortnite-public-service-prod11.ol.epicgames.com/fortnite/api/game/v2/';
  const statsHost = 'https://statsproxy-public-service-live.ol.epicgames.com/statsproxy/api/statsv2/account/';
  const rankedHost =
    'https://fn-service-habanero-live-public.ogs.live.on.epicgames.com/api/v1/games/fortnite/';
  // Static public client and deployment IDs of the game, also used by the sync script.
  const eosClient =
    'ZWM2ODRiOGM2ODdmNDc5ZmFkZWEzY2IyYWQ4M2Y1YzY6ZTFmMzFjMjExZjI4NDEzMTg2MjYyZDM3YTEzZmM4NGQ=';
  const deployment = '62a9473a2dca46b29ccf17577fcf42d7';
  // First day of each season from 1 to 42, to test statistics between two dates.
  const seasonDays =
    '2017-10-25 2017-12-14 2018-02-22 2018-05-01 2018-07-12 2018-09-27 2018-12-06 2019-02-28 2019-05-09 2019-08-01 2019-10-15 2020-02-20 2020-06-17 2020-08-27 2020-12-02 2021-03-16 2021-06-08 2021-09-13 2021-12-05 2022-03-20 2022-06-05 2022-09-18 2022-12-04 2023-03-10 2023-06-09 2023-08-25 2023-11-03 2023-12-03 2024-03-09 2024-05-24 2024-08-16 2024-11-02 2024-12-01 2025-02-21 2025-05-02 2025-06-07 2025-08-07 2025-11-01 2025-11-30 2026-03-19 2026-06-06 2026-08-20'.split(
      ' ',
    );
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function once(url, auth, body, method) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(value);
      };
      const timer = setTimeout(() => finish({ status: 0 }), 30000);
      const onload = (r) => {
        let data = null;
        try {
          data = JSON.parse(r.responseText);
        } catch {}
        finish({ status: r.status, data });
      };
      const headers = { Authorization: auth };
      if (body)
        headers['Content-Type'] = body === '{}' ? 'application/json' : 'application/x-www-form-urlencoded';
      try {
        const start =
          typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
            ? (details) => GM.xmlHttpRequest(details)
            : GM_xmlhttpRequest;
        const handle = start({
          url,
          method: method || (body ? 'POST' : 'GET'),
          headers,
          data: body,
          anonymous: true,
          redirect: 'error',
          timeout: 30000,
          onload,
          onerror: () => finish({ status: 0 }),
          ontimeout: () => finish({ status: 0 }),
          onabort: () => finish({ status: 0 }),
        });
        if (typeof handle?.then === 'function') handle.then(onload, () => finish({ status: 0 }));
      } catch {
        finish({ status: 0 });
      }
    });
  }

  // Status 0 means unreachable: Safari may be waiting for a permission.
  // A site that never answered is not tried again.
  const unreachable = new Set();
  async function get(url, auth, body) {
    const { hostname } = new URL(url),
      end = Date.now() + 60000;
    if (unreachable.has(hostname)) return { status: 0 };
    while (true) {
      const reply = await once(url, auth, body);
      if (reply.status) return reply;
      if (Date.now() > end) {
        unreachable.add(hostname);
        return reply;
      }
      say('Non raggiungo ' + hostname + '. Se il browser chiede un permesso, consentilo.');
      await sleep(2000);
    }
  }

  // Names and types only, never values. Keys that could be IDs are left out.
  const safe = (key) => /^[a-z][a-z0-9_]{0,40}$/i.test(key) && !/[0-9a-f]{12}/i.test(key);
  const names = (value) => {
    const all = Object.keys(value || {}).map((key) => (/^completion_/.test(key) ? 'completion_…' : key));
    return [...new Set(all)].filter((key) => key === 'completion_…' || safe(key)).sort();
  };
  function shape(value, depth = 2) {
    if (value === null || value === undefined) return 'vuoto';
    if (Array.isArray(value)) return value.length ? 'elenco di ' + shape(value[0], depth) : 'elenco vuoto';
    if (typeof value !== 'object')
      return { string: 'testo', number: 'numero', boolean: 'sì/no' }[typeof value];
    if (!depth) return '{…}';
    return (
      '{' +
      names(value)
        .slice(0, 45)
        .map((key) => {
          const inner = value[key];
          return inner && typeof inner === 'object' ? key + ': ' + shape(inner, depth - 1) : key;
        })
        .join(', ') +
      '}'
    );
  }
  const some = (list, test) => {
    const found = list.filter(test).length;
    return !found ? 'nessuno' : found === list.length ? 'tutti' : 'alcuni';
  };
  const values = (value) => (value && typeof value === 'object' ? Object.values(value) : []);
  const failure = (reply) => {
    const code = String(reply.data?.errorCode || '');
    return (
      (reply.status ? 'HTTP ' + reply.status : 'non raggiungibile') +
      (/^[\w.]{1,120}$/.test(code) ? ' ' + code : '')
    );
  };

  async function run() {
    const lines = ['PROVA STAGIONI v3 (solo confronti e nomi di campi, nessun punteggio)'];
    const tokens = [];
    try {
      say('Mi collego a Epic Games…');
      const app = await get(oauth + 'token', 'Basic ' + client, 'grant_type=client_credentials');
      if (!app.data?.access_token) throw Error('Connessione a Epic: ' + failure(app));
      const device = await get(
        oauth + 'deviceAuthorization',
        'Bearer ' + app.data.access_token,
        'prompt=login',
      );
      if (!device.data?.device_code) throw Error('Codice di accesso: ' + failure(device));
      const link = new URL(device.data.verification_uri_complete);
      if (link.protocol !== 'https:' || !/(^|\.)epicgames\.com$/i.test(link.hostname))
        throw Error('Link di Epic non valido');
      say('Accedi nella scheda di Epic, poi torna qui.');
      await GM.openInTab(link.href, false);
      const end = Date.now() + 1000 * (device.data.expires_in || 600);
      let session,
        delay = Math.max(5, Number(device.data.interval) || 5) * 1000;
      while (!session) {
        if (Date.now() > end) throw Error('Accesso scaduto');
        await sleep(delay);
        const reply = await once(
          oauth + 'token',
          'Basic ' + client,
          'grant_type=device_code&device_code=' +
            encodeURIComponent(device.data.device_code) +
            '&token_type=eg1',
        );
        const code = String(reply.data?.errorCode || reply.data?.error || '');
        if (reply.data?.access_token && reply.data.account_id) session = reply.data;
        else if (/slow_down/.test(code)) delay += 5000;
        else if (reply.status && reply.status !== 429 && reply.status < 500 && !/pending/.test(code))
          throw Error('Accesso: ' + failure(reply));
      }
      tokens.push(session.access_token);
      const id = encodeURIComponent(session.account_id),
        auth = 'Bearer ' + session.access_token;

      // Runs one check and reports it. `show` receives the data and returns text.
      // One check that breaks must not lose the results of the others.
      async function check(name, url, show = (data) => shape(data), { token = auth, body } = {}) {
        say('Provo: ' + name + '…');
        const reply = await get(url, token, body);
        let text;
        try {
          text = reply.status === 200 && reply.data ? 'OK ' + (await show(reply.data)) : failure(reply);
        } catch {
          text = 'OK, ma con un formato inatteso';
        }
        lines.push('', '## ' + name, text);
        return reply.status === 200 ? reply.data : null;
      }

      const profileOf = (data) =>
        data?.profileChanges?.find((x) => x.changeType === 'fullProfileUpdate')?.profile;
      const profile = async (name) =>
        profileOf(
          (
            await get(
              game + 'profile/' + id + '/client/QueryProfile?profileId=' + name + '&rvn=-1',
              auth,
              '{}',
            )
          ).data,
        );
      say('Leggo il profilo…');
      const athena = await profile('athena');
      if (!athena) throw Error('Profilo non disponibile');
      const attributes = athena.stats?.attributes || {},
        items = values(athena.items),
        ofType = (type) => items.filter((x) => String(x?.templateId).startsWith(type + ':'));

      // Exact beginnings, when the ranked list has them.
      const tracks = await get(rankedHost + 'tracks/query', auth),
        begins = new Map();
      for (const x of Array.isArray(tracks.data) ? tracks.data : []) {
        const number = Number(
            String(x?.leaderboardTrackingEventId).match(/ranked_(?:br|zb)_season(\d+)$/i)?.[1],
          ),
          begin = Date.parse(x?.beginTime);
        if (number && begin && !(begins.get(number) <= begin)) begins.set(number, begin);
      }
      const midnight = (n) => Date.parse(seasonDays[n - 1]);
      const exact = (n) => {
        const found = begins.get(n);
        if (!midnight(n)) return found;
        return Math.abs(found - midnight(n)) < 3 * 86400000 ? found : midnight(n) + 8 * 3600000;
      };

      // How far a figure is from the profile, without the figure itself.
      const compare = (found, real) => {
        const gap = found - real,
          size = Math.abs(gap);
        if (!Number.isFinite(gap)) return '?';
        if (!gap) return 'uguali';
        const share = size / Math.max(1, real);
        return (
          (gap > 0 ? 'più ' : 'meno ') +
          (size === 1
            ? '1'
            : size <= 3
              ? '2-3'
              : share <= 0.05
                ? '<5%'
                : share <= 0.15
                  ? '5-15%'
                  : share <= 0.4
                    ? '15-40%'
                    : '>40%')
        );
      };
      const main = /playlist_(default|nobuildbr|habanero|bots_default|trios|no_?build)/i;
      const cache = new Map();
      const wins = async (from, to) => {
        const key = from + '-' + to;
        if (!cache.has(key)) {
          const reply = await get(statsHost + id + '?startTime=' + from + '&endTime=' + to, auth),
            total = { all: 0, main: 0 };
          if (reply.status !== 200 || !reply.data?.stats) cache.set(key, null);
          else {
            for (const [name, value] of Object.entries(reply.data.stats)) {
              if (!name.startsWith('br_placetop1_')) continue;
              total.all += Number(value) || 0;
              if (main.test(name)) total.main += Number(value) || 0;
            }
            cache.set(key, total);
          }
        }
        return cache.get(key);
      };
      const upTo = (time) => wins(1508889600, Math.floor(time / 1000));
      const past = (attributes.past_seasons || [])
          .filter((x) => x?.numWins > 0 && exact(x.seasonNumber) && exact(x.seasonNumber + 1))
          .sort((a, b) => b.seasonNumber - a.seasonNumber),
        chosen = [...past.slice(0, 7), ...past.slice(7).filter((x, index) => index % 5 === 0)].slice(0, 11);
      lines.push(
        '',
        '## Vittorie per stagione rispetto al profilo',
        'A = ora esatta, B = mezzanotte, C = 12 ore dopo, D = periodo chiesto direttamente, E = ora esatta, solo modalità principali',
      );
      for (const x of chosen) {
        const n = x.seasonNumber;
        say('Controllo la stagione ' + n + '…');
        const span = async (edge, kind = 'all') => {
          const to = await upTo(edge(n + 1)),
            from = await upTo(edge(n));
          return to && from ? compare(to[kind] - from[kind], x.numWins) : '?';
        };
        const direct = await wins(Math.floor(exact(n) / 1000), Math.floor(exact(n + 1) / 1000));
        lines.push(
          'S' +
            n +
            ': A ' +
            (await span(exact)) +
            ' | B ' +
            (await span((k) => midnight(k) || exact(k))) +
            ' | C ' +
            (await span((k) => exact(k) + 12 * 3600000)) +
            ' | D ' +
            (direct ? compare(direct.all, x.numWins) : '?') +
            ' | E ' +
            (await span(exact, 'main')),
        );
      }
      const ever = await wins('0', '9223372036854775807'),
        summed = (attributes.past_seasons || []).reduce((sum, x) => sum + (Number(x?.numWins) || 0), 0),
        current = Number(attributes.season?.numWins) || 0,
        lifetime = Number(attributes.lifetime_wins),
        start = exact(Number(attributes.season_num)),
        before = start ? await upTo(start) : null;
      lines.push(
        '',
        '## Totali',
        'vittorie totali, statistiche rispetto al profilo: ' + (ever ? compare(ever.all, lifetime) : '?'),
        'solo modalità principali: ' + (ever ? compare(ever.main, lifetime) : '?'),
        'somma delle stagioni rispetto al profilo: ' + compare(summed + current, lifetime),
        'stagione in corso: ' + (ever && before ? compare(ever.all - before.all, current) : '?'),
      );

      const seasonAt = (date) => {
        let found = 0;
        for (let n = 1; exact(n); n++) if (exact(n) <= date) found = n;
        return found;
      };
      const spread = (list, date) => {
        const seasons = new Map(),
          days = new Map();
        for (const x of list) {
          const time = Date.parse(date(x));
          if (!time) continue;
          seasons.set(seasonAt(time), 1);
          const day = new Date(time).toISOString().slice(0, 10);
          days.set(day, (days.get(day) || 0) + 1);
        }
        const most = Math.max(0, ...days.values()) / Math.max(1, list.length);
        return (
          'distribuiti su ' +
          seasons.size +
          ' stagioni; nello stesso giorno ' +
          (most > 0.5 ? 'più di metà' : most > 0.15 ? 'una buona parte' : 'pochi')
        );
      };
      lines.push('', '## Date nel profilo');
      for (const [name, type] of [
        ['costumi', 'AthenaCharacter'],
        ['emote', 'AthenaDance'],
        ['brani', 'SparksSong'],
      ])
        lines.push(name + ': ' + spread(ofType(type), (x) => x.attributes?.creation_time));
      const done = ofType('Quest').filter((x) => x.attributes?.quest_state === 'Claimed');
      lines.push('sfide completate: ' + spread(done, (x) => x.attributes?.last_state_change_time));

      lines.push('', '## Formati');
      const passes = ofType('AthenaSeason');
      lines.push('pass con numero leggibile: ' + some(passes, (x) => /athenaseason\d+$/i.test(x.templateId)));
      lines.push('corona: ' + shape(ofType('VictoryCrown')[0]?.attributes, 3));
      lines.push('germoglio: ' + shape(ofType('RealitySapling')[0]?.attributes, 3));
      const collections = values((await profile('collections'))?.items);
      lines.push(
        'collezioni: ' +
          shape(collections[0]?.attributes, 3) +
          '; elementi ' +
          (collections.length > 1 ? 'più di uno' : collections.length),
      );

      const exchange = await get(
        'https://api.epicgames.dev/auth/v1/oauth/token',
        'Basic ' + eosClient,
        new URLSearchParams({
          grant_type: 'external_auth',
          external_auth_type: 'epicgames_access_token',
          external_auth_token: session.access_token,
          deployment_id: deployment,
          nonce: crypto.randomUUID(),
        }).toString(),
      );
      if (exchange.data?.access_token && exchange.data.product_user_id) {
        const reply = await get(
          'https://fngw-svc-ds-livefn.ol.epicgames.com/api/inventory/v3/' +
            deployment +
            '/players/' +
            encodeURIComponent(exchange.data.product_user_id) +
            '/%2Fbr',
          'Bearer ' + exchange.data.access_token,
        );
        lines.push('', '## Riconoscimenti per stagione (quanti tipi)');
        for (const [name, text] of Object.entries(reply.data?.inventory?.contents || {})) {
          const season = name.match(/^\/accoladecollection(\d+)$/)?.[1];
          if (!season) continue;
          const found = [...String(text).matchAll(/accoladeName\W+(Accolade_\w+)\W+accoladeCount\W+(\d+)/g)];
          lines.push(
            'S' + season + ': ' + (found.length ? new Set(found.map((x) => x[1])).size + ' tipi' : 'nessuno'),
          );
        }
        if (reply.status !== 200) lines.push(failure(reply));
      } else lines.push('', '## Riconoscimenti', failure(exchange));
      say('Finito. Copia il testo qui sotto.');
    } catch (error) {
      lines.push('', 'INTERROTTA: ' + error.message);
      say('Prova interrotta.');
    } finally {
      for (const token of tokens.reverse())
        once(oauth + 'sessions/kill/' + encodeURIComponent(token), 'Bearer ' + token, undefined, 'DELETE');
    }
    return lines.join('\n');
  }

  const box = document.createElement('div'),
    button = document.createElement('button'),
    status = document.createElement('div'),
    output = document.createElement('textarea'),
    copy = document.createElement('button');
  box.style.cssText =
    'position:fixed;left:12px;right:12px;bottom:12px;max-width:520px;z-index:99999;padding:12px;border-radius:12px;background:#24262b;color:#fff;font:15px/1.4 sans-serif;box-shadow:0 4px 30px #000';
  for (const b of [button, copy])
    b.style.cssText =
      'padding:9px 14px;border:0;border-radius:8px;background:#f9e64f;color:#111;font:bold 15px sans-serif';
  output.style.cssText =
    'display:block;box-sizing:border-box;width:100%;height:220px;margin:8px 0;background:#17181c;color:#fff;font:13px monospace';
  button.textContent = 'Prova stagioni Epic';
  copy.textContent = 'Copia';
  output.readOnly = true;
  output.hidden = copy.hidden = true;
  output.style.display = 'none';
  const say = (text) => {
    status.textContent = text;
  };
  button.onclick = async (event) => {
    if (!event.isTrusted) return;
    button.disabled = true;
    output.value = await run();
    output.hidden = copy.hidden = button.disabled = false;
    output.style.display = 'block';
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      copy.textContent = 'Copiato';
    } catch {
      output.focus();
      output.select();
    }
  };
  box.append(button, status, output, copy);
  document.body.append(box);
})();
