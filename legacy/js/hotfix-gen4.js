/* דוח כללי: הכל פתוח — כל כרטיס, תת-כותרת, מתקן, הזנה ובדיקה נפתחים אוטומטית בפעם הראשונה שהם מופיעים
   (אפשר עדיין לצמצם ידנית; אחרי טעינה מחדש הכל שוב פתוח). */
(function(){
  if(typeof render !== 'function') return;
  var seen = {}, busy = false;
  function openAll(){
    if(busy) return false;
    try {
      if(getReportType() !== 'GENERAL') return false;
      var changed = false, g = state.generalElectricalInspectionReport || {};
      document.querySelectorAll('.card[data-key]').forEach(function(c){
        var k = 'C|' + c.getAttribute('data-key');
        if(!seen[k]){ seen[k] = 1; if(!openSections.has(c.getAttribute('data-key'))){ openSections.add(c.getAttribute('data-key')); changed = true; } }
      });
      document.querySelectorAll('.card[data-key] .subhead').forEach(function(sh){
        var key = sh.closest('.card').getAttribute('data-key') + '|' + sh.textContent.trim();
        if(!seen['S|' + key]){ seen['S|' + key] = 1; if(!openSubheads.has(key)){ openSubheads.add(key); changed = true; } }
      });
      (g.installations || []).forEach(function(inst){
        if(seen['I|' + inst.id]) return; seen['I|' + inst.id] = 1;
        if(inst.collapsed){ inst.collapsed = false; changed = true; }
        ['visual','insulation','grounding','loop','deficiencies'].forEach(function(t){ if(collapsedInstTests.has(inst.id + '-' + t)){ collapsedInstTests.delete(inst.id + '-' + t); changed = true; } });
        ((inst.electricalSupplies || {}).items || []).forEach(function(s){ if(s.collapsed){ s.collapsed = false; changed = true; } });
        ((inst.testedEquipment || {}).items || []).forEach(function(s){ if(s.collapsed){ s.collapsed = false; changed = true; } });
      });
      ((g.boards || {}).tables || []).forEach(function(t, i){ var k = 'T|' + i; if(!seen[k]){ seen[k] = 1; if(!t.open){ t.open = true; changed = true; } } });
      return changed;
    } catch(e){ return false; }
  }
  var orig = render;
  render = function(){
    var r = orig.apply(this, arguments);
    if(openAll()){ busy = true; try { orig.apply(this, arguments); } finally { busy = false; } openAll(); }
    return r;
  };
  setTimeout(function(){ if(openAll()) render(); }, 0);
})();

/* דוח כללי — כרטיס מתקן כמו בסרטון:
   כותרת כהה "#N מתקן/לוח/חדר" עם שכפול / ↓ / ↑ / מחיקה / צמצום,
   "פרטי מתקן בסיסיים" (הצג כותרת + שייך לרשימת לוחות בראש), תוויות "לוח חשמל: / ציוד נבדק: / הזנות חשמל למתקן/לוח:" עם (מופעל)/(לא מופעל),
   כרטיס "רציפות הארקה" כברירת מחדל, וכרטיסי לולאת תקלה ריקים לא מוצגים (מופיעים כשממלאים או בוחרים "לולאת תקלה"). */
