/* =====================================================================
   SENTINEL//EVENTS — application logic
   Vanilla JS, no dependencies. Sections:
     1. Helpers (escaping, dates, storage)
     2. State
     3. Directory (search + filters + cards + details dialog)
     4. Event form (add / edit / delete)
     5. Planner (list + month grid + reminders)
     6. Checklists
     7. Stats, demo data, event wiring
   ===================================================================== */
(function () {
  'use strict';

  const { FAMILIES, CHECKLIST_GROUPS, DEFAULT_CHECKLIST, EVENT_TYPES } = window.CYBER_EVENT_DATA;
  const STORAGE_KEY = 'sentinel-events.v1';
  const FORMAT_LABELS = { 'in-person': 'In-person', virtual: 'Virtual', hybrid: 'Hybrid' };
  const ALL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const typeById = new Map(EVENT_TYPES.map((t) => [t.id, t]));
  const familyById = new Map(FAMILIES.map((f) => [f.id, f]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ *
   * 1. Helpers
   * ------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Escape user/data text before putting it into an HTML template string. */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  let seq = 0;
  const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

  // Dates are stored as local "YYYY-MM-DD" strings, which also sort correctly as text.
  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const todayISO = () => toISO(new Date());
  const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
  /** Whole days from ISO date a to ISO date b (rounded, so DST shifts don't matter). */
  const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
  const fmtDate = (iso, opts) => parseISO(iso).toLocaleDateString(undefined, opts);
  const fmtTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };
  const relativeDay = (iso) => {
    const d = daysBetween(todayISO(), iso);
    if (d === 0) return 'Today';
    if (d === 1) return 'Tomorrow';
    if (d === -1) return 'Yesterday';
    return d > 1 ? `In ${d} days` : `${-d} days ago`;
  };

  const levelLabel = (levels) => (levels.length === ALL_LEVELS.length ? 'All levels' : levels.join(' – '));
  const accentFor = (typeId) => {
    const t = typeById.get(typeId);
    return (t && familyById.get(t.family).accent) || '#00e5ff';
  };

  function loadEvents() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch (_) {
      return [];
    }
  }
  function saveEvents() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events));
    } catch (_) {
      toast('Could not save — browser storage may be full or disabled.');
    }
  }

  function toast(message) {
    const region = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  /* ------------------------------------------------------------------ *
   * 2. State
   * ------------------------------------------------------------------ */
  const state = {
    filters: { q: '', family: 'all', format: 'all', level: 'all' },
    view: 'list',                       // 'list' | 'month'
    month: firstOfMonth(new Date()),    // month shown in the grid
    selectedDay: null,                  // ISO date picked in the grid
    focusDay: null,                     // ISO date holding the grid's roving tabindex
    events: loadEvents(),
    openChecklists: new Set()           // which checklist cards are expanded
  };

  const getEvent = (id) => state.events.find((e) => e.id === id);
  const sortedEvents = () => state.events.slice().sort((a, b) =>
    (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

  /** Build a fresh checklist for an event from the defaults + its type's extra items. */
  function buildChecklist(type, format) {
    const items = [];
    CHECKLIST_GROUPS.forEach((g) => {
      const defaults = (DEFAULT_CHECKLIST[g.id] || [])
        .filter((it) => typeof it === 'string' || !it.formats || it.formats.includes(format))
        .map((it) => (typeof it === 'string' ? it : it.text));
      const extras = (type && type.prep && type.prep[g.id]) || [];
      defaults.concat(extras).forEach((text) => items.push({ id: uid(), group: g.id, text, done: false }));
    });
    return items;
  }

  function progressOf(ev) {
    const total = ev.checklist.length;
    const done = ev.checklist.filter((i) => i.done).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  /* ------------------------------------------------------------------ *
   * 3. Directory
   * ------------------------------------------------------------------ */
  function renderFamilyChips() {
    const chips = [{ id: 'all', name: 'All categories', accent: '#00e5ff' }].concat(FAMILIES);
    $('#family-chips').innerHTML = chips.map((f) => `
      <button type="button" class="chip" style="--c:${f.accent}" data-action="family" data-family="${f.id}"
        aria-pressed="${state.filters.family === f.id}">
        <span class="dot" aria-hidden="true"></span>${esc(f.name)}
      </button>`).join('');
  }

  function typeMatches(t) {
    const f = state.filters;
    if (f.family !== 'all' && t.family !== f.family) return false;
    if (f.format !== 'all' && !t.formats.includes(f.format)) return false;
    if (f.level !== 'all' && !t.levels.includes(f.level)) return false;
    if (f.q) {
      const haystack = [t.name, t.code, t.summary, t.description, t.audience, t.duration,
        familyById.get(t.family).name, levelLabel(t.levels)]
        .concat(t.activities, t.formats.map((x) => FORMAT_LABELS[x])).join(' ').toLowerCase();
      // Every word typed must appear somewhere.
      return f.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => haystack.includes(w));
    }
    return true;
  }

  function typeCard(t, i) {
    const fam = familyById.get(t.family);
    return `
      <article class="type-card" style="--accent:${fam.accent};animation-delay:${Math.min(i, 12) * 35}ms" aria-labelledby="type-${t.id}">
        <div class="card-top">
          <span class="code-badge" aria-hidden="true">${esc(t.code)}</span>
          <span class="family-tag">${esc(fam.name)}</span>
        </div>
        <h3 id="type-${t.id}">${esc(t.name)}</h3>
        <p class="summary">${esc(t.summary)}</p>
        <dl class="meta">
          <div class="wide"><dt>Format</dt><dd class="tags">${t.formats.map((f) => `<span class="tag">${FORMAT_LABELS[f]}</span>`).join('')}</dd></div>
          <div><dt>Skill level</dt><dd>${esc(levelLabel(t.levels))}</dd></div>
          <div><dt>Duration</dt><dd>${esc(t.duration)}</dd></div>
          <div class="wide"><dt>Audience</dt><dd>${esc(t.audience)}</dd></div>
        </dl>
        <div class="card-actions">
          <button type="button" class="btn btn-ghost btn-small" data-action="details" data-type="${t.id}" aria-label="Details: ${esc(t.name)}">Details</button>
          <button type="button" class="btn btn-primary btn-small" data-action="plan" data-type="${t.id}" aria-label="Plan a ${esc(t.name)} event">+ Plan</button>
        </div>
      </article>`;
  }

  function renderDirectory() {
    const results = EVENT_TYPES.filter(typeMatches);
    $('#result-count').textContent =
      `Showing ${results.length} of ${EVENT_TYPES.length} event types`;
    $('#type-grid').innerHTML = results.length
      ? results.map(typeCard).join('')
      : `<div class="empty" style="grid-column:1/-1">
           <h3>No event types match</h3>
           <p>Try a different search term or clear the filters.</p>
           <button type="button" class="btn btn-ghost" data-action="reset-filters">Reset filters</button>
         </div>`;
    $$('#family-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.family === state.filters.family)));
  }

  function openTypeDetails(typeId) {
    const t = typeById.get(typeId);
    if (!t) return;
    const fam = familyById.get(t.family);
    const prep = CHECKLIST_GROUPS.flatMap((g) => (t.prep && t.prep[g.id]) || []);
    const body = $('#type-dialog-body');
    body.parentElement.style.setProperty('--accent', fam.accent);
    body.innerHTML = `
      <p class="section-kicker">${esc(t.code)} · ${esc(fam.name)}</p>
      <h2 id="type-dialog-title">${esc(t.name)}</h2>
      <p class="desc">${esc(t.description)}</p>
      <dl class="meta">
        <div class="wide"><dt>Format</dt><dd class="tags">${t.formats.map((f) => `<span class="tag">${FORMAT_LABELS[f]}</span>`).join('')}</dd></div>
        <div><dt>Skill level</dt><dd>${esc(levelLabel(t.levels))}</dd></div>
        <div><dt>Typical duration</dt><dd>${esc(t.duration)}</dd></div>
      </dl>
      <h3>Who it's for</h3>
      <p class="desc">${esc(t.audience)}</p>
      <h3>What participants do</h3>
      <ul>${t.activities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
      ${prep.length ? `<h3>Prep highlights</h3><ul>${prep.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      <div class="dialog-actions">
        <span class="spacer"></span>
        <button type="button" class="btn btn-ghost" data-action="close-dialog">Close</button>
        <button type="button" class="btn btn-primary" data-action="plan" data-type="${t.id}">+ Add to my planner</button>
      </div>`;
    openDialog($('#type-dialog'));
  }

  /* ------------------------------------------------------------------ *
   * Dialog helpers — native <dialog> gives us focus trapping and Esc;
   * we add focus restoration to the control that opened it.
   * ------------------------------------------------------------------ */
  let restoreFocus = null; // { el, selector }

  function openDialog(dlg) {
    const open = $('dialog[open]');
    if (open && open !== dlg) {
      open.close(); // keep the original opener as the restore target
    } else if (!open) {
      const el = document.activeElement;
      // Re-renders replace DOM nodes, so also remember a selector to find the "same" control later.
      const sel = el && el.dataset && el.dataset.action
        ? `[data-action="${el.dataset.action}"]` +
          (el.dataset.id ? `[data-id="${el.dataset.id}"]` : '') +
          (el.dataset.type ? `[data-type="${el.dataset.type}"]` : '')
        : null;
      restoreFocus = { el, selector: sel };
    }
    dlg.showModal();
  }

  function onDialogClose() {
    if ($('dialog[open]') || !restoreFocus) return; // another dialog took over
    let target = restoreFocus.el;
    if (!target || !target.isConnected) target = restoreFocus.selector && $(restoreFocus.selector);
    if (!target) { target = $('#planner-title'); target.setAttribute('tabindex', '-1'); }
    target.focus({ preventScroll: false });
    restoreFocus = null;
  }

  /* ------------------------------------------------------------------ *
   * 4. Event form
   * ------------------------------------------------------------------ */
  const form = $('#event-form');
  const f = {
    id: $('#ev-id'), title: $('#ev-title'), type: $('#ev-type'), format: $('#ev-format'),
    date: $('#ev-date'), time: $('#ev-time'), location: $('#ev-location'),
    remind: $('#ev-remind'), notes: $('#ev-notes')
  };

  function fillTypeSelect() {
    f.type.innerHTML = FAMILIES.map((fam) => `
      <optgroup label="${esc(fam.name)}">
        ${EVENT_TYPES.filter((t) => t.family === fam.id).map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}
      </optgroup>`).join('');
  }

  /** Only offer formats the selected event type supports. */
  function fillFormatSelect(preferred) {
    const t = typeById.get(f.type.value);
    const formats = t ? t.formats : Object.keys(FORMAT_LABELS);
    f.format.innerHTML = formats.map((x) => `<option value="${x}">${FORMAT_LABELS[x]}</option>`).join('');
    if (preferred && formats.includes(preferred)) f.format.value = preferred;
  }

  function setFieldError(input, show) {
    input.setAttribute('aria-invalid', String(show));
    $('#' + input.getAttribute('aria-describedby')).hidden = !show;
  }

  /** Open the form. Pass { eventId } to edit, or { typeId, date } to prefill a new event. */
  function openEventForm({ eventId, typeId, date } = {}) {
    const ev = eventId && getEvent(eventId);
    form.reset();
    setFieldError(f.title, false);
    setFieldError(f.date, false);

    if (ev) {
      $('#event-dialog-kicker').textContent = 'Edit event';
      $('#event-dialog-title').textContent = 'Update event details';
      f.id.value = ev.id;
      f.title.value = ev.title;
      f.type.value = ev.typeId;
      fillFormatSelect(ev.format);
      f.date.value = ev.date;
      f.time.value = ev.time || '';
      f.location.value = ev.location || '';
      f.remind.value = ev.remind == null ? '' : String(ev.remind);
      f.notes.value = ev.notes || '';
      $('#ev-delete').hidden = false;
    } else {
      const t = typeById.get(typeId) || EVENT_TYPES[0];
      $('#event-dialog-kicker').textContent = 'New event';
      $('#event-dialog-title').textContent = 'Add to my schedule';
      f.id.value = '';
      f.type.value = t.id;
      fillFormatSelect(t.formats[0]);
      f.date.value = date || todayISO();
      f.remind.value = '1';
      $('#ev-delete').hidden = true;
    }
    openDialog($('#event-dialog'));
    f.title.focus();
  }

  function submitEventForm(e) {
    e.preventDefault();
    const title = f.title.value.trim();
    const date = f.date.value;
    setFieldError(f.title, !title);
    setFieldError(f.date, !date);
    if (!title) { f.title.focus(); return; }
    if (!date) { f.date.focus(); return; }

    const fields = {
      title,
      typeId: f.type.value,
      format: f.format.value,
      date,
      time: f.time.value,
      location: f.location.value.trim(),
      remind: f.remind.value === '' ? null : Number(f.remind.value),
      notes: f.notes.value.trim()
    };

    const existing = f.id.value && getEvent(f.id.value);
    if (existing) {
      // If the type changed and nothing has been checked off yet, give it the new type's checklist.
      const typeChanged = existing.typeId !== fields.typeId;
      Object.assign(existing, fields);
      if (typeChanged && !existing.checklist.some((i) => i.done)) {
        existing.checklist = buildChecklist(typeById.get(fields.typeId), fields.format);
      }
      toast(`Updated “${title}”.`);
    } else {
      const ev = Object.assign({ id: uid(), createdAt: Date.now() }, fields);
      ev.checklist = buildChecklist(typeById.get(ev.typeId), ev.format);
      state.events.push(ev);
      // Jump the month grid to the new event so it is visible there too.
      state.month = firstOfMonth(parseISO(date));
      toast(`Added “${title}” to your schedule with a ${ev.checklist.length}-item checklist.`);
    }
    saveEvents();
    renderAll();
    $('#event-dialog').close();
  }

  function deleteEvent(id) {
    const ev = getEvent(id);
    if (!ev) return;
    if (!window.confirm(`Delete “${ev.title}”? Its checklist will be deleted too.`)) return;
    state.events = state.events.filter((e) => e.id !== id);
    state.openChecklists.delete(id);
    saveEvents();
    renderAll();
    $('#event-dialog').close();
    toast(`Deleted “${ev.title}”.`);
  }

  /* ------------------------------------------------------------------ *
   * 5. Planner
   * ------------------------------------------------------------------ */
  /** Render a location as a link only when it's an http(s) URL (blocks javascript: URLs). */
  function locationHTML(loc) {
    if (!loc) return '';
    if (/^https?:\/\/\S+$/i.test(loc)) {
      return `<a href="${esc(loc)}" target="_blank" rel="noopener noreferrer">${esc(loc.replace(/^https?:\/\//i, ''))}</a>`;
    }
    return esc(loc);
  }

  function progressBar(ev) {
    const p = progressOf(ev);
    return `
      <div class="progress">
        <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"
          aria-label="Preparation for ${esc(ev.title)}" aria-valuetext="${p.done} of ${p.total} items done">
          <div class="progress-fill" style="width:${p.pct}%"></div>
        </div>
        <span aria-hidden="true">${p.done}/${p.total} prep</span>
      </div>`;
  }

  function eventRow(ev) {
    const t = typeById.get(ev.typeId);
    const isPast = ev.date < todayISO();
    const fullDate = fmtDate(ev.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return `
      <article class="event-row${isPast ? ' is-past' : ''}" style="--accent:${accentFor(ev.typeId)}" aria-labelledby="row-${ev.id}">
        <div class="date-block" aria-hidden="true">
          <span class="mon">${esc(fmtDate(ev.date, { month: 'short' }))}</span>
          <span class="day">${parseISO(ev.date).getDate()}</span>
          <span class="dow">${esc(fmtDate(ev.date, { weekday: 'short' }))}</span>
        </div>
        <div class="event-main">
          <h4 id="row-${ev.id}">${esc(ev.title)}</h4>
          <div class="event-sub">
            ${t ? `<span class="code-badge" title="${esc(t.name)}">${esc(t.code)}</span>` : ''}
            <span><span class="visually-hidden">Date: </span>${esc(fullDate)}${ev.time ? ' · ' + esc(fmtTime(ev.time)) : ''}</span>
            <span>${esc(relativeDay(ev.date))}</span>
            <span>${esc(FORMAT_LABELS[ev.format] || '')}</span>
            ${ev.location ? `<span><span class="visually-hidden">Location: </span>${locationHTML(ev.location)}</span>` : ''}
          </div>
          ${ev.notes ? `<p class="event-notes"><span class="visually-hidden">Reminder notes: </span>${esc(ev.notes)}</p>` : ''}
          ${progressBar(ev)}
        </div>
        <div class="event-actions">
          <button type="button" class="btn btn-ghost btn-small" data-action="edit" data-id="${ev.id}" aria-label="Edit ${esc(ev.title)}">Edit</button>
          <button type="button" class="btn btn-ghost btn-small" data-action="goto-checklist" data-id="${ev.id}" aria-label="Open checklist for ${esc(ev.title)}">Checklist</button>
        </div>
      </article>`;
  }

  const emptyPlannerHTML = `
    <div class="empty">
      <h3>No events planned yet</h3>
      <p>Pick an event type from the directory, add your own, or load a few placeholder events to explore.</p>
      <a class="btn btn-ghost" href="#directory">Browse directory</a>
      <button type="button" class="btn btn-ghost" data-action="new-event">+ New event</button>
      <button type="button" class="btn btn-primary" data-action="load-demo">Load demo events</button>
    </div>`;

  function renderReminders() {
    const today = todayISO();
    const due = sortedEvents().filter((ev) => {
      if (ev.remind == null) return false;
      const d = daysBetween(today, ev.date);
      return d >= 0 && d <= ev.remind;
    });
    $('#reminders').innerHTML = due.length ? `
      <h3>Reminders</h3>
      <ul>${due.map((ev) => `
        <li>
          <strong>${esc(ev.title)}</strong>
          <span class="when">${esc(relativeDay(ev.date))}${ev.time ? ' · ' + esc(fmtTime(ev.time)) : ''}</span>
          ${ev.notes ? `<span class="note">${esc(ev.notes)}</span>` : ''}
        </li>`).join('')}
      </ul>` : '';
  }

  function renderList() {
    const today = todayISO();
    const all = sortedEvents();
    const upcoming = all.filter((e) => e.date >= today);
    const past = all.filter((e) => e.date < today).reverse(); // most recent first
    if (!all.length) { $('#planner-list').innerHTML = emptyPlannerHTML; return; }
    $('#planner-list').innerHTML =
      `<h3 class="list-heading">Upcoming (${upcoming.length})</h3>` +
      (upcoming.length ? upcoming.map(eventRow).join('') : '<p class="result-count">Nothing upcoming — add an event!</p>') +
      (past.length ? `<h3 class="list-heading">Past (${past.length})</h3>` + past.map(eventRow).join('') : '');
  }

  function renderMonth() {
    const m = state.month;
    const monthLabel = m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    $('#month-label').textContent = monthLabel;

    // Events by date for quick lookup.
    const byDate = {};
    sortedEvents().forEach((ev) => { (byDate[ev.date] = byDate[ev.date] || []).push(ev); });

    // Grid starts on the Sunday on/before the 1st and always shows 6 weeks.
    const start = new Date(m.getFullYear(), m.getMonth(), 1 - m.getDay());
    const today = todayISO();
    const inMonth = (iso) => parseISO(iso).getMonth() === m.getMonth() && parseISO(iso).getFullYear() === m.getFullYear();

    // Roving tabindex: exactly one day button is tabbable; arrow keys move between days.
    if (!state.focusDay || !inMonth(state.focusDay)) {
      state.focusDay = (state.selectedDay && inMonth(state.selectedDay)) ? state.selectedDay
        : inMonth(today) ? today : toISO(m);
    }

    const head = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i);
      return `<th scope="col" abbr="${esc(d.toLocaleDateString(undefined, { weekday: 'long' }))}">${esc(d.toLocaleDateString(undefined, { weekday: 'short' }))}</th>`;
    }).join('');

    let rows = '';
    for (let w = 0; w < 6; w++) {
      rows += '<tr>';
      for (let i = 0; i < 7; i++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + i);
        const iso = toISO(d);
        const evs = byDate[iso] || [];
        const cls = ['day-cell', inMonth(iso) ? '' : 'is-outside', iso === today ? 'is-today' : ''].join(' ').trim();
        const label = `${d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}` +
          `${iso === today ? ', today' : ''}, ${evs.length ? evs.length + (evs.length === 1 ? ' event' : ' events') : 'no events'}`;
        rows += `
          <td>
            <button type="button" class="${cls}" data-action="select-day" data-date="${iso}"
              aria-label="${esc(label)}" aria-pressed="${state.selectedDay === iso}"
              tabindex="${iso === state.focusDay ? 0 : -1}">
              <span class="day-num" aria-hidden="true">${d.getDate()}</span>
              ${evs.slice(0, 2).map((ev) => `<span class="day-chip" style="--accent:${accentFor(ev.typeId)}" aria-hidden="true">${esc(ev.title)}</span>`).join('')}
              ${evs.length > 2 ? `<span class="day-more" aria-hidden="true">+${evs.length - 2} more</span>` : ''}
              <span class="day-dots" aria-hidden="true">${evs.map((ev) => `<i style="--accent:${accentFor(ev.typeId)}"></i>`).join('')}</span>
            </button>
          </td>`;
      }
      rows += '</tr>';
    }

    // Agenda for the selected day (or a hint).
    let agenda = '';
    if (state.selectedDay) {
      const evs = byDate[state.selectedDay] || [];
      const label = fmtDate(state.selectedDay, { weekday: 'long', month: 'long', day: 'numeric' });
      agenda = `
        <section class="day-agenda" aria-labelledby="agenda-title">
          <h3 id="agenda-title">${esc(label)}</h3>
          ${evs.length ? `<div class="planner-list">${evs.map(eventRow).join('')}</div>` : '<p class="result-count">Nothing planned on this day.</p>'}
          <button type="button" class="btn btn-ghost btn-small" data-action="new-event" data-date="${state.selectedDay}">+ Add event on this day</button>
        </section>`;
    } else {
      agenda = '<p class="result-count" style="margin-top:1rem">Select a day to see its events. Use arrow keys to move between days.</p>';
    }

    $('#planner-month').innerHTML = `
      <table class="month-grid">
        <caption class="visually-hidden">Events in ${esc(monthLabel)}</caption>
        <thead><tr>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${agenda}`;
  }

  function renderPlanner() {
    const isMonth = state.view === 'month';
    $$('.seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    $('#planner-list').hidden = isMonth;
    $('#planner-month').hidden = !isMonth;
    $('#month-nav').hidden = !isMonth;
    renderReminders();
    if (isMonth) renderMonth(); else renderList();
  }

  /** Arrow-key navigation inside the month grid. */
  function onGridKeydown(e) {
    const btn = e.target.closest('.day-cell');
    if (!btn) return;
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let target;
    if (e.key in moves) target = addDays(btn.dataset.date, moves[e.key]);
    else if (e.key === 'Home') target = addDays(btn.dataset.date, -parseISO(btn.dataset.date).getDay());
    else if (e.key === 'End') target = addDays(btn.dataset.date, 6 - parseISO(btn.dataset.date).getDay());
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      const d = parseISO(btn.dataset.date); d.setMonth(d.getMonth() + (e.key === 'PageUp' ? -1 : 1)); target = toISO(d);
    } else return;
    e.preventDefault();
    state.focusDay = target;
    const td = parseISO(target);
    if (td.getMonth() !== state.month.getMonth() || td.getFullYear() !== state.month.getFullYear()) {
      state.month = firstOfMonth(td);
    }
    renderMonth();
    const next = $(`.day-cell[data-date="${target}"]`);
    if (next) next.focus();
  }

  /* ------------------------------------------------------------------ *
   * 6. Checklists
   * ------------------------------------------------------------------ */
  function ringHTML(ev) {
    const p = progressOf(ev);
    return `<span class="ring${p.pct === 100 ? ' is-done' : ''}" style="--p:${p.pct}" role="img" aria-label="${p.pct}% prepared">
              <span aria-hidden="true">${p.pct}%</span></span>`;
  }

  function checklistCard(ev) {
    const t = typeById.get(ev.typeId);
    const open = state.openChecklists.has(ev.id);
    const groups = CHECKLIST_GROUPS.map((g) => {
      const items = ev.checklist.filter((i) => i.group === g.id);
      if (!items.length) return '';
      const done = items.filter((i) => i.done).length;
      return `
        <fieldset class="check-group">
          <legend><span>${esc(g.name)}</span><small data-count="${g.id}">${done}/${items.length}</small></legend>
          ${items.map((it) => `
            <div class="check-item">
              <input type="checkbox" id="chk-${it.id}" data-action="toggle-item" data-id="${ev.id}" data-item="${it.id}" ${it.done ? 'checked' : ''}>
              <label for="chk-${it.id}">${esc(it.text)}</label>
              <button type="button" class="remove-item" data-action="remove-item" data-id="${ev.id}" data-item="${it.id}"
                aria-label="Remove checklist item: ${esc(it.text)}">&times;</button>
            </div>`).join('')}
        </fieldset>`;
    }).join('');

    return `
      <details class="checklist-card" id="cl-${ev.id}" data-id="${ev.id}" style="--accent:${accentFor(ev.typeId)}" ${open ? 'open' : ''}>
        <summary>
          <span class="ring-slot">${ringHTML(ev)}</span>
          <span class="summary-text">
            <strong>${esc(ev.title)}</strong>
            <span>${esc(t ? t.name : 'Event')} · ${esc(fmtDate(ev.date, { month: 'short', day: 'numeric', year: 'numeric' }))} · ${esc(relativeDay(ev.date))}</span>
          </span>
          <span class="caret" aria-hidden="true">&#9662;</span>
        </summary>
        <div class="checklist-body">
          ${groups || '<p class="result-count">No items — add your own below.</p>'}
          <form class="add-item" data-action="add-item" data-id="${ev.id}">
            <label class="visually-hidden" for="add-group-${ev.id}">Checklist group</label>
            <select id="add-group-${ev.id}" name="group">
              ${CHECKLIST_GROUPS.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('')}
            </select>
            <label class="visually-hidden" for="add-text-${ev.id}">New checklist item for ${esc(ev.title)}</label>
            <input id="add-text-${ev.id}" name="text" maxlength="200" placeholder="Add your own item…" autocomplete="off">
            <button type="submit" class="btn btn-ghost btn-small">Add</button>
          </form>
          <div class="card-foot">
            <button type="button" class="btn btn-ghost btn-small" data-action="check-all" data-id="${ev.id}">Mark all done</button>
            <button type="button" class="btn btn-ghost btn-small" data-action="uncheck-all" data-id="${ev.id}">Uncheck all</button>
            <button type="button" class="btn btn-ghost btn-small" data-action="edit" data-id="${ev.id}" aria-label="Edit ${esc(ev.title)}">Edit event</button>
          </div>
        </div>
      </details>`;
  }

  function renderChecklists() {
    const evs = sortedEvents();
    $('#checklist-list').innerHTML = evs.length
      ? evs.map(checklistCard).join('')
      : `<div class="empty" style="grid-column:1/-1">
           <h3>No checklists yet</h3>
           <p>Checklists appear here automatically for every event you save.</p>
           <button type="button" class="btn btn-ghost" data-action="new-event">+ New event</button>
         </div>`;
  }

  /** Update one card's ring and counters in place, so focus and scroll stay put while checking items. */
  function refreshChecklistProgress(ev) {
    const card = $(`#cl-${ev.id}`);
    if (card) {
      $('.ring-slot', card).innerHTML = ringHTML(ev);
      CHECKLIST_GROUPS.forEach((g) => {
        const el = $(`[data-count="${g.id}"]`, card);
        if (!el) return;
        const items = ev.checklist.filter((i) => i.group === g.id);
        el.textContent = `${items.filter((i) => i.done).length}/${items.length}`;
      });
      $$('input[type="checkbox"]', card).forEach((cb) => {
        const item = ev.checklist.find((i) => i.id === cb.dataset.item);
        if (item) cb.checked = item.done;
      });
    }
    renderPlanner();
    renderStats();
  }

  function gotoChecklist(id) {
    state.openChecklists.add(id);
    renderChecklists();
    const card = $(`#cl-${id}`);
    if (!card) return;
    card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    $('summary', card).focus({ preventScroll: true });
    card.classList.remove('flash');
    void card.offsetWidth; // restart the highlight animation
    card.classList.add('flash');
  }

  /* ------------------------------------------------------------------ *
   * 7. Stats, demo data, wiring
   * ------------------------------------------------------------------ */
  function renderStats() {
    const today = todayISO();
    const items = state.events.flatMap((e) => e.checklist);
    const done = items.filter((i) => i.done).length;
    $('#stat-types').textContent = EVENT_TYPES.length;
    $('#stat-saved').textContent = state.events.length;
    $('#stat-upcoming').textContent = state.events.filter((e) => e.date >= today).length;
    $('#stat-progress').textContent = items.length ? Math.round((done / items.length) * 100) + '%' : '—';
  }

  function renderAll() {
    renderDirectory();
    renderPlanner();
    renderChecklists();
    renderStats();
  }

  /** Placeholder events relative to today so the planner and month grid have something to show. */
  function loadDemo() {
    const today = todayISO();
    const demo = [
      { typeId: 'tabletop', title: 'Ransomware Tabletop (placeholder)', offset: 2, time: '10:00', format: 'hybrid', location: 'Board room + video bridge', remind: 7, notes: 'Bring printed IR plan. Legal and comms confirmed.', done: 3 },
      { typeId: 'ctf', title: 'Winter CTF Qualifier (placeholder)', offset: 6, time: '18:00', format: 'virtual', location: 'https://ctf.example.org', remind: 7, notes: 'Team call 30 minutes before start.', done: 4 },
      { typeId: 'webinar', title: 'Monthly Threat Intel Briefing', offset: 10, time: '15:00', format: 'virtual', location: 'https://webinar.example.com', remind: 1, notes: '', done: 1 },
      { typeId: 'conference', title: 'NeonSec Conference (placeholder)', offset: 24, time: '09:00', format: 'in-person', location: 'Convention Center, Example City', remind: 14, notes: 'Book hotel before early-bird pricing ends.', done: 2 },
      { typeId: 'certexam', title: 'Practical Pentest Exam', offset: 38, time: '08:00', format: 'virtual', location: 'Online proctored', remind: 7, notes: '24-hour exam + report. Plan meals and breaks.', done: 0 },
      { typeId: 'meetup', title: 'Local Security Meetup', offset: -5, time: '18:30', format: 'in-person', location: 'Example Library, Room 2', remind: null, notes: '', done: 99 }
    ];
    demo.forEach((d) => {
      const type = typeById.get(d.typeId);
      const ev = {
        id: uid(), createdAt: Date.now(), title: d.title, typeId: d.typeId, format: d.format,
        date: addDays(today, d.offset), time: d.time, location: d.location, remind: d.remind, notes: d.notes
      };
      ev.checklist = buildChecklist(type, ev.format);
      ev.checklist.forEach((it, i) => { it.done = i < d.done; });
      state.events.push(ev);
    });
    saveEvents();
    renderAll();
    toast('Loaded 6 placeholder events.');
  }

  /* ---------- Click handling (event delegation for all data-action buttons) ---------- */
  document.addEventListener('click', (e) => {
    // Clicking the dark backdrop of a modal closes it.
    if (e.target.tagName === 'DIALOG') { e.target.close(); return; }

    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'FORM') return;
    const { action, id, type } = el.dataset;

    switch (action) {
      case 'family':
        state.filters.family = el.dataset.family;
        renderDirectory();
        break;
      case 'reset-filters':
        state.filters = { q: '', family: 'all', format: 'all', level: 'all' };
        $('#search').value = '';
        $('#filter-format').value = 'all';
        $('#filter-level').value = 'all';
        renderDirectory();
        $('#search').focus();
        break;
      case 'details':
        openTypeDetails(type);
        break;
      case 'plan':
        openEventForm({ typeId: type });
        break;
      case 'new-event':
        openEventForm({ date: el.dataset.date });
        break;
      case 'edit':
        openEventForm({ eventId: id });
        break;
      case 'delete-event':
        deleteEvent(f.id.value);
        break;
      case 'close-dialog':
        el.closest('dialog').close();
        break;
      case 'goto-checklist':
        gotoChecklist(id);
        break;
      case 'prev-month':
      case 'next-month':
        state.month = new Date(state.month.getFullYear(), state.month.getMonth() + (action === 'prev-month' ? -1 : 1), 1);
        renderMonth();
        break;
      case 'today':
        state.month = firstOfMonth(new Date());
        state.selectedDay = todayISO();
        state.focusDay = todayISO();
        renderMonth();
        break;
      case 'select-day':
        state.selectedDay = state.selectedDay === el.dataset.date ? null : el.dataset.date;
        state.focusDay = el.dataset.date;
        renderMonth();
        $(`.day-cell[data-date="${el.dataset.date}"]`).focus();
        break;
      case 'remove-item': {
        const ev = getEvent(id);
        if (!ev) break;
        ev.checklist = ev.checklist.filter((i) => i.id !== el.dataset.item);
        saveEvents();
        renderChecklists();
        renderPlanner();
        renderStats();
        $(`#add-text-${id}`).focus();
        toast('Checklist item removed.');
        break;
      }
      case 'check-all':
      case 'uncheck-all': {
        const ev = getEvent(id);
        if (!ev) break;
        ev.checklist.forEach((i) => { i.done = action === 'check-all'; });
        saveEvents();
        refreshChecklistProgress(ev);
        if (action === 'check-all') toast(`All set for “${ev.title}”!`);
        break;
      }
      case 'load-demo':
        loadDemo();
        break;
      case 'clear-all':
        if (state.events.length && window.confirm('Delete all saved events and checklists from this browser? This cannot be undone.')) {
          state.events = [];
          state.openChecklists.clear();
          saveEvents();
          renderAll();
          toast('All saved data cleared.');
        } else if (!state.events.length) {
          toast('There is no saved data to clear.');
        }
        break;
      default:
        break;
    }
  });

  // View toggle (List / Month)
  $$('.seg-btn').forEach((btn) => btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    renderPlanner();
  }));

  // Checkbox toggles
  document.addEventListener('change', (e) => {
    const cb = e.target;
    if (cb.dataset.action !== 'toggle-item') return;
    const ev = getEvent(cb.dataset.id);
    const item = ev && ev.checklist.find((i) => i.id === cb.dataset.item);
    if (!item) return;
    item.done = cb.checked;
    saveEvents();
    refreshChecklistProgress(ev);
    if (progressOf(ev).pct === 100) toast(`Checklist complete for “${ev.title}”!`);
  });

  // Add custom checklist item
  document.addEventListener('submit', (e) => {
    const formEl = e.target;
    if (formEl.dataset.action !== 'add-item') return;
    e.preventDefault();
    const ev = getEvent(formEl.dataset.id);
    const text = formEl.elements.text.value.trim();
    if (!ev || !text) { formEl.elements.text.focus(); return; }
    const group = formEl.elements.group.value;
    ev.checklist.push({ id: uid(), group, text, done: false });
    saveEvents();
    renderChecklists();
    renderPlanner();
    renderStats();
    const input = $(`#add-text-${ev.id}`);
    $(`#add-group-${ev.id}`).value = group; // keep the chosen group for the next item
    input.focus();
    toast('Checklist item added.');
  });

  // Remember which checklist cards are open across re-renders ('toggle' doesn't bubble, so capture it).
  $('#checklist-list').addEventListener('toggle', (e) => {
    const card = e.target.closest('.checklist-card');
    if (!card) return;
    if (card.open) state.openChecklists.add(card.dataset.id);
    else state.openChecklists.delete(card.dataset.id);
  }, true);

  // Directory filters
  let searchTimer;
  $('#search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.filters.q = e.target.value.trim(); renderDirectory(); }, 120);
  });
  $('#filter-format').addEventListener('change', (e) => { state.filters.format = e.target.value; renderDirectory(); });
  $('#filter-level').addEventListener('change', (e) => { state.filters.level = e.target.value; renderDirectory(); });
  $('#filter-form').addEventListener('submit', (e) => e.preventDefault());

  // Event form
  fillTypeSelect();
  f.type.addEventListener('change', () => fillFormatSelect(f.format.value));
  f.title.addEventListener('input', () => { if (f.title.value.trim()) setFieldError(f.title, false); });
  f.date.addEventListener('input', () => { if (f.date.value) setFieldError(f.date, false); });
  form.addEventListener('submit', submitEventForm);

  // Dialog focus restoration
  $$('dialog').forEach((d) => d.addEventListener('close', onDialogClose));

  // Month grid keyboard navigation
  $('#planner-month').addEventListener('keydown', onGridKeydown);

  // Keep other open tabs in sync when data changes there.
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) { state.events = loadEvents(); renderAll(); }
  });

  renderFamilyChips();
  renderAll();
})();
