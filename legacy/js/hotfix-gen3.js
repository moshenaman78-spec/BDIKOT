/* דוח כללי — "סעיפי בדיקה" כמו בסרטון (VLF): כל הבדיקות של המתקן ככרטיסים ברשימה אחת
   (רציפות הארקה, התנגדות בידוד, לולאת תקלה, בדיקות נוספות, מפסק מגן, ממסר זליגה),
   ובסוף הרשימה "בחר סוג בדיקה להוספה". כל כרטיס: ✕ מחיקה, ⊕ שכפול, ↑ ↓ הזזה, שדות, סטטוס, הערות.
   הסעיפים הנפרדים 4 / 5.1 / 5.2 / 5.3 מוסתרים — הנתונים נשמרים באותם מערכים בדיוק (ה-PDF לא משתנה).
   inst.cardOrder = סדר הכרטיסים (מזהים). */
(function(){
  if(typeof render !== 'function' || typeof ADDITIONAL_TEST_TYPES === 'undefined') return;
  var STATUS = ['תקין','לא תקין','N.R','N.C','N.A'];
  var STATUS_LBL = { 'תקין':'✔ תקין', 'לא תקין':'✗ לא תקין', 'N.R':'N.R לא רלוונטי', 'N.C':'N.C לא נבדק', 'N.A':'N.A לא ישים', 'לא בוצע':'לא בוצע' };
  var INS_POINTS = (typeof GENERAL_INSULATION_TEST_NAMES !== 'undefined') ? GENERAL_INSULATION_TEST_NAMES.filter(function(x){ return x !== 'אחר'; }) : ['L1/L2/L3-PE','L1/L2/L3-N','N-PE'];
  var INS_UNITS = (typeof GENERAL_INSULATION_UNITS !== 'undefined') ? GENERAL_INSULATION_UNITS : ['kΩ','MΩ','GΩ'];
  var INS_SIGNS = (typeof GENERAL_INSULATION_SIGNS !== 'undefined') ? GENERAL_INSULATION_SIGNS : ['=','>','≥','<'];
  var LOOP_POINTS = (typeof GENERAL_LOOP_TEST_POINTS !== 'undefined') ? GENERAL_LOOP_TEST_POINTS : ['L1-PE','L2-PE','L3-PE','L1-N','L2-N','L3-N'];
  function G(){ return state.generalElectricalInspectionReport; }
  function uid(){ return (typeof makePanelId === 'function') ? makePanelId() : ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)); }
  function ensureIds(inst){
    ['insulationTests','groundingContinuity','loopTests'].forEach(function(k){ (inst[k] || []).forEach(function(r){ if(!r._cid) r._cid = uid(); }); });
    (inst.visualChecks || []).forEach(function(r){ if(!r.id) r.id = uid(); });
  }
  function ownedItems(g, inst, idx){
    var claimed = {};
    (g.installations || []).forEach(function(x){ (x.endTestIds || []).concat(x.cardOrder || []).forEach(function(id){ claimed[id] = x.id; }); });
    return (g.inspectionItems || []).filter(function(sec){
      if(sec.kind !== 'rcd' && sec.kind !== 'leakageRelay' && sec.kind !== 'custom') return false;
      if(claimed[sec.id]) return claimed[sec.id] === inst.id;
      return idx === 0;
    });
  }
  // כל הכרטיסים של המתקן לפי הסדר: קודם לפי cardOrder, ואחריהם כל מה שלא ברשימה (רציפות, בידוד, לולאה, נוספות, מפסקים)
  function cards(g, inst, idx){
    ensureIds(inst);
    var all = [];
    (inst.groundingContinuity || []).forEach(function(r){ all.push({ t:'gnd', id:r._cid, row:r, arr:'groundingContinuity' }); });
    (inst.insulationTests || []).forEach(function(r){ all.push({ t:'ins', id:r._cid, row:r, arr:'insulationTests' }); });
    (inst.loopTests || []).forEach(function(r){ all.push({ t:'loop', id:r._cid, row:r, arr:'loopTests' }); });
    (inst.visualChecks || []).forEach(function(r){ all.push({ t:'vis', id:r.id, row:r, arr:'visualChecks' }); });
    ownedItems(g, inst, idx).forEach(function(sec){ all.push({ t:'item', id:sec.id, sec:sec }); });
    var byId = {}; all.forEach(function(c){ byId[c.id] = c; });
    var seen = {}, order = (inst.cardOrder || []).filter(function(id){ if(!byId[id] || seen[id]) return false; seen[id] = 1; return true; });
    all.forEach(function(c){ if(!seen[c.id]) order.push(c.id); });
    inst.cardOrder = order;
    return order.map(function(id){ return byId[id]; });
  }
  function addCard(inst, label){
    var g = G(), t = null;
    ADDITIONAL_TEST_TYPES.forEach(function(x){ if(x.label === label) t = x; });
    if(!t) return;
    var idx = g.installations.indexOf(inst);
    cards(g, inst, idx);
    var kind = t.specialKind || (label === 'מפסק מגן' ? 'rcd' : '');
    var newId;
    if(kind === 'rcd' || kind === 'leakageRelay'){
      var sec = makeGeneralInspectionSection(kind);
      g.inspectionItems.push(sec); newId = sec.id;
    } else if(label === 'התנגדות בידוד'){
      var r1 = makeInstallationInsulationRow(); r1._cid = uid(); r1.sign = '>'; inst.insulationTests.push(r1); newId = r1._cid;
    } else if(label === 'רציפות'){
      var r2 = makeInstallationGroundingRow(); r2._cid = uid(); r2.point = 'רציפות הארקה'; inst.groundingContinuity.push(r2); newId = r2._cid;
    } else if(label === 'לולאת תקלה'){
      var r3 = makeInstallationLoopTestRow(); r3._cid = uid(); inst.loopTests.push(r3); newId = r3._cid;
    } else {
      var r4 = Object.assign(makeInstallationVisualCheckRow(), { description: label }); inst.visualChecks.push(r4); newId = r4.id;
    }
    if(inst.cardOrder.indexOf(newId) < 0) inst.cardOrder.push(newId);
    inst._scrollTo = newId;
    scheduleSave(); render();
  }
  function removeCard(inst, c){
    var g = G();
    if(c.t === 'item') g.inspectionItems = g.inspectionItems.filter(function(x){ return x.id !== c.id; });
    else { var a = inst[c.arr]; var k = a.indexOf(c.row); if(k > -1) a.splice(k, 1); }
    inst.cardOrder = (inst.cardOrder || []).filter(function(x){ return x !== c.id; });
    scheduleSave(); render();
  }
  function dupCard(inst, c){
    var g = G(), copy, newId;
    if(c.t === 'item'){
      copy = JSON.parse(JSON.stringify(c.sec)); copy.id = uid(); g.inspectionItems.push(copy); newId = copy.id;
    } else {
      copy = JSON.parse(JSON.stringify(c.row));
      if(c.t === 'vis'){ copy.id = uid(); newId = copy.id; } else { copy._cid = uid(); newId = copy._cid; }
      var a = inst[c.arr]; a.splice(a.indexOf(c.row) + 1, 0, copy);
    }
    var o = inst.cardOrder; o.splice(o.indexOf(c.id) + 1, 0, newId);
    scheduleSave(); render();
  }
  function moveCard(inst, c, d){
    var o = inst.cardOrder, k = o.indexOf(c.id), j = k + d;
    if(k < 0 || j < 0 || j >= o.length) return;
    o[k] = o[j]; o[j] = c.id;
    scheduleSave(); render();
  }
  function paintStatus(sel){
    var v = sel.value;
    sel.style.background = !v ? '#fff3b0' : v === 'לא תקין' ? '#fde2e2' : '#e3f6ea';
    sel.style.color = !v ? '#6b5300' : v === 'לא תקין' ? '#9b1c1c' : '#16613a';
    sel.style.borderColor = !v ? '#e0c040' : v === 'לא תקין' ? '#e08080' : '#7cc79a';
  }
  var IN = 'width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--line, #c9d3dd); box-sizing:border-box; font-size:14px;';
  function opt(list, val, ph){
    var h = ph != null ? '<option value="">' + escapeHtml(ph) + '</option>' : '';
    var has = false;
    list.forEach(function(o){ if(o === val) has = true; h += '<option value="' + escapeAttr(o) + '"' + (o === val ? ' selected' : '') + '>' + escapeHtml(STATUS_LBL[o] && ph === 'יש לעדכן סטטוס' ? STATUS_LBL[o] : o) + '</option>'; });
    if(val && !has) h += '<option value="' + escapeAttr(val) + '" selected>' + escapeHtml(STATUS_LBL[val] || val) + '</option>';
    return h;
  }
  function bind(el, row, key, rerender){
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function(){ row[key] = el.value; scheduleSave(); if(rerender) render(); });
  }
  function field(label, html){ return '<div style="flex:1; min-width:0;"><div style="font-size:11.5px; color:var(--text-dim); margin-bottom:3px;">' + label + '</div>' + html + '</div>'; }
  function buildCard(inst, c, isFirst, isLast){
    var el = document.createElement('div');
    el.className = 'g3-card';
    el.setAttribute('data-cid', c.id);
    el.style.cssText = 'border:2px solid #3a7bd5; border-radius:12px; padding:10px; margin:0 0 12px; background:var(--card, #fff);';
    var title = c.t === 'gnd' ? 'רציפות הארקה' : c.t === 'ins' ? ('התנגדות בידוד ' + (c.row.point || '')) : c.t === 'loop' ? ('לולאת תקלה ' + (c.row.point || '')) : c.t === 'vis' ? '' :
      (c.sec.kind === 'rcd' ? 'מפסק מגן' : c.sec.kind === 'leakageRelay' ? 'ממסר זליגה / מפסק משולב פחת' : (c.sec.title || 'בדיקה'));
    var B = 'border:0; border-radius:50%; width:30px; height:30px; color:#fff; font-weight:900; font-size:14px;';
    el.innerHTML = '<div class="g3-title" style="font-weight:800; font-size:14.5px; text-align:center; border:1px solid var(--line, #c9d3dd); border-radius:8px; padding:8px; margin-bottom:8px;">' + escapeHtml(title) + '</div>'
      + '<div style="display:flex; gap:6px; margin-bottom:8px;">'
      + '<button type="button" data-a="del" title="מחק" style="' + B + ' background:#e74c3c;">✕</button>'
      + '<button type="button" data-a="dup" title="שכפל" style="' + B + ' background:#27ae60;">⊕</button>'
      + '<button type="button" data-a="up" title="הזז מעלה" ' + (isFirst ? 'disabled' : '') + ' style="' + B + ' background:#3498db; border-radius:6px;' + (isFirst ? 'opacity:.35;' : '') + '">↑</button>'
      + '<button type="button" data-a="down" title="הזז מטה" ' + (isLast ? 'disabled' : '') + ' style="' + B + ' background:#3498db; border-radius:6px;' + (isLast ? 'opacity:.35;' : '') + '">↓</button>'
      + '</div><div class="g3-body"></div>';
    el.querySelector('[data-a=del]').addEventListener('click', function(){ if(confirm('למחוק את הבדיקה?')) removeCard(inst, c); });
    el.querySelector('[data-a=dup]').addEventListener('click', function(){ dupCard(inst, c); });
    el.querySelector('[data-a=up]').addEventListener('click', function(){ moveCard(inst, c, -1); });
    el.querySelector('[data-a=down]').addEventListener('click', function(){ moveCard(inst, c, 1); });
    var body = el.querySelector('.g3-body'), r = c.row;
    if(c.t === 'item'){ return el; }
    var h = '';
    if(c.t === 'vis'){
      var tb = el.querySelector('.g3-title'); tb.style.padding = '0'; tb.style.border = '0';
      tb.innerHTML = '<input data-k="description" style="' + IN + ' font-weight:800; text-align:center;" value="' + escapeAttr(r.description || '') + '" placeholder="שם הבדיקה">';
      bind(tb.querySelector('input'), r, 'description', false);
    } else if(c.t === 'gnd'){
      h += '<input data-k="point" style="' + IN + ' margin-bottom:8px;" value="' + escapeAttr(r.point || '') + '" placeholder="נקודת בדיקה (למשל: פס הארקה - גוף לוח)">';
      h += '<div style="display:flex; gap:8px; margin-bottom:8px;">' + field('ערך', '<input data-k="value" inputmode="decimal" style="' + IN + '" value="' + escapeAttr(r.value || '') + '" placeholder="0">')
        + field('יחידה', '<select data-k="unit" style="' + IN + '">' + opt(['Ω','mΩ'], r.unit || 'Ω') + '</select>') + '</div>';
    } else if(c.t === 'ins'){
      h += '<div style="font-size:12px; font-weight:700; background:#eef3f8; border-radius:6px; padding:4px 8px; margin-bottom:6px; text-align:left; direction:ltr;">RIso&gt;</div>';
      h += '<select data-k="point" data-rr="1" style="' + IN + ' margin-bottom:6px;">' + opt(INS_POINTS, r.point, 'בחר נקודת בדיקה') + '</select>';
      h += '<div style="display:flex; gap:8px; margin-bottom:8px;">' + field('ערך', '<input data-k="value" inputmode="decimal" style="' + IN + '" value="' + escapeAttr(r.value || '') + '" placeholder="999">')
        + field('סימן', '<select data-k="sign" style="' + IN + '">' + opt(INS_SIGNS, r.sign || '') + '</select>')
        + field('יחידה', '<select data-k="unit" style="' + IN + '">' + opt(INS_UNITS, r.unit || 'MΩ') + '</select>') + '</div>';
    } else if(c.t === 'loop'){
      h += '<select data-k="point" data-rr="1" style="' + IN + ' margin-bottom:6px;">' + opt(LOOP_POINTS, r.point, 'בחר נקודת בדיקה') + '</select>';
      h += '<div style="display:flex; gap:8px; margin-bottom:6px;">' + field('Z - עכבה', '<input data-k="Z" inputmode="decimal" style="' + IN + '" value="' + escapeAttr(r.Z || '') + '">')
        + field('יחידה', '<select data-k="ZUnit" style="' + IN + '">' + opt(['mΩ','Ω'], r.ZUnit || 'mΩ') + '</select>') + '</div>';
      h += '<div style="display:flex; gap:8px; margin-bottom:8px;">' + field('Isc - זרם תקלה', '<input data-k="Isc" inputmode="decimal" style="' + IN + '" value="' + escapeAttr(r.Isc || '') + '">')
        + field('יחידה', '<select data-k="IscUnit" style="' + IN + '">' + opt(['A','kA'], r.IscUnit || 'kA') + '</select>') + '</div>';
    }
    h += '<select data-k="status" class="g3-status" style="' + IN + ' font-weight:700; text-align:center;">' + opt(STATUS, r.status || '', 'יש לעדכן סטטוס') + '</select>';
    h += '<textarea data-k="notes" placeholder="הערות והסברים..." style="' + IN + ' min-height:58px; margin-top:8px;"></textarea>';
    body.innerHTML = h;
    body.querySelector('textarea').value = r.notes || '';
    body.querySelectorAll('[data-k]').forEach(function(x){ bind(x, r, x.getAttribute('data-k'), !!x.getAttribute('data-rr')); });
    var st = body.querySelector('.g3-status'); paintStatus(st); st.addEventListener('change', function(){ paintStatus(st); });
    return el;
  }
  function notesFold(inst, idx){
    var d = document.createElement('details');
    d.style.cssText = 'margin:4px 0 10px; border:1px dashed var(--line, #c9d3dd); border-radius:10px; padding:6px 10px;';
    var flds = [['insulationTestLocation','מיקום ביצוע בדיקת בידוד'],['groundingContinuityTestLocation','מיקום ביצוע בדיקת רציפות'],['insulationSectionNotes','הערות לבדיקת בידוד'],['groundingContinuitySectionNotes','הערות לבדיקת רציפות'],['additionalTestsSectionNotes','הערות לבדיקות נוספות']];
    d.innerHTML = '<summary style="cursor:pointer; font-size:13px; font-weight:700;">מיקומי בדיקה והערות לסעיפים (אופציונלי)</summary>'
      + flds.map(function(f){ return '<div style="margin-top:8px;"><div style="font-size:11.5px; color:var(--text-dim);">' + f[1] + '</div><textarea data-f="' + f[0] + '" style="' + IN + ' min-height:40px;"></textarea></div>'; }).join('');
    d.querySelectorAll('textarea').forEach(function(t){ var k = t.getAttribute('data-f'); t.value = inst[k] || ''; t.addEventListener('input', function(){ inst[k] = t.value; scheduleSave(); }); });
    var any = flds.some(function(f){ return inst[f[0]] && String(inst[f[0]]).trim(); }); if(any) d.open = true;
    return d;
  }
  function inject(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var g = G(), insts = (g || {}).installations || [];
      insts.forEach(function(inst, idx){
        var blk = document.getElementById('insttest-' + inst.id + '-insulation') || document.getElementById('insttest-' + inst.id + '-visual');
        if(!blk || !blk.parentNode) return;
        if(blk.previousElementSibling && blk.previousElementSibling.classList.contains('gen-tests-cards')) return;
        var list = cards(g, inst, idx);
        var wrap = document.createElement('div');
        wrap.className = 'gen-tests-cards dc-group-block';
        wrap.style.cssText = 'border-color:#3a7bd5; margin-top:14px;';
        wrap.innerHTML = '<div class="subhead" style="margin-top:0;">🔬 סעיפי בדיקה</div>';
        list.forEach(function(c, k){
          var el = buildCard(inst, c, k === 0, k === list.length - 1);
          if(c.t === 'item'){
            var btn = document.querySelector('[data-geninspdelbyid="' + c.id + '"]');
            var outer = btn && btn.parentElement && btn.parentElement.parentElement;
            if(outer){ if(outer.firstElementChild) outer.firstElementChild.style.display = 'none'; outer.style.borderBottom = '0'; el.querySelector('.g3-body').appendChild(outer); }
          }
          wrap.appendChild(el);
        });
        if(!list.length){ var e0 = document.createElement('div'); e0.style.cssText = 'font-size:12.5px; color:var(--text-dim); text-align:center; padding:6px;'; e0.textContent = 'עדיין אין בדיקות — בחר סוג בדיקה מהרשימה'; wrap.appendChild(e0); }
        var sel = document.createElement('select');
        sel.className = 'gen-addtest-end';
        sel.style.cssText = 'width:100%; padding:11px 12px; font-size:14.5px; font-weight:800; border-radius:10px; border:2px solid #3a7bd5; margin-top:4px;';
        var html = '<option value="">בחר סוג בדיקה להוספה</option>';
        ADDITIONAL_TEST_TYPES.forEach(function(t){ if(t.specialKind === 'rcd') return; html += '<option value="' + escapeAttr(t.label) + '">' + escapeHtml(t.label) + '</option>'; });
        html += '<option value="__more__">סעיף מותאם…</option>';
        sel.innerHTML = html;
        sel.addEventListener('change', function(){
          var v = sel.value; if(!v) return;
          if(v === '__more__'){ sel.value = ''; var name = prompt('שם הסעיף:'); if(name && name.trim()){ var r = Object.assign(makeInstallationVisualCheckRow(), { description: name.trim() }); inst.visualChecks.push(r); cards(g, inst, idx); inst._scrollTo = r.id; scheduleSave(); render(); } return; }
          addCard(inst, v);
        });
        wrap.appendChild(sel);
        wrap.appendChild(notesFold(inst, idx));
        blk.parentNode.insertBefore(wrap, blk);
        ['insulation','visual','grounding','loop'].forEach(function(k){ var b = document.getElementById('insttest-' + inst.id + '-' + k); if(b) b.style.display = 'none'; });
        var qn = wrap.parentNode.querySelector('.inst-quicknav'); if(qn) qn.style.display = 'none';
        if(inst._scrollTo){
          var tgt = wrap.querySelector('[data-cid="' + inst._scrollTo + '"]'); delete inst._scrollTo;
          if(tgt) setTimeout(function(){ try { tgt.scrollIntoView({ block:'center' }); } catch(e){} }, 30);
        }
      });
    } catch(err){ console.error('gen3 cards', err); }
  }
  function preOpen(){
    try {
      var g = G(); if(!g || getReportType() !== 'GENERAL') return;
      (g.installations || []).forEach(function(inst){ ['insulation','visual','grounding','loop'].forEach(function(k){ collapsedInstTests.delete(inst.id + '-' + k); }); });
      (g.inspectionItems || []).forEach(function(x){ if(x.kind === 'rcd' || x.kind === 'leakageRelay') openSections.add('gen-item-' + x.id); });
      openSubheads.add('gen-installations|סוגי בדיקות');
    } catch(e){}
  }
  var orig = render;
  render = function(){ preOpen(); var r = orig.apply(this, arguments); inject(); return r; };
  setTimeout(function(){ preOpen(); inject(); }, 0);
})();

