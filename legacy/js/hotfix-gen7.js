/* דוח כללי — כמו בסרטון: מיד אחרי "בחר סוג בדיקה להוספה" של המתקן מגיעים
   "רישום ובדיקה של יציאות לוח החשמל" (07) ו"בדיקת מעגלים סופיים" (08), ורק אחריהם פירוט/תמונות של המתקן.
   הזזת תצוגה בלבד — הנתונים וההדפסה לא משתנים. */
(function(){
  if(typeof render !== 'function') return;
  function move(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var insts = (state.generalElectricalInspectionReport || {}).installations || [];
      if(!insts.length) return;
      var last = insts[insts.length - 1];
      var box = document.querySelector('.dc-group-block[data-instid="' + last.id + '"]'); if(!box) return;
      var anchor = box.querySelector('.gen-tests-cards'); if(!anchor) return;
      var after = anchor;
      ['gen-boards','gen-finalcircuits'].forEach(function(k){
        var c = document.querySelector('.card[data-key="' + k + '"]'); if(!c) return;
        if(c.parentNode !== after.parentNode || c.previousElementSibling !== after){
          c.style.margin = '14px 0';
          after.parentNode.insertBefore(c, after.nextSibling);
        }
        // כמו בסרטון: רק תיבת הסימון ("רישום ובדיקה של יציאות מלוח החשמל" / "בדיקת מעגלים סופיים") בלי כותרת הסעיף
        if(!openSections.has(k)){ openSections.add(k); setTimeout(function(){ render(); }, 0); }
        var hd = c.querySelector(':scope > .card-head'); if(hd) hd.style.display = 'none';
        var bd = c.querySelector(':scope > .card-body');
        if(bd){ var lastEl = bd.lastElementChild; if(lastEl && /צמצם/.test(lastEl.textContent || '') && lastEl.textContent.trim().length < 12) lastEl.style.display = 'none'; bd.style.paddingTop = '4px'; }
        c.style.border = '0'; c.style.boxShadow = 'none'; c.style.background = 'transparent';
        after = c;
      });
    } catch(err){ console.error('gen7', err); }
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); move(); return r; };
  setTimeout(move, 0);
})();

/* 07 — "סוג השדה" כמו בסרטון: בלתי חיוני, חיוני, סופר חיוני, גנרטור, אל פסק (ואחריהן האפשרויות הקיימות) */
(function(){
  if(typeof selectWithCustom !== 'function') return;
  var V = ['בלתי חיוני','חיוני','סופר חיוני','גנרטור','אל פסק'];
  var o = selectWithCustom;
  selectWithCustom = function(label, path, value, options){
    try {
      if(typeof path === 'string' && /^generalElectricalInspectionReport\.boards\.tables\.\d+\.fieldType$/.test(path)){
        var a = Array.prototype.slice.call(arguments);
        a[3] = V.concat((options || []).filter(function(x){ return V.indexOf(x) < 0; }));
        return o.apply(this, a);
      }
    } catch(e){}
    return o.apply(this, arguments);
  };
})();

/* 02 — כותרת וראש כמו בסרטון: "מתקנים/לוחות/חדרים - מתח נמוך", מונה מתקנים וכפתור "הוסף מתקן/לוח" בראש */
(function(){
  if(typeof render !== 'function') return;
  function hd(){
    try {
      if(getReportType() !== 'GENERAL') return;
      var card = document.querySelector('.card[data-key="gen-installations"]'); if(!card) return;
      var h2 = card.querySelector(':scope > .card-head h2');
      if(h2 && !h2.getAttribute('data-g7')){
        h2.setAttribute('data-g7', '1');
        var num = h2.querySelector('.num');
        h2.innerHTML = (num ? num.outerHTML + ' ' : '') + '⚡ מתקנים/לוחות/חדרים - מתח נמוך';
      }
      var body = card.querySelector(':scope > .card-body'); if(!body || body.querySelector(':scope > .g7-insthead')) return;
      Array.prototype.forEach.call(body.querySelectorAll('#btnExpandAllInstTests, #btnCollapseAllInstTests'), function(b){ var p = b.parentElement; if(p && p.parentElement === body) p.style.display = 'none'; else b.style.display = 'none'; });
      var addBtn = null; Array.prototype.forEach.call(body.querySelectorAll('button'), function(b){ if(!addBtn && /^\+\s*הוסף מתקן$/.test(b.textContent.trim())) addBtn = b; });
      var n = ((state.generalElectricalInspectionReport || {}).installations || []).length;
      var top = document.createElement('div'); top.className = 'g7-insthead';
      top.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:10px; margin:0 0 12px;';
      top.innerHTML = '<button type="button" style="background:#f39c12; color:#fff; border:0; border-radius:10px; padding:10px 16px; font-weight:800; font-size:14px;">➕ הוסף מתקן/לוח</button>'
        + '<span style="background:#e3f0fb; color:#1f5f99; border-radius:20px; padding:6px 14px; font-weight:800; font-size:13px;">מתקנים: ' + n + '</span>';
      top.querySelector('button').addEventListener('click', function(){ if(addBtn) addBtn.click(); });
      body.insertBefore(top, body.firstChild);
    } catch(err){ console.error('gen7 head', err); }
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); hd(); return r; };
  setTimeout(hd, 0);
})();
