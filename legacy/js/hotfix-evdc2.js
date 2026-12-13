/* תוספת 12.12.2026 — עמדות DC: (1) עמדה שעברה מ-AC ל-DC — מחבר AC מוחלף במחבר DC;
   (2) "נתוני יציאה DC" בפרטים הטכניים (טווח מתח, זרם מרבי, מספר מחברים) — בטופס ובדוח;
   (3) מכשיר הבדיקה הייעודי (comemso) מסומן אוטומטית פעם אחת ב"מכשירי בדיקה" בסעיף 01. */
(function(){
  if(typeof renderEvcsStationBody !== 'function' || typeof buildEvcsReportBlocks !== 'function') return;
  var AC_PLUGS = ['Type 2 Connector Per IEC 62196','Type 1 Connector','שקע Type 2 + כבל','כבל קבוע Type 2'];
  var DC_V = ['150-500','150-750','150-920','150-1000','200-1000'];
  var DC_A = ['60','80','100','125','150','200','250','300','400','500'];
  var NCON = ['1','2','3','4'];
  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function fixDc(st){
    if(!st.dcSpec) st.dcSpec = { outVoltage:'', outCurrent:'', connectors:'' };
    if(!st.connectorType || AC_PLUGS.indexOf(st.connectorType) !== -1) st.connectorType = 'CCS2 (Combo 2) Per IEC 62196-3';
    var std = st.ac && st.ac.standards && st.ac.standards.selected;
    if(std && std.indexOf('IEC 62196-2') !== -1){ std.splice(std.indexOf('IEC 62196-2'), 1); if(std.indexOf('IEC 62196-3') === -1) std.push('IEC 62196-3'); }
  }
  function autoInstr(st){
    if(st.dcSpec.instrAuto || typeof getFirstPageInstrumentOptions !== 'function') return;
    var nm = (getFirstPageInstrumentOptions() || []).filter(function(x){ return /comemso|easy chester/i.test(x); })[0];
    if(!nm) return;
    st.dcSpec.instrAuto = true;
    var sel = state.meta.testInstrumentsSelected || (state.meta.testInstrumentsSelected = []);
    if(sel.indexOf(nm) === -1){ sel.push(nm); setTimeout(function(){ try { scheduleSave(); render(); } catch(e){} }, 0); }
  }

  var origBody = renderEvcsStationBody;
  renderEvcsStationBody = function(st, base){
    try { if(st && st.stationType === 'DC') fixDc(st); } catch(e){ console.error('hotfix-evdc2 fix', e); }
    var html = origBody.apply(this, arguments);
    try {
      if(!st || st.stationType !== 'DC') return html;
      try { autoInstr(st); } catch(e){ console.error('hotfix-evdc2 instr', e); }
      var sp = st.dcSpec, sb = base + '.dcSpec';
      var spec = '<div class="gen-card gen-card-blue" style="margin:10px 0;"><div class="gen-card-title">⚡ נתוני יציאה DC</div>'
        + '<div class="grid2">' + selectWithCustom('טווח מתח יציאה DC (V)', sb + '.outVoltage', sp.outVoltage, DC_V) + selectWithCustom('זרם יציאה מרבי DC (A)', sb + '.outCurrent', sp.outCurrent, DC_A) + '</div>'
        + '<div class="grid2">' + selectWithCustom('מספר מחברים', sb + '.connectors', sp.connectors, NCON) + '<div></div></div></div>';
      var a = '<div class="subhead">🔌 פרטי עמדת טעינה</div>', j = html.indexOf(a);
      if(j !== -1) html = html.slice(0, j) + spec + html.slice(j);
    } catch(e){ console.error('hotfix-evdc2', e); }
    return html;
  };

  var origPrint = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){
    var blocks = origPrint.apply(this, arguments);
    try {
      var stations = (state.evcsReport && state.evcsReport.stations) || [];
      (blocks || []).forEach(function(b){
        var m = /^evcs-station-(\d+)$/.exec((b && b.sectionKey) || ''); if(!m) return;
        var st = stations[+m[1]]; if(!st || st.stationType !== 'DC') return;
        var sp = st.dcSpec || {};
        var rows = [['טווח מתח יציאה DC', sp.outVoltage ? sp.outVoltage + (/V$/i.test(sp.outVoltage) ? '' : ' V') : ''], ['זרם יציאה מרבי DC', sp.outCurrent ? sp.outCurrent + (/A$/i.test(sp.outCurrent) ? '' : ' A') : ''], ['מספר מחברים', sp.connectors]].filter(function(r){ return r[1]; });
        if(!rows.length) return;
        var kv = function(r){ return r ? '<td class="tinfo-label">' + esc(r[0]) + '</td><td class="tinfo-value">' + esc(r[1]) + '</td>' : '<td class="tinfo-label"></td><td class="tinfo-value"></td>'; };
        var add = ''; for(var q = 0; q < rows.length; q += 2) add += '<tr>' + kv(rows[q]) + kv(rows[q + 1]) + '</tr>';
        var ti = b.html.indexOf('>פרטים טכניים</td>'), te = ti === -1 ? -1 : b.html.indexOf('</table>', ti);
        if(te !== -1){ b.html = b.html.slice(0, te) + add + b.html.slice(te); return; }
        var c = reportHeadingColors();
        var tbl = '<table class="tinfo-table-2col" style="margin-top:0; margin-bottom:18px; border:2px solid #2b2b2b; border-collapse:collapse; break-inside:avoid; page-break-inside:avoid;"><tr><td colspan="4" style="background:' + c.bg + '; color:' + c.text + '; border:1px solid #bbb; border-bottom:2px solid ' + c.accent + '; padding:8px 10px; -webkit-print-color-adjust:exact; print-color-adjust:exact; font-weight:900; font-size:14px; text-align:center;">פרטים טכניים</td></tr>' + add + '</table>';
        var h2 = b.html.indexOf('</h2>'), at = h2 === -1 ? 0 : h2 + 5;
        b.html = b.html.slice(0, at) + tbl + b.html.slice(at);
      });
    } catch(e){ console.error('hotfix-evdc2 print', e); }
    return blocks;
  };
})();

