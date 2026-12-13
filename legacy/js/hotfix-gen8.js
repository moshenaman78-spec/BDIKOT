/* דוח כללי — עוד התאמות לסרטון (VLF):
   1. מתקן חדש מקבל כרטיס "מפסק מגן" כברירת מחדל (בסוף סעיפי הבדיקה), IΔN=30mA. כל עוד לא נגעו בו — לא מודפס (_dflt).
   2. כרטיס מפסק מגן: "✓ בדיקה כללית", "בחר סוגי בדיקות:" בסדר RAMP, 5×, 2×, 0.5×, 1× (10× ודגם מוסתרים כשהם ריקים).
   3. התנגדות בידוד במתקן חדש: סימן ">" כברירת מחדל.
   4. "זינה צפה (IT System)" — תיבת סימון אחרי "בדיקת מעגלים סופיים"; מוסיפה כרטיס בדיקת משגוח בידוד (מודפס בטבלת התוצאות). */
(function(){
  if(typeof render !== 'function') return;
  try {
    if(typeof GENERAL_RCD_TEST_TYPES !== 'undefined' && Array.isArray(GENERAL_RCD_TEST_TYPES)){
      var want = ['RAMP','5×IΔn','2×IΔn','0.5×IΔn','1×IΔn','10×IΔn'];
      var cur = GENERAL_RCD_TEST_TYPES.slice();
      var next = want.filter(function(k){ return cur.indexOf(k) > -1; }).concat(cur.filter(function(k){ return want.indexOf(k) < 0; }));
      GENERAL_RCD_TEST_TYPES.splice.apply(GENERAL_RCD_TEST_TYPES, [0, GENERAL_RCD_TEST_TYPES.length].concat(next));
    }
  } catch(e){}
  function G(){ return state.generalElectricalInspectionReport || {}; }
  function uid(){ return (typeof makePanelId === 'function') ? makePanelId() : ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)); }
  function isFresh(g, inst, idx){
    if(inst.cardOrder) return false;
    var has = function(a, keys){ return (a || []).some(function(r){ return keys.some(function(k){ return r[k] && String(r[k]).trim(); }); }); };
    if(has(inst.insulationTests, ['value','status','notes'])) return false;
    if(has(inst.groundingContinuity, ['value','status','notes'])) return false;
    if(has(inst.loopTests, ['Z','Isc','status','notes'])) return false;
    if(has(inst.visualChecks, ['status','notes'])) return false;
    var claimed = {};
    (g.installations || []).forEach(function(x){ (x.endTestIds || []).concat(x.cardOrder || []).forEach(function(id){ claimed[id] = 1; }); });
    var unclaimed = (g.inspectionItems || []).filter(function(s){ return !claimed[s.id] && (s.kind === 'rcd' || s.kind === 'leakageRelay' || s.kind === 'custom'); });
    if(idx === 0 && unclaimed.length) return false;
    return true;
  }
  function pre(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var g = G();
      (g.installations || []).forEach(function(inst, idx){
        if(inst._rcdInit) return;
        inst._rcdInit = true;
        if(!isFresh(g, inst, idx) || typeof makeGeneralInspectionSection !== 'function') return;
        (inst.insulationTests || []).forEach(function(r){ if(!r.sign && !r.value) r.sign = '>'; });
        var sec = makeGeneralInspectionSection('rcd');
        if(!sec || !sec.rcd) return;
        sec.rcd.idnValue = '30'; sec._dflt = true;
        g.inspectionItems = g.inspectionItems || [];
        g.inspectionItems.push(sec);
        if(typeof openSections !== 'undefined') openSections.add('gen-item-' + sec.id);
        // הכרטיס שייך למתקן הזה; הסדר המלא נבנה ב-gen3 (הכרטיס יבוא אחרי הבדיקות החזותיות)
        inst._g8rcd = sec.id;
      });
    } catch(e){ console.error('gen8 pre', e); }
  }
  function itemsOf(inst){
    var ids = (inst.cardOrder || []).concat(inst._g8rcd ? [inst._g8rcd] : []);
    return (G().inspectionItems || []).filter(function(s){ return ids.indexOf(s.id) > -1; });
  }
  function rcdUi(){
    var items = G().inspectionItems || [];
    var seen = {};
    document.querySelectorAll('[data-genrcdtype]').forEach(function(cb){
      var idx = parseInt(cb.getAttribute('data-genrcdtype'), 10), key = cb.getAttribute('data-genrcdtype').split('|')[1];
      var sec = items[idx]; if(!sec || !sec.rcd) return;
      var block = cb.closest('.dc-group-block');
      if(key === '10×IΔn' && block && !(sec.rcd.tests[key] || {}).selected) block.style.display = 'none';
      if(seen[idx]) return; seen[idx] = 1;
      var card = cb.closest('.g3-card');
      if(card && sec._dflt && !card.getAttribute('data-g8d')){
        card.setAttribute('data-g8d', '1');
        var clr = function(){ if(sec._dflt){ delete sec._dflt; scheduleSave(); } };
        card.addEventListener('input', clr, true); card.addEventListener('change', clr, true);
      }
      var head = block && block.previousElementSibling;
      while(head && !head.classList.contains('subhead')) head = head.previousElementSibling;
      if(!head || head.getAttribute('data-g8')) return;
      head.setAttribute('data-g8', '1');
      head.textContent = 'בחר סוגי בדיקות:';
      var on = !!sec.rcd.generalCheck;
      var box = document.createElement('div');
      box.className = 'gen-rcd-general'; box.style.cssText = 'margin:10px 0 4px;';
      box.innerHTML = '<label class="decl-item ' + (on ? 'on' : '') + '"><input type="checkbox" ' + (on ? 'checked' : '') + '><span><b>✓ בדיקה כללית</b></span></label>'
        + '<div style="font-size:11.5px; color:var(--text-dim); background:rgba(120,140,160,.12); border-radius:8px; padding:6px 10px; margin-top:4px;">סימון אפשרות זו יציג את כל סוגי הבדיקות ב-PDF</div>';
      box.querySelector('input').addEventListener('change', function(ev){ sec.rcd.generalCheck = !!ev.target.checked; delete sec._dflt; scheduleSave(); render(); });
      head.parentNode.insertBefore(box, head);
      var model = document.querySelector('[data-textpath="generalElectricalInspectionReport.inspectionItems.' + idx + '.rcd.model"]');
      if(model && !String(sec.rcd.model || '').trim()){ var f = model.closest('.field'); if(f) f.style.display = 'none'; }
      var idn = document.querySelector('[data-customselect="generalElectricalInspectionReport.inspectionItems.' + idx + '.rcd.idnValue"]');
      var lf = idn && idn.closest('.field'), lb = lf && lf.querySelector('label'); if(lb) lb.textContent = 'זרם הפעלה נקוב (IΔN):';
    });
  }
  function itBox(){
    var g = G(), insts = g.installations || [];
    insts.forEach(function(inst, idx){
      var box = document.querySelector('.dc-group-block[data-instid="' + inst.id + '"]'); if(!box) return;
      var cardsEl = box.querySelector('.gen-tests-cards'); if(!cardsEl || box.querySelector('.g8-it')) return;
      var after = cardsEl;
      while(after.nextElementSibling && after.nextElementSibling.classList.contains('card') && /gen-boards|gen-finalcircuits/.test(after.nextElementSibling.getAttribute('data-key') || '')) after = after.nextElementSibling;
      var item = itemsOf(inst).filter(function(s){ return s._it; })[0];
      var on = !!item;
      var el = document.createElement('div');
      el.className = 'g8-it';
      el.style.cssText = 'margin:10px 0 14px; background:#eaf4fc; border-radius:10px; padding:10px 12px;';
      el.innerHTML = '<label style="display:flex; align-items:center; gap:10px; font-weight:800; color:#1f5f99; cursor:pointer;"><input type="checkbox" ' + (on ? 'checked' : '') + ' style="width:20px; height:20px;"> זינה צפה (IT System)</label>';
      el.querySelector('input').addEventListener('change', function(ev){
        if(ev.target.checked){
          var sec = makeGeneralInspectionSection('custom');
          sec.title = 'זינה צפה (IT System)'; sec._it = true;
          if(sec.itSystem) sec.itSystem.enabled = true;
          g.inspectionItems.push(sec);
          inst.cardOrder = (inst.cardOrder || []); inst.cardOrder.push(sec.id);
          inst._scrollTo = sec.id;
          openSections.add('gen-item-' + sec.id);
        } else if(item){
          var it = item.itSystem || {};
          var filled = ['manufacturer','model','serialNo','systemVoltage','threshold1','threshold2','responseTime','alarm','trip','localIndication','remoteIndication','result','notes'].some(function(k){ return it[k] && String(it[k]).trim(); }) || item.customResult || item.customNotes;
          if(filled && !confirm('להסיר את בדיקת הזינה הצפה (IT System) עם הנתונים שמולאו?')){ ev.target.checked = true; return; }
          g.inspectionItems = g.inspectionItems.filter(function(x){ return x !== item; });
          inst.cardOrder = (inst.cardOrder || []).filter(function(x){ return x !== item.id; });
        }
        scheduleSave(); render();
      });
      after.parentNode.insertBefore(el, after.nextSibling);
    });
    // בתוך כרטיס ה-IT: תיבת "בדיקת מערכת IT" מיותרת (תמיד מופעל)
    document.querySelectorAll('[data-genitenabled]').forEach(function(cb){
      var sec = (g.inspectionItems || [])[+cb.getAttribute('data-genitenabled')];
      if(sec && sec._it){ var l = cb.closest('label'); if(l) l.style.display = 'none'; }
    });
  }
  function post(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var need = false;
      (G().installations || []).forEach(function(inst){
        if(!inst._g8rcd) return;
        var id = inst._g8rcd; delete inst._g8rcd;
        if(inst.cardOrder && inst.cardOrder.indexOf(id) < 0){ inst.cardOrder.push(id); need = true; }
      });
      if(need){ setTimeout(function(){ render(); }, 0); return; }
      rcdUi(); itBox();
    } catch(err){ console.error('gen8', err); }
  }
  var orig = render;
  render = function(){ pre(); var r = orig.apply(this, arguments); post(); return r; };
  setTimeout(function(){ pre(); post(); }, 0);
})();

