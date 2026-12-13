/*
 * status-fast.js — סימון תקין / לא תקין / לא רל' בלי לרנדר את כל המסך.
 * נמדד (טלפון ממוצע): כל הקשה על כפתור סטטוס הפעילה render() מלא — 0.4–0.56 שניות של קפיאה/ריצוד
 * בכל הקשה. עכשיו: עדכון הנתונים + השורה עצמה + המונים בראש המסך + פס "סמן את השאר תקין" — מיידי.
 * גם "סמן את השאר תקין" (nav.js) רינדר הכל, ושמר רשימת שורות ישנה (עלול היה לדרוס "לא תקין" שסומן
 * אחריו) — עכשיו מחשב בזמן הלחיצה ומעדכן במקום.
 * דוח לוח ראשי: "לא תקין" משפיע על הצהרת תיקון ליקוי — שם מתבצע render אחד מושהה.
 * גם כפתור 📝 (הערה לסעיף) רינדר את כל המסך רק כדי לפתוח תיבת טקסט (0.37 שניות) — עכשיו נפתח במקום.
 * נטען אחרי app.js ו-nav.js; לא משנה אותם.
 */
(function () {
  'use strict';
  if (typeof setDeep !== 'function' || typeof getDeep !== 'function' || typeof renderInner !== 'function') return;

  function updateSummary() {
    try {
      var bar = document.querySelector('#app .summary-bar'); if (!bar || typeof countAll !== 'function') return;
      var c = countAll(), b = bar.querySelectorAll('.badge b');
      if (b.length >= 4) { b[0].textContent = c.ok; b[1].textContent = c.bad; b[2].textContent = c.na; b[3].textContent = c.empty; }
    } catch (e) { /* */ }
  }
  function groupRows(row) {
    var isSib = function (el) { return el && el.classList && (el.classList.contains('item-row') || el.classList.contains('item-photo-thumbs') || el.classList.contains('item-note-box')); };
    var start = row;
    while (isSib(start.previousElementSibling)) start = start.previousElementSibling;
    var rows = [], el = start;
    while (isSib(el)) { if (el.classList.contains('item-row')) rows.push(el); el = el.nextElementSibling; }
    return { rows: rows, first: start };
  }
  function refreshBulkBar(row) {
    var g = groupRows(row), bar = g.first.previousElementSibling;
    if (!bar || !bar.classList.contains('rd-bulk')) return;
    var withBtns = g.rows.filter(function (r) { return r.querySelector('.status-btn[data-path]'); });
    var pending = withBtns.filter(function (r) { return !r.querySelector('.status-btn.active'); });
    if (!pending.length) { bar.remove(); return; }
    var sp = bar.querySelector('span'); if (sp) sp.textContent = pending.length + ' מתוך ' + withBtns.length + ' עוד לא נבדקו';
  }
  var lazyTimer = null;
  function lazyFullRender() { clearTimeout(lazyTimer); lazyTimer = setTimeout(function () { try { render(); } catch (e) { /* */ } }, 700); }
  function needsFullRender() { try { return getReportType() === 'MAIN_PANEL'; } catch (e) { return false; } }

  function applyStatus(btn, forceVal) {
    var path = btn.getAttribute('data-path'), idx = btn.getAttribute('data-idx'), val = btn.getAttribute('data-val');
    var map = getDeep(state, path); if (!map || typeof map !== 'object') return false;
    var newVal = forceVal !== undefined ? forceVal : (map[idx] === val ? '' : val);
    setDeep(state, path + '.' + idx, newVal);
    var grp = btn.closest('.status-group');
    if (grp) grp.querySelectorAll('.status-btn').forEach(function (b) { b.classList.toggle('active', !!newVal && b.getAttribute('data-val') === newVal); });
    return true;
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('.status-btn[data-path][data-idx][data-val]');
    if (!btn || !btn.closest('#app .item-row')) return;
    if (!applyStatus(btn)) return; // מבנה לא מוכר — נותנים למנגנון המקורי לטפל
    e.stopImmediatePropagation(); e.preventDefault();
    scheduleSave();
    updateSummary(); refreshBulkBar(btn.closest('.item-row'));
    if (needsFullRender()) lazyFullRender();
  }, true);

  // "סמן את השאר תקין" — מחושב בזמן הלחיצה, בלי render מלא
  function wireBulkBars() {
    document.querySelectorAll('#app .rd-bulk > button').forEach(function (b) {
      if (b.__shkFast) return;
      var nb = b.cloneNode(true); nb.__shkFast = true; b.replaceWith(nb);
      nb.addEventListener('click', function (e) {
        e.stopPropagation();
        var bar = nb.closest('.rd-bulk'), first = bar && bar.nextElementSibling; if (!first) return;
        var g = groupRows(first), n = 0, lastRow = null;
        g.rows.forEach(function (r) {
          if (r.querySelector('.status-btn.active')) return;
          var ok = r.querySelector('.status-btn.ok[data-path]'); if (!ok) return;
          if (applyStatus(ok, 'ok')) { n++; lastRow = r; }
        });
        if (!n) return;
        scheduleSave(); updateSummary(); if (lastRow) refreshBulkBar(lastRow);
        if (needsFullRender()) lazyFullRender();
        try { showToast(n + ' פריטים סומנו תקין'); } catch (er) { /* */ }
      });
    });
  }
  var orig = renderInner;
  renderInner = function () { clearTimeout(lazyTimer); var r = orig.apply(this, arguments); try { setTimeout(wireBulkBars, 0); } catch (e) { /* */ } return r; };
  // nav.js מוסיף את הפסים אחרי render (MutationObserver) — מחברים גם כשהם נוספים
  try { new MutationObserver(function () { wireBulkBars(); }).observe(document.getElementById('app'), { childList: true, subtree: true }); } catch (e) { /* */ }

  // ---------- 📝 הערה לסעיף — פתיחה/סגירה במקום ----------
  function noteBoxFor(row, key) {
    var el = row.nextElementSibling;
    while (el && el.classList && (el.classList.contains('item-photo-thumbs') || el.classList.contains('item-note-box'))) {
      if (el.classList.contains('item-note-box')) { var t = el.querySelector('textarea[data-itemnotepath]'); if (t && t.getAttribute('data-itemnotepath') === key) return el; }
      el = el.nextElementSibling;
    }
    return null;
  }
  function wireNoteTextarea(ta, btn) {
    if (ta.__shkFast) return; ta.__shkFast = true;
    ta.addEventListener('input', function () {
      var key = ta.getAttribute('data-itemnotepath');
      if (ta.value.trim()) state.itemNotes[key] = ta.value; else delete state.itemNotes[key];
      scheduleSave();
      if (btn) { var has = !!ta.value.trim(); btn.textContent = '📝' + (has ? ' •' : ''); btn.classList.toggle('has-photos', has); }
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('[data-itemnotebtn]');
    var row = btn && btn.closest('#app .item-row'); if (!row) return;
    if (typeof expandedItemNotes === 'undefined' || !state.itemNotes) return;
    var key = btn.getAttribute('data-itemnotebtn');
    e.stopImmediatePropagation(); e.preventDefault();
    if (expandedItemNotes.has(key)) expandedItemNotes.delete(key); else expandedItemNotes.add(key);
    var shouldOpen = expandedItemNotes.has(key) || !!state.itemNotes[key];
    var box = noteBoxFor(row, key);
    if (shouldOpen && !box) {
      box = document.createElement('div'); box.className = 'item-note-box';
      var ta = document.createElement('textarea'); ta.setAttribute('data-itemnotepath', key); ta.placeholder = 'הערה לסעיף זה...'; ta.value = state.itemNotes[key] || '';
      box.appendChild(ta);
      var after = row; while (after.nextElementSibling && after.nextElementSibling.classList.contains('item-photo-thumbs')) after = after.nextElementSibling;
      after.insertAdjacentElement('afterend', box);
      wireNoteTextarea(ta, btn); try { ta.focus({ preventScroll: true }); } catch (er) { ta.focus(); }
    } else if (!shouldOpen && box) { box.remove(); }
    else if (box) { var t2 = box.querySelector('textarea'); if (t2) t2.focus(); }
  }, true);
})();