/* ממסר זליגה / מפסק משולב פחת: תיבת "✓ בדיקה כללית" (כמו בסרטון) — מסומן = כל סוגי הבדיקות יוצגו ב-PDF */
(function(){
  if(typeof render !== 'function') return;
  function inject(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var items = (state.generalElectricalInspectionReport || {}).inspectionItems || [];
      document.querySelectorAll('[data-genleakclear]').forEach(function(btn){
        var idx = parseInt(btn.getAttribute('data-genleakclear'), 10), sec = items[idx];
        if(!sec || !sec.leakageRelay) return;
        var first = document.querySelector('[data-genleaktypecb^="' + idx + '|"]'); if(!first) return;
        var block = first.closest('.dc-group-block'); if(!block) return;
        var head = block.previousElementSibling; var anchor = (head && head.classList.contains('subhead')) ? head : block;
        if(anchor.previousElementSibling && anchor.previousElementSibling.classList.contains('gen-leak-general')) return;
        var lr = sec.leakageRelay, on = !!lr.generalCheck;
        var box = document.createElement('div');
        box.className = 'gen-leak-general';
        box.style.cssText = 'margin:10px 0 4px;';
        box.innerHTML = '<label class="decl-item ' + (on ? 'on' : '') + '"><input type="checkbox" ' + (on ? 'checked' : '') + '><span><b>✓ בדיקה כללית</b></span></label>'
          + '<div style="font-size:11.5px; color:var(--text-dim); background:rgba(120,140,160,.12); border-radius:8px; padding:6px 10px; margin-top:4px;">סימון אפשרות זו יציג את כל סוגי הבדיקות ב-PDF</div>';
        box.querySelector('input').addEventListener('change', function(ev){
          lr.generalCheck = !!ev.target.checked;
          scheduleSave(); render();
        });
        anchor.parentNode.insertBefore(box, anchor);
      });
    } catch(err){ console.error('gen3 leak', err); }
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); inject(); return r; };
  setTimeout(inject, 0);
})();
