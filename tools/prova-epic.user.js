// ==UserScript==
// @name         Prova dati Epic (temporaneo)
// @namespace    local.fortnite.probe
// @version      1.0.0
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
// ==/UserScript==
(() => {
  'use strict';
  // Static public client ID of the console app, the same one the sync script uses.
  const client = 'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
  const oauth = 'https://account-public-service-prod.ol.epicgames.com/account/api/oauth/';
  const game = 'https://fortnite-public-service-prod11.ol.epicgames.com/fortnite/api/game/v2/';
  const statsHost = 'https://statsproxy-public-service-live.ol.epicgames.com/statsproxy/api/statsv2/account/';
  const rankedHost =
    'https://fn-service-habanero-live-public.ogs.live.on.epicgames.com/api/v1/games/fortnite/trackprogress/';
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
  async function get(url, auth, body) {
    const end = Date.now() + 90000;
    while (true) {
      const reply = await once(url, auth, body);
      if (reply.status || Date.now() > end) return reply;
      say('Non raggiungo ' + new URL(url).hostname + '. Se il browser chiede un permesso, consentilo.');
      await sleep(2000);
    }
  }

  // Names and types only, never values. Keys that could be IDs are left out.
  const safe = (key) => /^[a-z][a-z0-9_]{0,40}$/i.test(key) && !/[0-9a-f]{12}/i.test(key);
  function shape(value, depth = 0) {
    if (value === null) return 'vuoto';
    if (Array.isArray(value)) return value.length ? 'elenco di ' + shape(value[0], depth) : 'elenco vuoto';
    if (typeof value !== 'object') return { string: 'testo', number: 'numero', boolean: 'sì/no' }[typeof value];
    const keys = Object.keys(value).filter(safe).sort();
    if (depth >= 1) return '{' + keys.slice(0, 40).join(', ') + '}';
    return keys.map((key) => '\n  - ' + key + ': ' + shape(value[key], depth + 1)).join('');
  }
  const failure = (reply) => {
    const code = String(reply.data?.errorCode || '');
    return (
      (reply.status ? 'HTTP ' + reply.status : 'non raggiungibile') + (/^[\w.]{1,120}$/.test(code) ? ' ' + code : '')
    );
  };

  async function run() {
    const lines = ['PROVA DATI EPIC v1 (solo nomi di campi, nessun valore personale)'];
    const tokens = [];
    try {
      say('Mi collego a Epic Games…');
      const app = await get(oauth + 'token', 'Basic ' + client, 'grant_type=client_credentials');
      if (!app.data?.access_token) throw Error('Connessione a Epic: ' + failure(app));
      const device = await get(oauth + 'deviceAuthorization', 'Bearer ' + app.data.access_token, 'prompt=login');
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
          'grant_type=device_code&device_code=' + encodeURIComponent(device.data.device_code),
        );
        const code = String(reply.data?.errorCode || reply.data?.error || '');
        if (reply.data?.access_token && reply.data.account_id) session = reply.data;
        else if (/slow_down/.test(code)) delay += 5000;
        else if (reply.status && reply.status !== 429 && reply.status < 500 && !/pending/.test(code))
          throw Error('Accesso: ' + failure(reply));
      }
      tokens.push(session.access_token);
      const id = encodeURIComponent(session.account_id);
      let auth = 'Bearer ' + session.access_token;

      say('Leggo i permessi…');
      const permissions = await get(oauth + 'permissions', auth);
      lines.push('', '## Permessi');
      if (Array.isArray(permissions.data))
        for (const name of ['fortnite:stats', 'rankings:'])
          lines.push(name + ' ' + (permissions.data.some((x) => String(x?.resource).startsWith(name)) ? 'sì' : 'no'));
      else lines.push(failure(permissions));

      const privacy = await get(game + 'privacy/account/' + id, auth);
      const hidden = privacy.data?.optOutOfPublicLeaderboards;
      lines.push(
        '',
        '## Statistiche del tuo account: ' +
          (hidden === true ? 'PRIVATE' : hidden === false ? 'PUBBLICHE' : 'non so, ' + failure(privacy)),
      );

      const checks = [
        ...['athena', 'common_core', 'collections'].map((profile) => ({
          name: 'Profilo ' + profile,
          url: game + 'profile/' + id + '/client/QueryProfile?profileId=' + profile + '&rvn=-1',
          body: '{}',
          show(data) {
            const found = data?.profileChanges?.find((x) => x.changeType === 'fullProfileUpdate')?.profile;
            return found ? shape(found.stats?.attributes || {}) : 'risposta senza profilo';
          },
        })),
        {
          name: 'Statistiche',
          url: statsHost + id + '?startTime=0&endTime=9223372036854775807',
          show(data) {
            const keys = Object.keys(data?.stats || {});
            const metrics = new Set(keys.map((key) => key.split('_').slice(0, 2).join('_')).filter(safe));
            return keys.length ? 'dati presenti: ' + [...metrics].sort().join(', ') : 'nessun dato';
          },
        },
        {
          name: 'Classificate',
          url: rankedHost + id,
          show(data) {
            if (!Array.isArray(data) || !data.length) return 'nessun dato';
            const types = new Set(data.map((x) => String(x?.rankingType)).filter((x) => /^[a-z_-]{1,40}$/.test(x)));
            return 'campi ' + shape(data, 1) + '\n  tipi: ' + [...types].sort().join(', ');
          },
        },
      ];
      const describe = (check, reply) =>
        reply.status === 204
          ? 'HTTP 204, risposta vuota (così Epic risponde per le statistiche private)'
          : reply.status === 200 && reply.data
            ? 'OK ' + check.show(reply.data)
            : failure(reply);
      const refused = [];
      for (const check of checks) {
        say('Provo: ' + check.name + '…');
        const reply = await get(check.url, auth, check.body);
        lines.push('', '## ' + check.name, describe(check, reply));
        if (reply.status === 401 || reply.status === 403) refused.push(check);
      }
      // Some services accept only the signed token type.
      if (refused.length && session.refresh_token) {
        say('Riprovo con l’altro tipo di accesso…');
        const signed = await get(
          oauth + 'token',
          'Basic ' + client,
          'grant_type=refresh_token&refresh_token=' + encodeURIComponent(session.refresh_token) + '&token_type=eg1',
        );
        if (signed.data?.access_token) {
          tokens.push(signed.data.access_token);
          auth = 'Bearer ' + signed.data.access_token;
          for (const check of refused)
            lines.push('', '## ' + check.name + ' (accesso EG1)', describe(check, await get(check.url, auth, check.body)));
        } else lines.push('', '## Accesso EG1', failure(signed));
      } else if (refused.length) lines.push('', '## Accesso EG1', 'non provato: Epic non ha dato il token di rinnovo');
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
    b.style.cssText = 'padding:9px 14px;border:0;border-radius:8px;background:#f9e64f;color:#111;font:bold 15px sans-serif';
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