/* הדפסה: כרטיס ברירת מחדל שלא נגעו בו לא מודפס; "בדיקה כללית" של מפסק מגן; טבלת זינה צפה (IT System) */
(function(){
  var P = false;
  if(typeof buildGeneralReportBlocks === 'function'){
    var ob = buildGeneralReportBlocks;
    buildGeneralReportBlocks = function(){ P = true; try { return ob.apply(this, arguments); } finally { P = false; } };
  }
  var GC = 'בדיקה כללית: RAMP, 5×IΔn, 2×IΔn, 0.5×IΔn, 1×IΔn';
  if(typeof getOrderedAdditionalTests === 'function'){
    var og = getOrderedAdditionalTests;
    getOrderedAdditionalTests = function(){
      var r = og.apply(this, arguments);
      if(!P || !Array.isArray(r)) return r;
      try {
        return r.filter(function(en){ return !(en && en.data && en.data._dflt); }).map(function(en){
          var s = en && en.data; if(!s || (en.ref && en.ref.type === 'visual')) return en;
          if(s.kind === 'rcd' && s.rcd && s.rcd.generalCheck){
            var c = Object.assign({}, s); c.rcd = Object.assign({}, s.rcd, { generalNotes: GC + (s.rcd.generalNotes ? ' — ' + s.rcd.generalNotes : '') });
            return Object.assign({}, en, { data: c });
          }
          if(s._it && s.itSystem && s.itSystem.enabled) return Object.assign({}, en, { data: Object.assign({}, s, { kind: 'g8it' }) });
          return en;
        });
      } catch(e){ return r; }
    };
  }
  if(typeof buildSingleGenInspectionItemHtml === 'function'){
    var os = buildSingleGenInspectionItemHtml;
    buildSingleGenInspectionItemHtml = function(sec){
      if(!sec || sec.kind !== 'g8it') return os.apply(this, arguments);
      var it = sec.itSystem || {}, e = escapeHtml;
      var rows = [['יצרן', it.manufacturer], ['דגם', it.model], ['מספר סידורי', it.serialNo], ['מתח מערכת', it.systemVoltage],
        ['סף אזעקה ראשון', it.threshold1 ? it.threshold1 + ' ' + (it.threshold1Unit || 'kΩ') : ''], ['סף אזעקה שני', it.threshold2 ? it.threshold2 + ' ' + (it.threshold2Unit || 'kΩ') : ''],
        ['זמן תגובה', it.responseTime], ['Alarm', it.alarm], ['Trip', it.trip], ['חיווי מקומי', it.localIndication], ['חיווי מרחוק', it.remoteIndication],
        ['בדיקות שבוצעו', (it.selectedTests || []).join(', ')], ['תוצאה', it.result || sec.customResult], ['הערות', [it.notes, sec.customNotes].filter(Boolean).join(' — ')]]
        .filter(function(x){ return x[1] && String(x[1]).trim(); });
      if(!rows.length) return { html: '' };
      var BD = 'border:1px solid #9aa9b8; padding:4px 6px; font-size:11px;';
      return { html: '<table style="width:100%; border-collapse:collapse; margin:8px 0; page-break-inside:avoid;"><tr><td colspan="2" style="' + BD + ' background:#1f5f99; color:#fff; font-weight:800; text-align:center;">זינה צפה (IT System) — בדיקת משגוח בידוד</td></tr>'
        + rows.map(function(x){ return '<tr><td style="' + BD + ' background:#f4f7fa; font-weight:700; width:30%;">' + e(x[0]) + '</td><td style="' + BD + '">' + e(String(x[1])) + '</td></tr>'; }).join('') + '</table>' };
    };
  }
})();

