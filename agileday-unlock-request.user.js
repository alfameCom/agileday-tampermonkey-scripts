// ==UserScript==
// @name         Agileday: lukitun viikon avauspyyntö Slackissä
// @namespace    alfameCom.agileday-tampermonkey-scripts
// @version      0.5.1
// @description  Time cardin "Week frozen" -ilmoitukseen nappi, joka avaa esimiehen yksityisviestin Slackissä selaimessa ja kirjoittaa valmiin avauspyynnön viestikenttään (lähetys itse). Esimies luetaan Agiledaysta.
// @match        https://*.agileday.io/*
// @match        https://app.slack.com/*
// @grant        none
// @require      https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/lib/pj-health.js
// @updateURL    https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-unlock-request.user.js
// @downloadURL  https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-unlock-request.user.js
// @run-at       document-start
// ==/UserScript==

// Viestiä ei lähetetä skriptistä (ei verkkopyyntöjä eikä Slack-tokenia):
// nappi avaa Slackin yksityisviestin selaimessa niin, että viesti kulkee
// osoitteen lopussa (#pj-unlock-msg=…). Sama skripti Slackin sivulla poistaa
// sen osoitteesta ja kirjoittaa viestikenttään; käyttäjä lähettää itse.
// Viesti menee varmuuden vuoksi myös leikepöydälle.
//
// Esimiehen yksityisviestin osoite (https://app.slack.com/client/T…/D…)
// kysytään kerran ja tallennetaan esimiehen Agileday-id:n mukaan, joten se
// kysytään uudelleen, jos esimies vaihtuu.

