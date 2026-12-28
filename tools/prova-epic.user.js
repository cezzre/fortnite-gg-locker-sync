// ==UserScript==
// @name         Prova dati Epic (temporaneo)
// @namespace    local.fortnite.probe
// @version      2.0.0
// @description  Controlla quali dati del giocatore Epic lascia leggere. Sola lettura, mostra solo nomi di campi.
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
// @connect      fngw-svc-gc-livefn.ol.epicgames.com
// @connect      fngw-svc-ds-livefn.ol.epicgames.com
// @connect      events-public-service-live.ol.epicgames.com
// @connect      fn-service-discovery-live-public.ogs.live.on.epicgames.com
// @connect      links-public-service-live.ol.epicgames.com
// @connect      interactions-service-prod.ol.epicgames.com
// @connect      library-service.live.use1a.on.epicgames.com
// @connect      wasp-service-live-public.ogs.live.on.epicgames.com
// @connect      pops-api-live-public.ogs.live.on.epicgames.com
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
  const events = 'https://events-public-service-live.ol.epicgames.com/api/v1/';
  const discovery = 'https://fn-service-discovery-live-public.ogs.live.on.epicgames.com/api/v1/links/';
  const worlds = 'https://wasp-service-live-public.ogs.live.on.epicgames.com/api/v1/namespace/fn/worlds/';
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
  // Fixed words from Epic, such as types; anything else is dropped.
  const words = (list) =>
    [...new Set(list.map(String))]
      .filter((x) => /^[a-z][a-z0-9_:. -]{0,50}$/i.test(x) && !/[0-9a-f]{12}/i.test(x))
      .sort()
      .join(', ') || 'nessuno';
  const values = (value) => (value && typeof value === 'object' ? Object.values(value) : []);
  const failure = (reply) => {
    const code = String(reply.data?.errorCode || '');
    return (
      (reply.status ? 'HTTP ' + reply.status : 'non raggiungibile') +
      (/^[\w.]{1,120}$/.test(code) ? ' ' + code : '')
    );
  };

  async function run() {
    const lines = ['PROVA DATI EPIC v2 (solo nomi di campi, nessun valore personale)'];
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

      await check('Permessi', oauth + 'permissions', (data) => {
        const wanted =
          /^(fortnite:(stats|profile|calendar)|rankings:|library:|interactions:|wasp:|discovery:|links:|pops:|friends:|presence:|events|Fortnite:)/i;
        return words(
          (Array.isArray(data) ? data : [])
            .map((x) => String(x?.resource).replaceAll(session.account_id, 'ID'))
            .filter((x) => wanted.test(x)),
        );
      });

      const byType = (items) => {
        const types = new Map();
        for (const item of values(items)) {
          const type = String(item?.templateId).split(':')[0];
          if (!safe(type)) continue;
          if (!types.has(type)) types.set(type, new Set());
          for (const key of names(item.attributes)) types.get(type).add(key);
        }
        return [...types].sort(([a], [b]) => a.localeCompare(b));
      };
      const profileOf = (data) =>
        data?.profileChanges?.find((x) => x.changeType === 'fullProfileUpdate')?.profile;
      const profiles = {};
      for (const name of ['athena', 'collections', 'common_public', 'campaign', 'creative', 'metadata'])
        profiles[name] = profileOf(
          await check(
            'Profilo ' + name,
            game + 'profile/' + id + '/client/QueryProfile?profileId=' + name + '&rvn=-1',
            (data) => {
              const profile = profileOf(data);
              if (!profile) return 'risposta senza profilo';
              const types = byType(profile.items);
              return (
                (name === 'athena' ? '' : '\n  dati: ' + shape(profile.stats?.attributes || {}, 3)) +
                '\n  oggetti: ' +
                (name === 'campaign' || name === 'metadata'
                  ? words(types.map(([type]) => type))
                  : types
                      .map(
                        ([type, keys]) => '\n   - ' + type + ' {' + [...keys].slice(0, 25).join(', ') + '}',
                      )
                      .join('') || 'nessuno')
              );
            },
            { body: '{}' },
          ),
        );
      const athena = profiles.athena,
        quests = values(athena?.items).filter((x) => /^Quest:/.test(String(x?.templateId)));
      lines.push(
        '',
        '## Sfide nel profilo',
        'con data: ' +
          some(quests, (x) => x.attributes?.creation_time || x.attributes?.last_state_change_time),
        'con la stagione nel nome: ' + some(quests, (x) => /_s\d\d/i.test(x.templateId)),
        'stati: ' + words(quests.map((x) => x.attributes?.quest_state)),
      );
      await check('Lingotti', game + 'br-inventory/account/' + id);

      // Season totals are the difference between two dates. The wins tell if it works.
      const rows = async (end) => {
        const reply = await get(
          statsHost +
            id +
            (end ? '?startTime=1508889600&endTime=' + end : '?startTime=0&endTime=9223372036854775807'),
          auth,
        );
        if (reply.status !== 200 || !reply.data?.stats) return null;
        let wins = 0,
          matches = 0;
        for (const [key, value] of Object.entries(reply.data.stats)) {
          if (/^br_placetop1_/.test(key)) wins += Number(value) || 0;
          if (/^br_matchesplayed_/.test(key)) matches += Number(value) || 0;
        }
        return { wins, matches, names: Object.keys(reply.data.stats).length };
      };
      say('Provo: statistiche per stagione…');
      const past = (athena?.stats?.attributes?.past_seasons || [])
          .filter((x) => seasonDays[x?.seasonNumber])
          .sort((a, b) => b.seasonNumber - a.seasonNumber),
        chosen = [...past.slice(0, 8), ...past.slice(8).filter((x, index) => index % 4 === 0)],
        totals = new Map(),
        totalAt = async (day) => {
          if (!totals.has(day)) totals.set(day, await rows(Date.parse(day) / 1000));
          return totals.get(day);
        };
      lines.push('', '## Statistiche per stagione (vittorie calcolate con le date, rispetto al profilo)');
      for (const x of chosen) {
        const from = await totalAt(seasonDays[x.seasonNumber - 1]),
          to = await totalAt(seasonDays[x.seasonNumber]);
        let result = 'nessuna risposta';
        if (from && to) {
          const wins = to.wins - from.wins,
            matches = to.matches - from.matches;
          result =
            (matches > 0 ? 'partite presenti' : matches ? 'partite in calo' : 'nessuna partita') +
            ', vittorie ' +
            (wins === x.numWins ? 'uguali' : wins < x.numWins ? 'in meno' : 'in più');
        }
        lines.push('stagione ' + x.seasonNumber + ': ' + result);
      }
      if (!chosen.length) lines.push('nessuna stagione passata nel profilo');

      await check('Elenco delle stagioni classificate', rankedHost + 'tracks/query', (data) => {
        const seasons = (Array.isArray(data) ? data : [])
          .filter((x) => /^ranked[-_](br|zb)/.test(String(x?.rankingType)))
          .map((x) => Number(String(x.leaderboardTrackingEventId).match(/_season(\d+)/i)?.[1]))
          .filter(Boolean);
        return seasons.length
          ? 'stagioni da ' + Math.min(...seasons) + ' a ' + Math.max(...seasons)
          : 'nessuna stagione';
      });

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
      lines.push(
        '',
        '## Accesso ai servizi di gioco (EOS)',
        exchange.data?.access_token ? 'OK ' + words(exchange.data.features || []) : failure(exchange),
      );
      if (exchange.data?.access_token) {
        const eos = { token: 'Bearer ' + exchange.data.access_token },
          locker =
            'https://fngw-svc-gc-livefn.ol.epicgames.com/api/locker/v4/' + deployment + '/account/' + id,
          service = 'https://fngw-svc-ds-livefn.ol.epicgames.com/api/';
        await check(
          'Armadietto',
          locker + '/items',
          (data) => {
            const active = data.activeLoadoutGroup?.loadouts || {},
              slots = values(active).flatMap((x) => (Array.isArray(x?.loadoutSlots) ? x.loadoutSlots : []));
            return (
              shape(data, 1) +
              '\n  set attuale: ' +
              words(Object.keys(active)) +
              '\n  posti: ' +
              words(slots.map((x) => x?.slotTemplate).map((x) => String(x).split(':').pop())) +
              '\n  preset salvati: ' +
              (data.loadoutPresets?.length ? shape(data.loadoutPresets[0], 1) : 'nessuno')
            );
          },
          eos,
        );
        await check(
          'Oggetti più usati',
          locker + '/cosmetic-usage',
          (data) =>
            'tipi: ' +
            words(Object.keys(data.cosmeticUsage || {}).map((x) => x.split(':')[0])) +
            '\n  campi: ' +
            shape(values(data.cosmeticUsage)[0], 1) +
            '\n  usati prima del 2026: ' +
            some(
              values(data.cosmeticUsage),
              (x) => Date.parse(x?.lastUsedTimestamp) < Date.parse('2026-01-01'),
            ),
          eos,
        );
        const cosmetics = [];
        let next = '',
          pages = 0;
        const first = await check(
          'Data di ottenimento e stili',
          locker + '/cosmetic-data?limit=100',
          (data) => shape(data, 2),
          eos,
        );
        cosmetics.push(...(first?.cosmeticItems || []));
        next = first?.nextToken;
        while (next && ++pages < 40) {
          const reply = await get(
            locker + '/cosmetic-data?limit=100&nextToken=' + encodeURIComponent(next),
            eos.token,
          );
          cosmetics.push(...(reply.data?.cosmeticItems || []));
          next = reply.data?.nextToken;
        }
        if (first) {
          const dated = cosmetics.filter((x) => x?.creationTime);
          lines.push(
            'con la data: ' + some(cosmetics, (x) => x?.creationTime),
            'date prima del 2025: ' +
              some(dated, (x) => Date.parse(x.creationTime) < Date.parse('2025-01-01')),
            'elenco completo: ' + (next ? 'no' : 'sì'),
          );
        }
        await check(
          'Sfide',
          service + 'quest/v3/' + deployment + '/progress/account/' + id,
          (data) =>
            shape(data, 3) +
            '\n  stati: ' +
            words((data.questProgress?.quests || []).map((x) => x?.state)) +
            '\n  con la stagione nel nome: ' +
            some(data.questProgress?.quests || [], (x) => /_s\d\d/i.test(String(x?.templateId))),
          eos,
        );
        if (exchange.data.product_user_id)
          await check(
            'Riconoscimenti in partita',
            service +
              'inventory/v3/' +
              deployment +
              '/players/' +
              encodeURIComponent(exchange.data.product_user_id) +
              '/%2Fbr',
            (data) =>
              'contenuti: ' +
              words(Object.keys(data.inventory?.contents || {}).map((x) => x.replace(/^\//, ''))),
            eos,
          );
      }

      const player = await check('Tornei: giocatore', events + 'players/Fortnite/' + id);
      const played = [...new Set(Object.keys(player?.teams || {}).map((x) => x.split(':')[0]))].filter((x) =>
        /^epicgames_\w+$/i.test(x),
      );
      const seasonOf = (list) => words(list.map((x) => String(x).match(/_(S\d+)_/i)?.[1]).filter(Boolean));
      lines.push('tornei a cui hai partecipato, stagioni: ' + seasonOf(played));
      await check('Tornei: elenco', events + 'events/Fortnite/data/' + id + '?showPastEvents=true', (data) =>
        [
          shape(data, 1),
          'eventi: ' + shape(data.events?.[0], 1),
          'punteggi: ' + shape(data.scores?.[0], 2),
          'stagioni dell’elenco: ' + seasonOf((data.events || []).map((x) => x?.eventId)),
        ].join('\n  '),
      );
      for (const event of played.slice(-2))
        await check(
          'Tornei: un risultato',
          events + 'events/Fortnite/' + encodeURIComponent(event) + '/history/' + id,
          (data) => shape(data, 3),
        );

      const linkTypes = (data) =>
        shape(data, 2) + '\n  tipi: ' + words((data.results || []).map((x) => x?.linkType));
      const history = await check(
        'Isole giocate di recente',
        discovery + 'history/' + id + '?limit=50',
        linkTypes,
      );
      await check('Isole preferite', discovery + 'favorites/' + id + '?limit=50', linkTypes);
      const code = history?.results?.[0]?.linkCode;
      const links = 'https://links-public-service-live.ol.epicgames.com/links/api/fn/';
      if (code)
        await check('Nome e immagine di un’isola', links + 'mnemonic/' + encodeURIComponent(code), (x) =>
          shape(x, 2),
        );
      await check('Isole che hai pubblicato', links + 'author/' + id);

      const together = await check(
        'Con chi giochi di più',
        'https://interactions-service-prod.ol.epicgames.com/api/v2/interactions/aggregated/Fortnite/' +
          id +
          '?limit=200',
        (data) => {
          const list = data.aggregatedInteractions || [];
          return (
            shape(data, 3) +
            '\n  tipi: ' +
            words(list.map((x) => x?.latestInteraction?.interactionType)) +
            '\n  stagioni: ' +
            words(list.map((x) => x?.latestInteraction?.app).filter(Boolean)) +
            '\n  con un conteggio: ' +
            some(list, (x) => x?.interactionCount > 0)
          );
        },
      );
      const other = (together?.aggregatedInteractions || []).find(
        (x) => x?.interactionCount > 0,
      )?.toAccountId;
      if (other)
        await check(
          'Nome di chi gioca con te',
          'https://account-public-service-prod.ol.epicgames.com/account/api/public/account?accountId=' +
            encodeURIComponent(other),
          (data) => 'nome leggibile: ' + (typeof data?.[0]?.displayName === 'string' ? 'sì' : 'no'),
        );

      await check(
        'Ore nel launcher',
        'https://library-service.live.use1a.on.epicgames.com/library/api/public/playtime/account/' +
          id +
          '/all',
        (data) =>
          shape(data) +
          '\n  Fortnite presente: ' +
          ((Array.isArray(data) ? data : []).some((x) => /^fortnite$/i.test(String(x?.artifactId)))
            ? 'sì'
            : 'no'),
      );

      const owned = await check('Mondi LEGO tuoi', worlds + 'ownedBy/' + id, (data) => shape(data, 2));
      const shared = await check('Mondi LEGO accessibili', worlds + 'accessibleTo/' + id, (data) =>
        shape(data, 2),
      );
      const world = [owned, shared]
        .flatMap((x) => (Array.isArray(x) ? x : []))
        .find((x) => x?.worldId || x?.world?.worldId);
      if (world)
        await check(
          'Tempo in un mondo LEGO',
          worlds +
            'world/' +
            encodeURIComponent(world.worldId || world.world.worldId) +
            '/playermeta/accountIds/' +
            id,
        );
      await check(
        'Pagina creatore',
        'https://pops-api-live-public.ogs.live.on.epicgames.com/page/v1/' + id + '?playerId=' + id,
      );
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
  button.textContent = 'Prova dati Epic';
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