/* תוספת: "לוח פיצול" ברשימת "מקור זינה" — עמדות AC ו-DC */
(function(){
  if(typeof selectWithCustom !== 'function') return;
  var orig = selectWithCustom;
  selectWithCustom = function(label, path, value, options){
    try {
      if(typeof path === 'string' && /\.supply\.supplySource$/.test(path) && Array.isArray(options) && options.indexOf('לוח פיצול') === -1){
        var o = options.slice(), i = o.indexOf('לוח חלוקה');
        o.splice(i === -1 ? o.length : i + 1, 0, 'לוח פיצול');
        var args = Array.prototype.slice.call(arguments); args[3] = o;
        return orig.apply(this, args);
      }
    } catch(e){ console.error('hotfix-evdc2 src', e); }
    return orig.apply(this, arguments);
  };
})();

/* תוספת: יצרן במפסק המגן (בדיקת ממסר פחת) — בחירה מרשימת יצרנים + "אחר", בעמדות AC ו-DC */
(function(){
  if(typeof renderEvcsStationBody !== 'function') return;
  var MAKERS = ['ABB','AEG','ALLEN BRADLEY','CHINT','CUTLER HAMMER','EATON','FAZ','GENERAL ELECTRIC','HAGER','HIMEL','LEGRAND','MERLIN GERIN','MOELLER','NISKO','RS','SACE','SCHNEIDER ELECTRIC','SIEMENS','SOCOMEC'];
  var orig = renderEvcsStationBody;
  renderEvcsStationBody = function(st, base){
    var html = orig.apply(this, arguments);
    try {
      if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC') || !st.ac || !st.ac.rcdTest) return html;
      var re = /<div class="field"><label>יצרן<\/label>\s*<input type="text" data-textpath="([^"]*\.ac\.rcdTest\.manufacturer)"[^>]*><\/div>/;
      html = html.replace(re, function(all, path){ return selectWithCustom('יצרן', path, st.ac.rcdTest.manufacturer || '', MAKERS); });
    } catch(e){ console.error('hotfix-evdc2 rcd maker', e); }
    return html;
  };
})();

/* תיקון: "הוסף ממצא" בעמדות טעינה — הכפתור המקורי הוסיף אובייקט ריק במקום טקסט, והטופס לא נפתח.
   עכשיו כל לחיצה פותחת סעיף ממוספר (סעיף 1, סעיף 2...) עם שדה כתיבה. AC ו-DC. */