/* הזנת חשמל — חלונות כמו בסרטון: "הוסף הזנת חשמל" + מונה בראש, "שכפל הזנה אחרונה" בסוף, כפתורי 🗑 ⧉ ↓ ↑ לכל הזנה,
   גודל מפסק "קטבים × זרם" בשורה אחת, ו"כוונון הגנות" בשתי עמודות בסדר L S / I Ir / Io Isd / Ii G. */
(function(){
  if(typeof render !== 'function') return;
  function G(){ return state.generalElectricalInspectionReport || {}; }
  function fld(box, path){ var el = box.querySelector('[data-customselect="' + path + '"]') || box.querySelector('[data-textpath="' + path + '"]'); return el ? el.closest('.field') : null; }
  function relabel(f, t){ var l = f && f.querySelector('label'); if(l) l.textContent = t; }
  function pair(box, pPath, sPath, title){
    var fp = fld(box, pPath), fs = fld(box, sPath); if(!fp || !fs || fp.parentElement.classList.contains('g8-pairrow')) return null;
    var w = document.createElement('div'); w.className = 'g8-pair'; w.style.cssText = 'grid-column:1 / -1; margin:2px 0 6px;';
    w.innerHTML = (title ? '<div style="font-weight:700; font-size:12.5px; margin-bottom:2px;">' + title + '</div>' : '') + '<div class="g8-pairrow" style="display:flex; align-items:flex-end; gap:6px;"></div>';
    fp.parentNode.insertBefore(w, fp);
    var row = w.lastChild;
    relabel(fp, 'קטבים'); relabel(fs, 'זרם (A)');
    [fp, fs].forEach(function(f){ f.style.flex = '1'; f.style.minWidth = '0'; f.style.margin = '0'; });
    row.appendChild(fp);
    var x = document.createElement('div'); x.textContent = '×'; x.style.cssText = 'font-weight:900; padding:0 2px 12px;'; row.appendChild(x);
    row.appendChild(fs);
    return w;
  }
  var ORDER = ['L','S','I','Ir','Io','Isd','Ii','G'];
  function prot(box, attr, pre){
    var ins = box.querySelectorAll('[' + attr + '^="' + pre + '"]'); if(!ins.length) return;
    var wraps = [], grid = null;
    Array.prototype.forEach.call(ins, function(inp){
      var w = inp.closest('.dc-group-block'); if(!w || w === box) w = inp.closest('label');
      if(!grid) grid = w.parentElement;
      if(w.parentElement === grid) wraps.push({ k: inp.getAttribute(attr).split('|').pop(), w: w, on: inp.checked });
    });
    if(!grid || grid.getAttribute('data-g8')) return;
    grid.setAttribute('data-g8', '1');
    grid.style.display = 'grid'; grid.style.gridTemplateColumns = '1fr 1fr'; grid.style.gap = '6px';
    wraps.sort(function(a, b){ var x = ORDER.indexOf(a.k), y = ORDER.indexOf(b.k); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    wraps.forEach(function(o){
      grid.appendChild(o.w);
      o.w.style.margin = '0'; o.w.style.padding = '2px';
      var lab = o.w.tagName === 'LABEL' ? o.w : o.w.querySelector('label'); if(lab){ lab.style.padding = '6px 10px'; lab.style.margin = '0'; }
      if(ORDER.indexOf(o.k) < 0 && !o.on) o.w.style.display = 'none';
      if(o.w.querySelector('input:not([type=checkbox]), select')) o.w.style.gridColumn = '1 / -1';
    });
  }
  var BTN = 'border:0; border-radius:8px; width:32px; height:30px; padding:0; color:#fff; font-weight:900; font-size:13px; margin:0; cursor:pointer;';
  function run(){
    var insts = G().installations || [];
    insts.forEach(function(inst, idx){
      var items = ((inst.electricalSupplies || {}).items) || [];
      var addBtn = document.querySelector('[data-instaddsupply="' + idx + '"]');
      if(addBtn && !addBtn.getAttribute('data-g8')){
        addBtn.setAttribute('data-g8', '1');
        var cont = addBtn.parentElement;
        var top = document.createElement('div');
        top.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px; margin:6px 0 10px;';
        top.innerHTML = '<button type="button" style="background:#f39c12; color:#fff; border:0; border-radius:10px; padding:9px 14px; font-weight:800; font-size:13.5px;">➕ הוסף הזנת חשמל</button>'
          + '<span style="background:#e3f0fb; color:#1f5f99; border-radius:20px; padding:5px 12px; font-weight:800; font-size:12.5px;">הזנות: ' + items.length + '</span>';
        top.querySelector('button').addEventListener('click', function(){ addBtn.click(); });
        var head = cont.querySelector(':scope > .dc-group-head');
        if(head && head.nextSibling) cont.insertBefore(top, head.nextSibling); else cont.insertBefore(top, cont.firstChild);
        addBtn.style.display = 'none';
        if(items.length){
          var dup = document.createElement('button'); dup.type = 'button';
          dup.style.cssText = 'display:block; margin:12px auto 4px; background:#f39c12; color:#fff; border:0; border-radius:10px; padding:9px 18px; font-weight:800; font-size:13.5px;';
          dup.textContent = '📋 שכפל הזנה אחרונה';
          dup.addEventListener('click', function(){
            var b = document.querySelector('[data-duprow="generalElectricalInspectionReport.installations.' + idx + '.electricalSupplies.items|' + (items.length - 1) + '"]');
            if(b) b.click();
          });
          addBtn.parentNode.insertBefore(dup, addBtn);
        }
      }
      items.forEach(function(sup, i){
        var sp = 'generalElectricalInspectionReport.installations.' + idx + '.electricalSupplies.items';
        var del = document.querySelector('[data-delrow="' + sp + '|' + i + '"]'); if(!del) return;
        var box = del.closest('.dc-group-block'); if(!box || box.getAttribute('data-g8s')) return;
        box.setAttribute('data-g8s', '1');
        var p = sp + '.' + i;
        // כפתורים
        var dupb = box.querySelector('[data-duprow="' + sp + '|' + i + '"]');
        del.textContent = '🗑'; del.style.cssText = BTN + ' background:#e74c3c;';
        if(dupb){ dupb.textContent = '📋'; dupb.style.cssText = BTN + ' background:#f39c12;'; }
        var hd = del.closest('.dc-group-head');
        if(hd){ hd.style.flexWrap = 'wrap'; hd.style.gap = '6px'; var h3 = hd.querySelector('h3'); if(h3){ h3.style.whiteSpace = 'nowrap'; h3.style.flex = '1 0 auto'; } }
        del.parentNode.style.display = 'flex'; del.parentNode.style.flexWrap = 'nowrap'; del.parentNode.style.gap = '4px';
        [['↓', 1], ['↑', -1]].forEach(function(d){
          var b = document.createElement('button'); b.type = 'button'; b.textContent = d[0];
          var j = i + d[1], ok = j >= 0 && j < items.length;
          b.disabled = !ok; b.style.cssText = BTN + ' background:#3498db;' + (ok ? '' : 'opacity:.35;');
          b.addEventListener('click', function(){ if(!ok) return; var t = items[i]; items[i] = items[j]; items[j] = t; scheduleSave(); render(); });
          del.parentNode.appendChild(b);
        });
        // קטבים × זרם
        pair(box, p + '.mainBreakerPoles', p + '.mainBreakerSize', 'גודל מפסק ראשי:');
        var fpair = pair(box, p + '.powerSource.poles', p + '.powerSource.breakerSize', 'גודל מפסק מזין:');
        if(fpair){
          var after = fpair;
          ['powerSource.breakerType','powerSource.description','powerSource.circuitNumber','powerSource.manufacturer'].forEach(function(k){
            var f = fld(box, p + '.' + k); if(f && f.parentNode === fpair.parentNode){ fpair.parentNode.insertBefore(f, after.nextSibling); after = f; }
          });
        }
        pair(box, p + '.connectionSizePoles', p + '.connectionSize', '');
        // כוונון הגנות
        prot(box, 'data-instsupplybreakerprot', idx + '|' + i + '|');
        prot(box, 'data-instsupplyprot', idx + '|' + i + '|');
      });
    });
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); try { if(getReportType() === 'GENERAL') run(); } catch(e){ console.error('gen8 sup', e); } return r; };
  setTimeout(function(){ try { if(getReportType() === 'GENERAL') run(); } catch(e){} }, 0);
})();