(function(){
  if(typeof render !== 'function') return;
  var hidden = {};
  function G(){ return state.generalElectricalInspectionReport || {}; }
  function pre(){
    try {
      if(getReportType() !== 'GENERAL') return;
      (G().installations || []).forEach(function(inst){
        if(!inst._gndInit){
          inst._gndInit = true;
          if(!(inst.groundingContinuity || []).length && typeof makeInstallationGroundingRow === 'function'){
            var r = makeInstallationGroundingRow(); r.point = 'רציפות הארקה'; inst.groundingContinuity = [r];
          }
        }
      });
    } catch(e){}
  }
  var BTN = 'border:0; border-radius:8px; padding:7px 12px; font-weight:800; font-size:13px; color:#fff; cursor:pointer;';
  function post(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var g = G(), insts = g.installations || [];
      insts.forEach(function(inst, idx){
        var box = document.querySelector('.dc-group-block[data-instid="' + inst.id + '"]');
        if(!box || box.getAttribute('data-g4')) return;
        box.setAttribute('data-g4', '1');
        var head = box.querySelector(':scope > .dc-group-head');
        if(head){
          var dup = head.querySelector('[data-instdup]'), del = head.querySelector('[data-instdel]');
          var bar = document.createElement('div');
          bar.style.cssText = 'background:#1f2d3d; color:#fff; border-radius:12px; padding:12px; margin:-2px -2px 12px; -webkit-print-color-adjust:exact;';
          bar.innerHTML = '<div style="text-align:center; font-weight:900; font-size:16px; margin-bottom:10px;">🏢 #' + (idx + 1) + ' מתקן/לוח/חדר' + (inst.installationName ? ' — ' + escapeHtml(inst.installationName) : '') + '</div>'
            + '<div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">'
            + '<button type="button" data-g="dup" style="' + BTN + ' background:#16a5a5;">⧉ שכפול</button>'
            + '<button type="button" data-g="down" style="' + BTN + ' background:#7f8c8d;"' + (idx === insts.length - 1 ? ' disabled' : '') + '>↓</button>'
            + '<button type="button" data-g="up" style="' + BTN + ' background:#7f8c8d;"' + (idx === 0 ? ' disabled' : '') + '>↑</button>'
            + '<button type="button" data-g="del" style="' + BTN + ' background:#e74c3c;">🗑 מחיקה</button>'
            + '<button type="button" data-g="col" style="' + BTN + ' background:#f39c12;">' + (hidden[inst.id] ? '▼ הרחבה' : '▲ צמצום') + '</button></div>';
          bar.querySelector('[data-g=dup]').addEventListener('click', function(){ if(dup) dup.click(); });
          bar.querySelector('[data-g=del]').addEventListener('click', function(){ if(del) del.click(); });
          function mv(d){ var j = idx + d; if(j < 0 || j >= insts.length) return; var t = insts[idx]; insts[idx] = insts[j]; insts[j] = t; scheduleSave(); render(); }
          bar.querySelector('[data-g=up]').addEventListener('click', function(){ mv(-1); });
          bar.querySelector('[data-g=down]').addEventListener('click', function(){ mv(1); });
          bar.querySelector('[data-g=col]').addEventListener('click', function(){ hidden[inst.id] = !hidden[inst.id]; render(); });
          head.style.display = 'none';
          head.parentNode.insertBefore(bar, head);
          if(hidden[inst.id]){ Array.prototype.forEach.call(box.children, function(ch){ if(ch !== bar) ch.style.display = 'none'; }); return; }
        }
        // פרטי מתקן בסיסיים — שתי תיבות הסימון בראש
        var grid = box.querySelector(':scope > .grid2');
        if(grid){
          var sh = document.createElement('div');
          sh.style.cssText = 'font-weight:800; font-size:14px; margin:4px 0 6px;';
          sh.textContent = '📋 פרטי מתקן בסיסיים';
          grid.parentNode.insertBefore(sh, grid);
          ['showTitleInReport','linkToBoardsList'].forEach(function(k){
            var cb = box.querySelector('input[data-instcheck="' + idx + '|' + k + '"]');
            var lab = cb && cb.closest('label');
            if(lab){ lab.style.marginBottom = '6px'; grid.parentNode.insertBefore(lab, grid); }
          });
        }
        // תוויות מעל המודולים + (מופעל)/(לא מופעל)
        [['electricalBoard.enabled','לוח חשמל:'],['testedEquipment.enabled','ציוד נבדק:'],['electricalSupplies.enabled','הזנות חשמל למתקן/לוח:'],['upsTestsEnabled','UPS / אל-פסק:']].forEach(function(p){
          var cb = box.querySelector('input[data-instcheck="' + idx + '|' + p[0] + '"]');
          var lab = cb && cb.closest('label'); if(!lab) return;
          var t = document.createElement('div'); t.style.cssText = 'font-weight:800; font-size:13.5px; margin:12px 0 4px;'; t.textContent = p[1];
          lab.parentNode.insertBefore(t, lab);
          var sp = lab.querySelector('span'); if(sp){ var s = document.createElement('small'); s.style.cssText = 'margin-inline-start:6px; font-weight:600; color:' + (cb.checked ? '#2ecc71' : '#95a5a6') + ';'; s.textContent = cb.checked ? '(מופעל)' : '(לא מופעל)'; sp.appendChild(s); }
        });
        // כרטיסי לולאת תקלה ריקים — מוסתרים
        (inst.loopTests || []).forEach(function(r){
          var has = r._show || r.Z || r.Isc || r.status || r.notes;
          if(has || !r._cid) return;
          var c = box.querySelector('.g3-card[data-cid="' + r._cid + '"]'); if(c) c.style.display = 'none';
        });
      });
    } catch(err){ console.error('gen4 inst', err); }
  }
  // בחירת "לולאת תקלה" מהרשימה — הכרטיס החדש יוצג גם כשהוא ריק
  document.addEventListener('change', function(ev){
    var s = ev.target; if(!s || !s.classList || !s.classList.contains('gen-addtest-end') || s.value !== 'לולאת תקלה') return;
    try {
      var box = s.closest('.dc-group-block[data-instid]'); var id = box && box.getAttribute('data-instid');
      var inst = (G().installations || []).filter(function(x){ return x.id === id; })[0]; if(!inst) return;
      var n = (inst.loopTests || []).length;
      setTimeout(function(){ (inst.loopTests || []).slice(n).forEach(function(r){ r._show = true; }); render(); }, 0);
    } catch(e){}
  }, true);
  var orig = render;
  render = function(){ pre(); var r = orig.apply(this, arguments); post(); return r; };
  setTimeout(function(){ pre(); post(); }, 0);
})();