(function(){
  if(typeof renderEvcsStationBody !== 'function' || typeof buildEvcsReportBlocks !== 'function') return;
  function norm(st){
    if(!st || !Array.isArray(st.findings)) return;
    for(var i = 0; i < st.findings.length; i++){
      var f = st.findings[i];
      if(typeof f !== 'string') st.findings[i] = (f && typeof f.description === 'string') ? f.description : (f && typeof f.text === 'string' ? f.text : '');
    }
  }
  function normAll(){ try { ((state.evcsReport && state.evcsReport.stations) || []).forEach(norm); } catch(e){} }
  function ea(s){ return escapeAttr(String(s == null ? '' : s)); }

  var origBody = renderEvcsStationBody;
  renderEvcsStationBody = function(st, base){
    try { norm(st); } catch(e){}
    var html = origBody.apply(this, arguments);
    try {
      if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC')) return html;
      var a = html.indexOf('<div class="subhead">ממצאים</div>'); if(a === -1) return html;
      var endTxt = '+ הוסף ממצא</button>', e = html.indexOf(endTxt, a); if(e === -1) return html;
      e += endTxt.length;
      var list = st.findings || [], p = base + '.findings';
      var box = '<div class="subhead">ממצאים</div>'
        + list.map(function(f, i){
            return '<div class="evf-item" style="border:1px solid var(--line,#dde3ea); border-radius:10px; padding:8px 10px; margin-bottom:8px; background:var(--card,#fff);">'
              + '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><b>סעיף ' + (i + 1) + '</b>'
              + '<button type="button" class="del-panel-btn" data-delrow="' + p + '|' + i + '" title="מחק">🗑</button></div>'
              + '<textarea data-textpath="' + p + '.' + i + '" rows="3" style="width:100%; box-sizing:border-box;" placeholder="תיאור הממצא">' + escapeHtml(String(f || '')) + '</textarea></div>';
          }).join('')
        + '<button type="button" class="add-btn" data-evfadd="' + ea(p) + '">+ הוסף ממצא (סעיף ' + (list.length + 1) + ')</button>';
      html = html.slice(0, a) + box + html.slice(e);
    } catch(err){ console.error('hotfix-evdc2 findings', err); }
    return html;
  };

  var origPrint = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){ normAll(); return origPrint.apply(this, arguments); };

  function bind(){
    document.querySelectorAll('[data-evfadd]').forEach(function(btn){
      if(btn._evf) return; btn._evf = 1;
      btn.addEventListener('click', function(){
        var p = btn.getAttribute('data-evfadd'), arr = getDeep(state, p);
        if(!Array.isArray(arr)){ setDeep(state, p, []); arr = getDeep(state, p); }
        arr.push(''); scheduleSave(); render();
        setTimeout(function(){ var t = document.querySelector('textarea[data-textpath="' + p + '.' + (arr.length - 1) + '"]'); if(t){ t.scrollIntoView({ block:'center' }); t.focus(); } }, 50);
      });
    });
  }
  var origRender = render;
  render = function(){ normAll(); var r = origRender.apply(this, arguments); try { bind(); } catch(e){ console.error('hotfix-evdc2 findings bind', e); } return r; };
})();

/* תיקון: כפתורי "היום" (תאריך בדיקה / תאריך הוצאת הדוח) — תאריך מקומי (ישראל) ועובד גם אם הטופס לא נטען עד הסוף */
(function(){
  function localIso(){ var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  document.addEventListener('click', function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('#todayBtn, #issueDateTodayBtn') : null;
    if(!b) return;
    ev.stopPropagation(); ev.preventDefault();
    try {
      state.meta[b.id === 'todayBtn' ? 'date' : 'issueDate'] = localIso();
      scheduleSave(); render();
    } catch(e){ console.error('hotfix today', e); }
  }, true);
})();

