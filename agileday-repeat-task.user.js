// ==UserScript==
// @name         Agileday: uudelle riville edellisen rivin task
// @namespace    alfameCom.agileday-tampermonkey-scripts
// @version      0.1.6
// @description  Time reporting: Add task -napilla lisätty rivi saa valmiiksi saman taskin kuin sen yläpuolinen rivi
// @match        https://*.agileday.io/*
// @grant        none
// @require      https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/lib/pj-health.js
// @updateURL    https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-repeat-task.user.js
// @downloadURL  https://raw.githubusercontent.com/alfameCom/agileday-tampermonkey-scripts/main/agileday-repeat-task.user.js
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const PROJECT = 'tr[data-testid="project-row"]';
  const ROW = 'tr[data-testid="task-row"]';
  const PICKER = '[data-testid^="task-autocomplete-"]';
  const NEW_ROW_MS = 3000; // näin kauan odotetaan uutta riviä Add taskin jälkeen
  const OPTIONS_MS = 3000; // ja vaihtoehtoja taskivalikkoon
  const DEBUG = false;
  const log = (...a) => { if (DEBUG) console.log('[pj-repeat-task]', ...a); };

  const health = pjHealth('agileday-repeat-task', {
    checks: {
      'taskin nimi taskiriveillä (valikko [data-testid^="task-autocomplete-"] tai teksti)': () =>
        pjHealth.tableHasInputs() ? [...document.querySelectorAll(ROW)].some((tr) => taskNameOf(tr)) : null,
    },
  });

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, ms) {
    const end = Date.now() + ms;
    for (;;) {
      const v = fn();
      if (v || Date.now() > end) return v;
      await sleep(50);
    }
  }

  const pickerInput = (tr) => tr.querySelector(`${PICKER} input`);

  // Agileday näyttää lähetettyjen rivien taskin pelkkänä tekstinä ilman
  // valikkoa; silloin nimi on rivin ensimmäisen solun teksti. Demotilassa
  // agileday-demo-mode jättää oikean nimen attribuuttiin data-pj-task-orig.
  function taskNameOf(tr) {
    const v = tr.querySelector(`${PICKER} input`)?.value.trim();
    if (v) return v;
    const cell = tr.cells[0];
    if (!cell || cell.querySelector(PICKER)) return '';
    return (cell.getAttribute('data-pj-task-orig') || cell.textContent).replace(/\u200b/g, '').trim();
  }
  // Uusi rivi on aina tyhjä. Jos Agileday piirtää olemassa olevan rivin
  // uudelleen, sen tunteja sisältävää riviä ei saa tulkita uudeksi.
  const isEmpty = (tr) => [...tr.querySelectorAll('input[data-testid^="input-"]')]
    .every((i) => !i.value.trim());
  const taskName = (tr) => taskNameOf(tr);

  // Projektin taskirivit: projektirivin jälkeiset sisarrivit seuraavaan projektiriviin asti.
  function projectRows(pr) {
    const rows = [];
    for (let tr = pr.nextElementSibling; tr && !tr.matches(PROJECT); tr = tr.nextElementSibling) {
      if (tr.matches(ROW)) rows.push(tr);
    }
    return rows;
  }

  function setNativeValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // MUI Autocompleten vaihtoehdot: valikon id on kentän aria-controls-attribuutissa.
  function options(input) {
    const id = input.getAttribute('aria-controls');
    const list = (id && document.getElementById(id)) || document.querySelector('[role="listbox"]');
    return list ? [...list.querySelectorAll('[role="option"]')] : [];
  }

  function matchOption(input, name) {
    const opts = options(input);
    const norm = (el) => el.textContent.replace(/\s+/g, ' ').trim();
    const exact = opts.filter((o) => norm(o) === name);
    if (exact.length) return exact[0];
    // Vaihtoehdossa voi olla nimen lisäksi muuta tekstiä; kelpaa vain yksiselitteinen osuma.
    const partial = opts.filter((o) => norm(o).includes(name));
    return partial.length === 1 ? partial[0] : null;
  }

  // Escape sulkee valikon ja blur palauttaa kentän tekstiksi valitun taskin
  // (MUI:n clearOnBlur); valintaa itseään ei muuteta.
  function cancel(input) {
    if (!input.isConnected) return;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    input.blur();
  }

  async function fill(tr, name) {
    const input = pickerInput(tr);
    if (!input || input.disabled || input.readOnly) return;
    // Agileday valitsee uudelle riville jonkin taskin itse; vaihdetaan vain, jos se on eri.
    if (input.value.trim() === name) { log('task on jo oikea', name); return; }
    log('vaihdetaan', JSON.stringify(input.value), '→', name);
    input.focus();
    setNativeValue(input, name);
    const opt = await waitFor(() => input.isConnected && matchOption(input, name), OPTIONS_MS);
    if (!opt) {
      cancel(input);
      health.report('option', `taskia "${name}" ei löytynyt uuden rivin taskivalikosta ([role="option"])`);
      return;
    }
    opt.click();
    const ok = await waitFor(() => input.isConnected && input.value.trim() === name, 1000);
    if (input.isConnected && document.activeElement === input) input.blur();
    if (ok) {
      health.clear('option');
      log('valittu', name);
    } else {
      health.report('option', `taskin "${name}" valinta uudelle riville ei tarttunut`);
    }
  }

  async function afterAddTask(pr) {
    const before = new Set(projectRows(pr));
    const lastNamed = [...before].reverse().find((tr) => taskName(tr));
    if (!lastNamed) { log('projektissa ei ole taskia, josta kopioida'); return; }
    const fallback = taskName(lastNamed);

    const tr = await waitFor(() => pr.isConnected
      && projectRows(pr).find((r) => !before.has(r) && pickerInput(r) && isEmpty(r)), NEW_ROW_MS);
    if (!tr) { log('uutta riviä ei tullut'); return; }
    // Annetaan Agiledayn ensin asettaa oma oletustaskinsa, ettei se kirjoita valintamme yli.
    await sleep(300);
    if (!tr.isConnected || !isEmpty(tr)) { log('uusi rivi katosi tai siinä on tunteja'); return; }

    // Lähin yläpuolinen rivi, jolla on task; jos uusi rivi on ylimpänä, projektin viimeinen.
    let name = '';
    for (let p = tr.previousElementSibling; p && !p.matches(PROJECT); p = p.previousElementSibling) {
      if (p.matches(ROW) && (name = taskName(p))) break;
    }
    await fill(tr, name || fallback);
  }

  const safeAfterAddTask = health.guard('uuden rivin täyttö', afterAddTask);

  // Napin tekstissä voi olla ikonin tekstiä nimen lisäksi, joten riittää, että
  // "add task" löytyy siitä.
  const isAddTask = (btn) => /\badd task\b/i.test(btn.textContent.replace(/\s+/g, ' '));

  document.addEventListener('click', health.guard('Add task', (e) => {
    const btn = e.target.closest?.('button');
    const pr = btn?.closest(PROJECT);
    if (!pr || !isAddTask(btn)) return;
    // agileday-lock-unplanned estää Add taskin UNPLANNED-projekteissa; silloin ei tehdä mitään.
    if (btn.classList.contains('pj-unplanned-addtask')) { log('Add task on lukittu'); return; }
    // agileday-merge-task-rows lisää rivin itse ja valitsee sille taskin.
    if (document.body.classList.contains('pj-merge-saving')) { log('merge-task-rows tallentaa'); return; }
    log('Add task klikattu');
    // Annetaan Agiledayn käsitellä klikkaus ensin.
    setTimeout(() => safeAfterAddTask(pr), 0);
  }), true);

  log('käynnissä');
})();
