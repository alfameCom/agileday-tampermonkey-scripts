// ==UserScript==
// @name         Agileday: palautenappi
// @namespace    alfameCom.agileday-tampermonkey-scripts
// @version      0.1.0
// @description  Sivun oikeaan reunaan Palaute-nappi, joka avaa GitHubiin uuden issuen valmiiksi täytettynä: skriptit ja versiot, terveystarkistuksen ilmoitukset, sivu, selain ja Tampermonkey.
// @match        https://*.agileday.io/*
// @grant        none
// @updateURL    https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-feedback.user.js
// @downloadURL  https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-feedback.user.js
// @run-at       document-idle
// ==/UserScript==

// Issue on julkinen, joten mukaan otetaan vain yleiset tiedot: ei osoitteen
// organisaatiota, ei sivun sisältöä eikä ajonaikaisten virheiden viestejä
// (niissä voi olla nimiä). Käyttäjä näkee liitettävät tiedot ennen lähetystä.

(function () {
  'use strict';

  const REPO = 'https://github.com/alfameCom/agileday-tampermonkey-scripts';
  const ID = 'pj-feedback';
  const DEBUG = false;

  try { (window.pjScripts ||= {})['agileday-feedback'] = GM_info?.script?.version || '?'; } catch { /* ei rekisteriä */ }

  const TYPES = [
    { key: 'bug', label: 'Vika', prefix: '[Bug]' },
    { key: 'idea', label: 'Toive', prefix: '[Idea]' },
    { key: 'other', label: 'Muu', prefix: '' },
  ];

  // ---- Tekniset tiedot ----

  function pageName() {
    const path = location.pathname.replace(/^\/[a-z]{2}-[A-Z]{2}(?=\/)/, '');
    const tab = new URLSearchParams(location.search).get('tab');
    if (/^\/hours\/?$/.test(path)) {
      if (tab === 'hoursActuals') return 'Time reporting / My hours';
      if (!tab || tab === 'timecard') return 'Time reporting / Time card';
      return `Time reporting / ${tab}`;
    }
    return path || '/';
  }

  function browser() {
    const ua = navigator.userAgent;
    const pick = (re, name) => { const m = re.exec(ua); return m ? `${name} ${m[1]}` : null; };
    const name = pick(/Edg\/([\d.]+)/, 'Edge') || pick(/OPR\/([\d.]+)/, 'Opera')
      || pick(/Firefox\/([\d.]+)/, 'Firefox') || pick(/Chrome\/([\d.]+)/, 'Chrome')
      || pick(/Version\/([\d.]+).*Safari/, 'Safari') || 'tuntematon selain';
    const os = /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS'
      : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
    return os ? `${name}, ${os}` : name;
  }

  function manager() {
    try {
      if (typeof GM_info !== 'undefined') return `${GM_info.scriptHandler || 'userscript manager'} ${GM_info.version || ''}`.trim();
    } catch { /* ei GM_infoa */ }
    return 'tuntematon';
  }

  // Terveystarkistuksen ilmoitukset: "ei löydä: …" sellaisenaan (valitsimia),
  // ajonaikaisista virheistä vain kohta, ei viestiä.
  function healthLines() {
    return [...document.querySelectorAll('#pj-health li')].map((li) => {
      const t = li.textContent.replace(/\s+/g, ' ').trim();
      const m = /^(\S+?)\s*:\s*virhe kohdassa ([^:]+):/.exec(t);
      return m ? `${m[1]}: virhe kohdassa ${m[2]}` : t;
    });
  }

  function techInfo() {
    const scripts = Object.entries(window.pjScripts || {}).sort(([a], [b]) => a.localeCompare(b));
    const health = healthLines();
    return [
      '### Ympäristö',
      `- Sivu: ${pageName()}`,
      `- Selain: ${browser()}`,
      `- Skriptien hallinta: ${manager()}`,
      `- Demotila: ${document.documentElement.hasAttribute('data-pj-demo') ? 'päällä' : 'pois'}`,
      '',
      '### Asennetut skriptit',
      ...(scripts.length ? scripts.map(([n, v]) => `- \`${n}\` ${v}`) : ['- (ei tietoa)']),
      '',
      '### Terveystarkistus',
      ...(health.length ? health.map((h) => `- ${h}`) : ['- ei ilmoituksia']),
    ].join('\n');
  }

  function issueUrl(type, title, text, withInfo) {
    const t = TYPES.find((x) => x.key === type) || TYPES[2];
    const body = [
      text.trim() || '_(ei kuvausta)_',
      ...(withInfo ? ['', '---', '', techInfo()] : []),
      '',
      '<sub>Lähetetty agileday-feedback-skriptillä.</sub>',
    ].join('\n');
    const q = new URLSearchParams({ title: `${t.prefix} ${title.trim()}`.trim(), body });
    return `${REPO}/issues/new?${q}`;
  }

  // ---- Näkymä ----

  const style = document.createElement('style');
  style.textContent = `
    #${ID}-tab { position: fixed; right: 0; top: 50%; z-index: 2147483640;
      transform: translateY(-50%) rotate(180deg); writing-mode: vertical-rl;
      padding: 10px 5px; border: 1px solid #c7d2fe; border-left: 0; border-radius: 0 6px 6px 0;
      background: #eef2ff; color: #3730a3; font: 600 12px/1 system-ui, sans-serif;
      letter-spacing: .5px; cursor: pointer; opacity: .65; }
    #${ID}-tab:hover, #${ID}-tab:focus-visible { opacity: 1; }
    @media print { #${ID}-tab, #${ID} { display: none !important; } }
    #${ID} { position: fixed; right: 36px; top: 50%; transform: translateY(-50%); z-index: 2147483641;
      width: min(440px, calc(100vw - 60px)); max-height: 85vh; overflow: auto;
      background: #fff; color: #1f2937; border: 1px solid #c7d2fe; border-radius: 10px;
      box-shadow: 0 10px 30px rgba(0,0,0,.18); padding: 14px 16px;
      font: 13px/1.45 system-ui, sans-serif; }
    #${ID} h3 { margin: 0 0 8px; font-size: 15px; }
    #${ID} .pj-fb-types { display: flex; gap: 6px; margin-bottom: 8px; }
    #${ID} .pj-fb-types label { border: 1px solid #cbd5e1; border-radius: 999px; padding: 2px 10px; cursor: pointer; }
    #${ID} .pj-fb-types input { display: none; }
    #${ID} .pj-fb-types label:has(input:checked) { background: #4f46e5; border-color: #4f46e5; color: #fff; }
    #${ID} input[type="text"], #${ID} textarea { width: 100%; box-sizing: border-box; font: inherit;
      border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; margin-bottom: 8px; }
    #${ID} textarea { min-height: 110px; resize: vertical; }
    #${ID} details { margin: 4px 0 8px; }
    #${ID} pre { white-space: pre-wrap; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
      padding: 6px 8px; font: 11px/1.4 ui-monospace, monospace; max-height: 200px; overflow: auto; }
    #${ID} .pj-fb-note { color: #92400e; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 6px;
      padding: 6px 8px; font-size: 12px; margin-bottom: 10px; }
    #${ID} .pj-fb-actions { display: flex; justify-content: flex-end; gap: 8px; }
    #${ID} .pj-fb-actions button { font: inherit; padding: 5px 12px; border-radius: 6px; cursor: pointer;
      border: 1px solid #94a3b8; background: #fff; }
    #${ID} .pj-fb-actions button.pj-fb-go { background: #4f46e5; border-color: #4f46e5; color: #fff; }
    #${ID} .pj-fb-actions button:disabled { opacity: .5; cursor: default; }
  `;
  document.head.appendChild(style);

  const tab = document.createElement('button');
  tab.type = 'button';
  tab.id = `${ID}-tab`;
  tab.textContent = 'Palaute';
  tab.title = 'Palautetta Agileday-skripteistä (avaa GitHubin issuen)';
  document.body.appendChild(tab);

  let panel = null;
  const draft = { type: 'bug', title: '', text: '', withInfo: true };

  function close() {
    panel?.remove();
    panel = null;
    document.removeEventListener('keydown', onKey, true);
    tab.focus();
  }
  function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }

  function open() {
    if (panel) { close(); return; }
    panel = document.createElement('div');
    panel.id = ID;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Palaute');
    panel.innerHTML = `
      <h3>Palaute Agileday-skripteistä</h3>
      <div class="pj-fb-types">${TYPES.map((t) =>
        `<label><input type="radio" name="pj-fb-type" value="${t.key}">${t.label}</label>`).join('')}</div>
      <input type="text" class="pj-fb-title" placeholder="Otsikko, esim. Laajenna kaikki ei avaa ryhmiä">
      <textarea class="pj-fb-text" placeholder="Mitä teit, mitä tapahtui ja mitä odotit? Tai mitä toivoisit?"></textarea>
      <label><input type="checkbox" class="pj-fb-info"> Liitä tekniset tiedot</label>
      <details><summary>Näytä liitettävät tiedot</summary><pre class="pj-fb-preview"></pre></details>
      <div class="pj-fb-note">Palaute avautuu GitHubiin uutena issuena, jonka tarkistat ja lähetät
        siellä (tarvitset GitHub-tunnuksen). <b>Issue on julkinen:</b> älä kirjoita asiakkaiden,
        projektien tai henkilöiden nimiä. Kuvakaappaukset demotilassa (Ctrl+Alt+D).</div>
      <div class="pj-fb-actions">
        <button type="button" class="pj-fb-cancel">Peruuta</button>
        <button type="button" class="pj-fb-go">Avaa GitHubissa</button>
      </div>`;
    document.body.appendChild(panel);

    const $ = (sel) => panel.querySelector(sel);
    const title = $('.pj-fb-title');
    const text = $('.pj-fb-text');
    const info = $('.pj-fb-info');
    const go = $('.pj-fb-go');
    panel.querySelector(`input[value="${draft.type}"]`).checked = true;
    title.value = draft.title;
    text.value = draft.text;
    info.checked = draft.withInfo;
    $('.pj-fb-preview').textContent = techInfo();

    const sync = () => {
      draft.type = panel.querySelector('input[name="pj-fb-type"]:checked')?.value || 'other';
      draft.title = title.value;
      draft.text = text.value;
      draft.withInfo = info.checked;
      go.disabled = !draft.title.trim();
    };
    panel.addEventListener('input', sync);
    panel.addEventListener('change', sync);
    sync();

    $('.pj-fb-cancel').addEventListener('click', close);
    go.addEventListener('click', () => {
      const url = issueUrl(draft.type, draft.title, draft.text, draft.withInfo);
      if (DEBUG) console.log('[pj-feedback]', url.length, url);
      window.open(url, '_blank', 'noopener');
      draft.title = '';
      draft.text = '';
      close();
    });
    document.addEventListener('keydown', onKey, true);
    title.focus();
  }

  tab.addEventListener('click', open);
})();