/* תוספת: פרויקט אופציונלי — סימון "ללא פרויקט" בסעיף 01; אז הפרויקט לא נדרש בבדיקת שדות חובה */
(function(){
  if(typeof projectSelectField === 'function'){
    var orig = projectSelectField;
    projectSelectField = function(){
      var no = !!(state.meta && state.meta.noProject);
      var chk = '<label style="display:flex; align-items:center; gap:8px; margin:0 0 6px; font-size:13px; cursor:pointer;"><input type="checkbox" style="width:18px; height:18px;" data-checkboxpath="meta.noProject"' + (no ? ' checked' : '') + '> ללא פרויקט לדוח זה</label>';
      if(no) return '<div class="field"><label>פרויקט</label>' + chk + '<p style="font-size:11px; color:var(--text-dim); margin:0;">הדוח לא משויך לפרויקט. בטל את הסימון כדי לבחור פרויקט.</p></div>';
      var html = orig.apply(this, arguments);
      return html.replace(/(<div class="field">\s*<label>[^<]*<\/label>)/, '$1' + chk);
    };
  }
  function skip(){ return !!(state.meta && state.meta.noProject); }
  if(typeof validateRequiredInspectionFields === 'function'){
    var v1 = validateRequiredInspectionFields;
    validateRequiredInspectionFields = function(){ var r = v1.apply(this, arguments); return skip() && Array.isArray(r) ? r.filter(function(x){ return x !== 'פרויקט'; }) : r; };
  }
  if(typeof collectMissingReportItems === 'function'){
    var v2 = collectMissingReportItems;
    collectMissingReportItems = function(){ var r = v2.apply(this, arguments); return skip() && Array.isArray(r) ? r.filter(function(x){ return !(x && x.path === 'meta.project'); }) : r; };
  }
})();

/* תוספת: עימוד קבוע ונקי לדוח עמדות טעינה — כל קבוצה בעמוד משלה:
   (1) פרטים טכניים + פרטי עמדה + מפסקים; (2) בדיקות תקינות + רציפות הארקה; (3) בידוד + לולאת תקלה;
   (4) מפסק מגן וזליגה; (5) בדיקות DC; (6) סיכום. מפוצל לבלוקים עם pageBreak (מנגנון העימוד של התוכנה). */
(function(){
  if(typeof buildEvcsReportBlocks !== 'function') return;
  function tableStart(html, title){
    var t = html.indexOf('>' + title); if(t === -1) return -1;
    var s = html.lastIndexOf('<table', t); if(s === -1) return -1;
    var w = html.lastIndexOf('<div', s);
    if(w !== -1 && /^<div[^>]*>\s*$/.test(html.slice(w, s))) s = w;
    return s;
  }
  function divStart(html, cls){ return html.indexOf('<div class="' + cls + '"'); }
  function unbreak(h){ return h.replace(/break-before:\s*page;\s*page-break-before:\s*always;\s*/g, ''); }
  var orig = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){
    var blocks = orig.apply(this, arguments);
    try {
      var stations = (state.evcsReport && state.evcsReport.stations) || [], out = [];
      (blocks || []).forEach(function(b){
        if(b && b.sectionKey === 'evcs-summary-all'){ b.pageBreak = true; out.push(b); return; }
        var m = b && /^evcs-station-(\d+)$/.exec(b.sectionKey || '');
        var st = m && stations[+m[1]];
        if(!m || !st || (st.stationType !== 'AC' && st.stationType !== 'DC')){ out.push(b); return; }
        var h = b.html, cuts = [];
        var c1 = tableStart(h, 'בדיקות תקינות'); if(c1 === -1) c1 = tableStart(h, 'רציפות הארקה');
        var c2 = tableStart(h, 'התנגדות בידוד'); if(c2 === -1) c2 = tableStart(h, 'מדידת לולאת תקלה');
        [c1, c2, divStart(h, 'evac-rcd-print'), divStart(h, 'evdc-print')].forEach(function(c){ if(c > 0 && cuts.indexOf(c) === -1) cuts.push(c); });
        cuts.sort(function(a, z){ return a - z; });
        if(+m[1] > 0) b.pageBreak = true;
        if(!cuts.length){ out.push(b); return; }
        var parts = [], prev = 0;
        cuts.forEach(function(c){ parts.push(h.slice(prev, c)); prev = c; });
        parts.push(h.slice(prev));
        out.push(Object.assign({}, b, { html: parts[0] }, +m[1] > 0 ? { pageBreak: true } : {}));
        parts.slice(1).forEach(function(ph, k){
          if(!ph.replace(/<[^>]*>|\s/g, '')) return;
          out.push({ level: 2, sectionKey: b.sectionKey + '-p' + (k + 2), title: b.title, html: unbreak(ph), pageBreak: true, noToc: true });
        });
      });
      return out;
    } catch(e){ console.error('hotfix-evdc2 layout', e); return blocks; }
  };
})();