(function () {
  'use strict';

  const HASH_KEY = 'pj-unlock-msg';

  // ==== Slackin puoli (app.slack.com) ====

  if (location.hostname === 'app.slack.com') {
    // Viesti talteen heti ja pois osoitteesta, ennen kuin Slack käsittelee sen.
    let pending = null;
    function take() {
      const m = new RegExp(`[#&]${HASH_KEY}=([^&]*)`).exec(location.hash);
      if (!m) return;
      try { pending = { text: decodeURIComponent(m[1]), target: (/\/client\/T[A-Z\d]+\/([A-Z\d]+)/i.exec(location.pathname) || [])[1] }; } catch { pending = null; }
      history.replaceState(history.state, '', location.pathname + location.search);
      fill();
    }

    const EDITOR = '[data-qa="message_input"] [contenteditable="true"], .ql-editor[contenteditable="true"]';
    const textOf = (el) => (el?.innerText || '').replace(/\u200b/g, '').trim();

    function note(text) {
      const t = document.createElement('div');
      t.textContent = text;
      t.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;'
        + 'background:#1f2937;color:#fff;padding:10px 14px;border-radius:8px;font:13px system-ui,sans-serif;'
        + 'box-shadow:0 6px 20px rgba(0,0,0,.25)';
      document.documentElement.appendChild(t);
      setTimeout(() => t.remove(), 7000);
    }

    let filling = false;
    async function fill() {
      if (!pending || filling) return;
      filling = true;
      const { text, target } = pending;
      const end = Date.now() + 30000;
      let ed = null;
      // Odotetaan oikean keskustelun viestikenttää.
      while (Date.now() < end) {
        const onTarget = !target || location.pathname.includes(`/${target}`);
        ed = onTarget ? document.querySelector(EDITOR) : null;
        if (ed) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      pending = null;
      filling = false;
      if (!ed) { note('Viestikenttää ei löytynyt: liitä viesti leikepöydältä (Cmd/Ctrl+V).'); return; }
      if (textOf(ed)) { note('Viestikentässä on jo tekstiä: avauspyyntö on leikepöydällä (Cmd/Ctrl+V).'); return; }
      ed.focus();
      // Ensin liittäminen (rivinvaihdot säilyvät), sitten varalla insertText.
      try {
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        ed.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      } catch { /* ei DataTransferia */ }
      await new Promise((r) => setTimeout(r, 300));
      if (!textOf(ed)) document.execCommand('insertText', false, text);
      await new Promise((r) => setTimeout(r, 300));
      note(textOf(ed)
        ? 'Avauspyyntö kirjoitettu viestikenttään. Tarkista ja lähetä Enterillä.'
        : 'Viestin kirjoitus ei onnistunut: liitä se leikepöydältä (Cmd/Ctrl+V).');
    }

    take();
    window.addEventListener('hashchange', take);
    return;
  }

  // ==== Agiledayn puoli ====

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', agileday, { once: true });
  } else {
    agileday();
  }

  function agileday() {
    const STORE = 'pj-unlock-slack'; // { [esimiehen id]: Slack-osoite }
    const BTN_CLS = 'pj-unlock-btn';
    const ID = 'pj-unlock';
    const DEBUG = false;
    const log = (...a) => DEBUG && console.log('[pj-unlock]', ...a);

    // ---- Agiledayn tiedot Reactin tilasta ----

    function rootFiber() {
      const el = document.querySelector('table') || document.querySelector('main');
      const key = el && Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
      let f = key ? el[key] : null;
      while (f?.return) f = f.return;
      return f;
    }

    // Käy fiber-puun läpi, kunnes visit palauttaa jotain.
    function walk(visit, limit = 60000) {
      const stack = [rootFiber()];
      for (let n = 0; stack.length && n < limit; n++) {
        const f = stack.pop();
        if (!f) continue;
        const hit = visit(f);
        if (hit) return hit;
        if (f.sibling) stack.push(f.sibling);
        if (f.child) stack.push(f.child);
      }
      return null;
    }

    // Raskaat haut (koko fiber-puu) muistetaan hetken, osoitteen mukaan.
    function memo(fn, ms = 3000) {
      let at = 0, href = '', val = null;
      return () => {
        if (Date.now() - at > ms || href !== location.href) { val = fn(); at = Date.now(); href = location.href; }
        return val;
      };
    }

    // Time cardin viikon tila: komponentin propsit isFrozen / freezesAt.
    const freezeState = memo(() => {
      return walk((f) => {
        const p = f.memoizedProps;
        return p && typeof p === 'object' && typeof p.isFrozen === 'boolean' && 'freezesAt' in p ? p : null;
      });
    });

    // Oma työntekijätietue (hookin tilassa data, jossa supervisor ja supervisorId).
    const employee = memo(() => walk((f) => {
        for (let s = f.memoizedState, i = 0; s && typeof s === 'object' && i < 30; s = s.next, i++) {
          const d = s.memoizedState?.data;
          if (d && typeof d === 'object' && 'supervisorId' in d && 'firstName' in d) return d;
        }
        return null;
      }), 10000);

    // ---- Viikko ----

    function weekStart() {
      const q = new URLSearchParams(location.search).get('week');
      if (/^\d{4}-\d{2}-\d{2}$/.test(q || '')) return q;
      const dates = [...document.querySelectorAll('input[data-testid^="input-"]')]
        .map((i) => (/(\d{4}-\d{2}-\d{2})$/.exec(i.dataset.testid) || [])[1]).filter(Boolean).sort();
      return dates[0] || '';
    }

    function parseDate(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    const fmt = (d, year) => `${d.getDate()}.${d.getMonth() + 1}.${year ? d.getFullYear() : ''}`;
    function isoWeek(d) {
      const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = t.getUTCDay() || 7;
      t.setUTCDate(t.getUTCDate() + 4 - day);
      const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
      return Math.ceil(((t - y0) / 86400000 + 1) / 7);
    }

    function weekInfo() {
      const iso = weekStart();
      if (!iso) return null;
      const mon = parseDate(iso);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      const url = new URL(location.href);
      url.search = '';
      url.searchParams.set('month', `${iso.slice(0, 7)}-01`);
      url.searchParams.set('week', iso);
      return { iso, number: isoWeek(mon), range: `${fmt(mon)}–${fmt(sun, true)}`, url: url.href };
    }

    // ---- Viesti ja Slack-osoite ----

    function message(sup, week, reason) {
      const first = (sup?.name || '').split(/\s+/)[0];
      return [
        `Hei${first ? ` ${first}` : ''}! Voisitko avata Agiledayssa viikon ${week.number} (${week.range}) `
          + 'muokattavaksi?',
        reason.trim() ? `Syy: ${reason.trim()}` : '',
        week.url,
        'Kiitos!',
      ].filter(Boolean).join('\n');
    }

    const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
    const save = (map) => localStorage.setItem(STORE, JSON.stringify(map));
    // Selaimen Slack: app.slack.com/client/<työtila>/<keskustelu>.
    const SLACK_URL = /^https:\/\/app\.slack\.com\/client\/T[A-Z\d]+\/[A-Z\d]+/i;
    // Sama keskustelu Slack-sovelluksessa: slack://channel?team=T…&id=D….
    function appLink(url) {
      const m = /^https:\/\/app\.slack\.com\/client\/(T[A-Z\d]+)\/([A-Z\d]+)/i.exec(url);
      return m ? `slack://channel?team=${m[1]}&id=${m[2]}` : null;
    }

    // ---- Terveystarkistus ----

    const health = pjHealth('agileday-unlock-request', {
      checks: {
        'viikon lukitustieto (isFrozen / freezesAt Reactin propseissa)': () =>
          document.querySelector('tr[data-testid="task-row"]') ? !!freezeState() : null,
        '"Week frozen" -ilmoitus lukitulla viikolla': () =>
          document.querySelector('tr[data-testid="task-row"]') && freezeState()?.isFrozen ? !!notice() : null,
        'oma työntekijätietue (supervisor / supervisorId)': () =>
          document.querySelector('tr[data-testid="task-row"]') ? !!employee() : null,
      },
    });

    // ---- Napin paikka: Agiledayn "Week frozen" -ilmoitus ----

    function notice() {
      const title = [...document.querySelectorAll('p, h6, span')]
        .find((e) => !e.children.length && /^week frozen$/i.test(e.textContent.trim()));
      // Ilmoituksen laatikko: lähin esivanhempi, jossa on myös lukkokuvake.
      let box = title?.parentElement;
      for (let i = 0; box && i < 4 && !box.querySelector('svg'); i++) box = box.parentElement;
      return box || null;
    }

    const style = document.createElement('style');
    style.textContent = `
      .${BTN_CLS} { margin-left: auto; align-self: center; flex: none; font: 600 13px/1 system-ui, sans-serif;
        padding: 8px 12px; border-radius: 6px; border: 1px solid #4a154b; background: #4a154b; color: #fff;
        cursor: pointer; }
      .${BTN_CLS}:hover { background: #611f69; }
      /* agileday-accordionin × on ilmoituksen oikeassa reunassa: tilaa sille. */
      [data-pj-notice] .${BTN_CLS} { margin-right: 32px; }
      #${ID} { position: fixed; inset: 0; z-index: 2147483641; background: rgba(15, 23, 42, .35);
        display: flex; align-items: center; justify-content: center; font: 13px/1.45 system-ui, sans-serif; }
      #${ID} .pj-ul-dlg { width: min(520px, calc(100vw - 32px)); background: #fff; color: #1f2937;
        border-radius: 10px; padding: 16px 18px; box-shadow: 0 12px 40px rgba(0,0,0,.25); }
      #${ID} h3 { margin: 0 0 4px; font-size: 16px; }
      #${ID} .pj-ul-sub { margin: 0 0 12px; color: #6b7280; }
      #${ID} label { display: block; font-weight: 600; margin: 10px 0 4px; }
      #${ID} input, #${ID} textarea { width: 100%; box-sizing: border-box; font: inherit;
        border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; }
      #${ID} textarea { min-height: 60px; resize: vertical; }
      #${ID} .pj-ul-msg { position: relative; }
      #${ID} .pj-ul-copy { position: absolute; top: 6px; right: 6px; font: 12px/1 system-ui, sans-serif;
        padding: 4px 8px; border-radius: 5px; border: 1px solid #cbd5e1; background: #fff; color: #334155;
        cursor: pointer; }
      #${ID} .pj-ul-copy:hover { background: #f1f5f9; }
      #${ID} pre { white-space: pre-wrap; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
        padding: 8px 84px 8px 8px; margin: 4px 0 0; font: 12px/1.45 system-ui, sans-serif; }
      #${ID} .pj-ul-demo { margin: 8px 0 0; padding: 6px 8px; border-radius: 6px; font-size: 12px;
        background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; }
      #${ID} .pj-ul-help { color: #6b7280; font-size: 12px; margin-top: 4px; }
      #${ID} .pj-ul-err { color: #b91c1c; font-size: 12px; min-height: 16px; margin-top: 6px; }
      #${ID} .pj-ul-change { font-size: 12px; color: #4f46e5; background: none; border: 0; padding: 0;
        cursor: pointer; text-decoration: underline; margin-left: 6px; }
      #${ID} .pj-ul-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
      #${ID} .pj-ul-actions button { font: inherit; padding: 6px 12px; border-radius: 6px; cursor: pointer;
        border: 1px solid #94a3b8; background: #fff; }
      #${ID} .pj-ul-actions button.pj-ul-go { background: #4a154b; border-color: #4a154b; color: #fff; }
      #${ID} .pj-ul-actions button:disabled { opacity: .5; cursor: default; }
      .pj-ul-toast { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 2147483642;
        background: #1f2937; color: #fff; padding: 10px 14px; border-radius: 8px; font: 13px system-ui, sans-serif;
        box-shadow: 0 6px 20px rgba(0,0,0,.25); }
    `;
    document.head.appendChild(style);

    function toast(text) {
      const t = document.createElement('div');
      t.className = 'pj-ul-toast';
      t.textContent = text;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 6000);
    }

    // ---- Ikkuna ----

    function openDialog() {
      if (document.getElementById(ID)) return;
      const emp = employee();
      const realSup = emp?.supervisor || null;
      const supId = emp?.supervisorId || realSup?.id || 'default';
      const week = weekInfo();
      if (!week) { toast('Viikkoa ei tunnistettu.'); return; }
      // Demotila (agileday-demo-mode): geneerinen esimies ja organisaation osoite
      // ikkunassa, viestissä ja Slackiin kirjoitettavassa tekstissä.
      const demo = document.documentElement.hasAttribute('data-pj-demo');
      const sup = demo && realSup ? { ...realSup, name: 'John Smith' } : realSup;
      if (demo) week.url = week.url.replace(/^https:\/\/[^/]+/, 'https://<organisation>.agileday.io');
      const links = load();
      let editing = !links[supId];

      const back = document.createElement('div');
      back.id = ID;
      back.innerHTML = `
        <div class="pj-ul-dlg" role="dialog" aria-modal="true" aria-label="Viikon avauspyyntö">
          <h3>Pyydä viikon ${week.number} avausta</h3>
          <p class="pj-ul-sub"></p>
          <div class="pj-ul-link"></div>
          <p class="pj-ul-demo">Demotila: viestissä on geneeriset nimet ja osoitteet. Älä lähetä sitä oikeasti.</p>
          <label for="pj-ul-reason">Syy (valinnainen)</label>
          <textarea id="pj-ul-reason" placeholder="esim. Unohdin kirjata asiakaspalaverin tiistaille"></textarea>
          <label>Viesti</label>
          <div class="pj-ul-msg">
            <pre class="pj-ul-preview"></pre>
            <button type="button" class="pj-ul-copy" title="Kopioi viesti leikepöydälle">📋 Kopioi</button>
          </div>
          <div class="pj-ul-err"></div>
          <div class="pj-ul-actions">
            <button type="button" class="pj-ul-cancel">Peruuta</button>
            <button type="button" class="pj-ul-app" title="Kopioi viestin leikepöydälle ja avaa keskustelun Slack-sovelluksessa; liitä Cmd/Ctrl+V">Avaa sovelluksessa</button>
            <button type="button" class="pj-ul-go" title="Avaa keskustelun Slackissä selaimessa, viesti valmiina viestikentässä">Avaa selaimessa</button>
          </div>
        </div>`;
      document.body.appendChild(back);
      const $ = (s) => back.querySelector(s);
      $('.pj-ul-sub').textContent = sup
        ? `Esimies Agiledayssa: ${sup.name} · viikko ${week.range}`
        : `Agiledayssa ei ole esimiestä · viikko ${week.range}`;
      if (!demo) $('.pj-ul-demo').remove();
      const reason = $('#pj-ul-reason');
      const preview = $('.pj-ul-preview');
      const go = $('.pj-ul-go');
      const goApp = $('.pj-ul-app');
      const err = $('.pj-ul-err');

      function renderLink() {
        const box = $('.pj-ul-link');
        if (editing) {
          box.innerHTML = `
            <label for="pj-ul-url">Esimiehen yksityisviestin osoite Slackissä</label>
            <input id="pj-ul-url" type="url" placeholder="https://app.slack.com/client/T…/D…">
            <div class="pj-ul-help">Kerran: avaa Slack selaimessa (app.slack.com), avaa yksityisviesti
              ${sup ? 'esimiehellesi' : 'vastaanottajalle'} ja kopioi osoiteriviltä osoite tähän.
              Se tallentuu tähän selaimeen.</div>`;
          const url = $('#pj-ul-url');
          url.value = demo ? '' : links[supId] || '';
          url.addEventListener('input', update);
        } else {
          box.innerHTML = '<span>Slack-keskustelu tallennettu.</span>'
            + '<button type="button" class="pj-ul-change">Vaihda osoite</button>';
          $('.pj-ul-change').addEventListener('click', () => { editing = true; renderLink(); update(); });
        }
      }

      function currentUrl() {
        return editing ? ($('#pj-ul-url')?.value.trim() || '') : links[supId];
      }

      function update() {
        preview.textContent = message(sup, week, reason.value);
        const url = currentUrl();
        const ok = SLACK_URL.test(url);
        go.disabled = !ok;
        goApp.disabled = !ok;
        err.textContent = url && !ok ? 'Osoitteen pitää olla Slackin keskustelun osoite (app.slack.com/client/T…/D…).' : '';
      }

      function close() {
        back.remove();
        document.removeEventListener('keydown', onKey, true);
      }
      function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }

      reason.addEventListener('input', update);
      const copyBtn = $('.pj-ul-copy');
      copyBtn.addEventListener('click', async () => {
        let ok = true;
        try { await navigator.clipboard.writeText(message(sup, week, reason.value)); } catch { ok = false; }
        copyBtn.textContent = ok ? '✓ Kopioitu' : 'Ei onnistunut';
        setTimeout(() => { copyBtn.textContent = '📋 Kopioi'; }, 2000);
      });
      $('.pj-ul-cancel').addEventListener('click', close);
      back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
      document.addEventListener('keydown', onKey, true);
      async function send(inApp) {
        const url = currentUrl();
        if (!SLACK_URL.test(url)) return;
        if (editing) { links[supId] = url; save(links); }
        const text = message(sup, week, reason.value);
        let copied = true;
        try { await navigator.clipboard.writeText(text); } catch { copied = false; }
        close();
        if (inApp) {
          // Selain antaa slack://-linkin sovellukselle (ensimmäisellä kerralla se kysyy luvan).
          location.href = appLink(url);
          toast(copied
            ? 'Slack-sovellus avautuu. Viesti on leikepöydällä: liitä (Cmd/Ctrl+V), tarkista ja lähetä.'
            : 'Leikepöydälle kopiointi ei onnistunut; käytä selainversiota.');
        } else {
          const base = url.replace(/#.*$/, '');
          window.open(`${base}#${HASH_KEY}=${encodeURIComponent(text)}`, 'pj-slack');
          toast('Slack avautuu ja viesti kirjoitetaan viestikenttään. Tarkista ja lähetä.');
        }
        log('avattu', inApp ? 'sovellus' : 'selain', url);
      }
      go.addEventListener('click', health.guard('Slackin avaus', () => send(false)));
      goApp.addEventListener('click', health.guard('Slackin avaus sovelluksessa', () => send(true)));

      renderLink();
      update();
      (editing ? $('#pj-ul-url') : reason).focus();
    }

    // ---- Päivitys ----

    // "Week frozen" näkyy vain lukitulla viikolla, joten napin paikkaan riittää
    // kevyt DOM-haku; Reactin tila tarkistetaan terveystarkistuksessa.
    function run() {
      const box = notice();
      const existing = document.querySelector(`.${BTN_CLS}`);
      if (!box) { existing?.remove(); return; }
      if (existing && box.contains(existing)) return;
      existing?.remove();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = BTN_CLS;
      btn.textContent = 'Pyydä avausta Slackissä';
      btn.title = 'Kopioi esimiehelle osoitetun avauspyynnön ja avaa yksityisviestin Slackissä';
      btn.addEventListener('click', health.guard('avauspyyntö', openDialog));
      box.appendChild(btn);
    }

    let timer = null;
    const safeRun = health.guard('päivitys', run);
    const schedule = () => { clearTimeout(timer); timer = setTimeout(safeRun, 200); };
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    safeRun();
  }
})();
