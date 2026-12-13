/* דוח כללי — התאמה נוספת לסרטון (VLF):
   (כרטיס 01 "פרטי המתקן והבדיקה" נשאר בדיוק כמו במקור — לפי בקשה.)
   בכל מתקן: "⚠️ פירוט כללי והסתייגויות" עם "📋 הוסף הסתייגויות מהרשימה", "🖼️ הטמע הסתייגויות לתמונה" ו-"+", ואחריו "תמונות".
   רק סידור תצוגה — אותם שדות ואותם נתונים (data-textpath זהים), ה-PDF לא משתנה. */
(function(){
  if(typeof render !== 'function') return;
  function G(){ return state.generalElectricalInspectionReport || {}; }
  var RD = 'generalElectricalInspectionReport.reportDetails.';
  function fieldOf(body, path){ var el = body.querySelector('[data-customselect="' + path + '"]') || body.querySelector('[data-textpath="' + path + '"]'); return el ? el.closest('.field') : null; }
  function relabel(f, t){ var l = f && f.querySelector(':scope > label'); if(l) l.textContent = t; }
  var PRESETS = [
    'חסר שילוט מעגלים בלוח החשמל',
    'חסר כיסוי (פח מגן) לחלקים חיים בלוח החשמל',
    'חסרים פקקים / מכסים בפתחים שאינם בשימוש בלוח',
    'חיבורי מוליכים רופפים — יש לחזק את החיבורים',
    'מוליך הארקה אינו מחובר לפס השוואת פוטנציאלים',
    'חסר מפסק מגן (פחת) למעגלי השקעים',
    'חתך המוליך אינו תואם לגודל המבטח',
    'סימון צבעי המוליכים אינו תקני',
    'לוח החשמל אינו נעול / חסרה דלת ללוח',
    'הצטברות אבק ולכלוך בלוח — יש לנקות את הלוח',
    'חסרה תכנית חד-קווית מעודכנת בלוח החשמל',
    'קופסאות חיבורים ללא מכסה',
    'כבלים ללא הגנה מכנית / ללא תעלה',
    'חסר שילוט אזהרה "סכנת חשמל" על דלת הלוח',
    'הגישה ללוח החשמל חסומה — יש לפנות את המעבר',
    'שקעים פגומים / שבורים — יש להחליף',
    'תאורת החירום אינה תקינה',
    'מפסק המגן (פחת) אינו מנתק בבדיקה — יש להחליף',
    'עכבת לולאת התקלה גבוהה מהמותר',
    'התנגדות הבידוד נמוכה מהמותר'
  ];
  function addDefs(inst, texts){
    inst.deficiencies = inst.deficiencies || [];
    texts.forEach(function(t){
      var d = (typeof makeInstallationDeficiency === 'function') ? makeInstallationDeficiency(inst.deficiencies.length + 1) : { number: inst.deficiencies.length + 1, description:'', severity:'', recommendation:'' };
      d.description = t; inst.deficiencies.push(d);
    });
    scheduleSave(); render();
  }
  function presetModal(inst){
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,.45); z-index:99999; display:flex; align-items:center; justify-content:center; padding:14px;';
    var used = (inst.deficiencies || []).map(function(d){ return d.description; });
    ov.innerHTML = '<div dir="rtl" style="background:var(--card, #fff); color:inherit; border-radius:14px; width:100%; max-width:520px; max-height:86vh; display:flex; flex-direction:column; overflow:hidden;">'
      + '<div style="padding:12px 14px; font-weight:800; font-size:16px; border-bottom:1px solid var(--line, #ddd);">📋 הוסף הסתייגויות מהרשימה</div>'
      + '<div class="g9-list" style="overflow:auto; padding:8px 12px;">' + PRESETS.map(function(t, i){ var u = used.indexOf(t) > -1; return '<label style="display:flex; gap:10px; align-items:flex-start; padding:8px 4px; border-bottom:1px solid var(--line, #eee);' + (u ? 'opacity:.5;' : '') + '"><input type="checkbox" value="' + i + '" ' + (u ? 'disabled' : '') + ' style="width:20px; height:20px; flex:none;"><span>' + escapeHtml(t) + (u ? ' (כבר קיים)' : '') + '</span></label>'; }).join('') + '</div>'
      + '<div style="display:flex; gap:8px; padding:10px 12px; border-top:1px solid var(--line, #ddd);"><button type="button" data-ok style="flex:1; background:#2f80d1; color:#fff; border:0; border-radius:10px; padding:10px; font-weight:800;">הוסף</button><button type="button" data-x style="flex:1; background:#e9eef3; color:#333; border:0; border-radius:10px; padding:10px; font-weight:800;">ביטול</button></div></div>';
    document.body.appendChild(ov);
    function close(){ ov.remove(); }
    ov.addEventListener('click', function(e){ if(e.target === ov) close(); });
    ov.querySelector('[data-x]').addEventListener('click', close);
    ov.querySelector('[data-ok]').addEventListener('click', function(){
      var picked = Array.prototype.map.call(ov.querySelectorAll('.g9-list input:checked'), function(c){ return PRESETS[+c.value]; });
      close(); if(picked.length) addDefs(inst, picked);
    });
  }
  function wrapLines(ctx, text, maxW){
    var words = String(text).split(/\s+/), lines = [], cur = '';
    words.forEach(function(w){ var t = cur ? cur + ' ' + w : w; if(ctx.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; });
    if(cur) lines.push(cur); return lines;
  }
  function embed(inst){
    var defs = (inst.deficiencies || []).filter(function(d){ return d.description && d.description.trim(); });
    if(!defs.length){ alert('אין הסתייגויות להטמעה — הוסף הסתייגות קודם.'); return; }
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.addEventListener('change', function(){
      var file = inp.files && inp.files[0]; if(!file) return;
      var fr = new FileReader();
      fr.onload = function(){
        var img = new Image();
        img.onload = function(){
          var W = Math.min(1600, img.width), H = Math.round(img.height * W / img.width);
          var c = document.createElement('canvas'), ctx = c.getContext('2d');
          var fs = Math.max(20, Math.round(W / 40)), pad = Math.round(fs * 0.8);
          ctx.font = 'bold ' + fs + 'px Arial, sans-serif';
          var lines = [];
          var numW = ctx.measureText('00. ').width;
          defs.forEach(function(d, i){ wrapLines(ctx, d.description.trim(), W - pad * 2 - numW).forEach(function(l, k){ lines.push({ n: k === 0 ? (d.number || i + 1) + '.' : '', t: l }); }); });
          var panel = pad * 2 + Math.round(fs * 1.5) * (lines.length + 1);
          c.width = W; c.height = H + panel;
          ctx.drawImage(img, 0, 0, W, H);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, H, W, panel);
          ctx.fillStyle = '#b3261e'; ctx.fillRect(0, H, W, Math.max(4, Math.round(fs / 5)));
          ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
          var y = H + pad;
          ctx.fillStyle = '#b3261e'; ctx.font = 'bold ' + fs + 'px Arial, sans-serif'; ctx.fillText('הסתייגויות:', W - pad, y); y += Math.round(fs * 1.5);
          ctx.fillStyle = '#111'; ctx.font = fs + 'px Arial, sans-serif';
          lines.forEach(function(l){ if(l.n){ ctx.textAlign = 'left'; ctx.direction = 'ltr'; ctx.fillText(l.n, W - pad - ctx.measureText(l.n).width, y); } ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillText(l.t, W - pad - numW, y); y += Math.round(fs * 1.5); });
          var url = c.toDataURL('image/jpeg', 0.85);
          inst.boardPhotos = inst.boardPhotos || [];
          inst.boardPhotos.push({ id: (typeof makePanelId === 'function' ? makePanelId() : String(Date.now())), dataUrl: url, title: 'הסתייגויות', note: '' });
          scheduleSave(); render();
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
    inp.click();
  }
  function insts(){
    var list = G().installations || [];
    list.forEach(function(inst, idx){
      var blk = document.getElementById('insttest-' + inst.id + '-deficiencies');
      if(!blk || blk.getAttribute('data-g9')) return;
      blk.setAttribute('data-g9', '1');
      // כותרת
      var head = blk.querySelector(':scope > .dc-group-head') || blk.firstElementChild;
      var title = document.createElement('div');
      title.style.cssText = 'font-weight:800; font-size:15px; margin:4px 0 10px;';
      title.textContent = '⚠️ פירוט כללי והסתייגויות';
      if(head){ head.style.display = 'none'; head.parentNode.insertBefore(title, head.nextSibling); } else blk.insertBefore(title, blk.firstChild);
      blk.style.border = '0'; blk.style.background = 'transparent'; blk.style.padding = '4px 0';
      // תוכן פתוח תמיד
      Array.prototype.forEach.call(blk.children, function(c){ if(c !== head && c.style.display === 'none' && c !== title) c.style.display = ''; });
      var addBtn = null; Array.prototype.forEach.call(blk.querySelectorAll('button'), function(b){ if(/הוסף ליקוי/.test(b.textContent)) addBtn = b; });
      var bar = document.createElement('div');
      bar.innerHTML = '<button type="button" data-a="list" style="display:block; width:100%; background:#2f80d1; color:#fff; border:0; border-radius:10px; padding:11px; font-weight:800; font-size:14px; margin-bottom:10px;">📋 הוסף הסתייגויות מהרשימה</button>'
        + '<div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px;">'
        + '<button type="button" data-a="embed" style="background:#8e44ad; color:#fff; border:0; border-radius:8px; padding:7px 12px; font-weight:800; font-size:12.5px;">🖼️ הטמע הסתייגויות לתמונה</button>'
        + '<button type="button" data-a="add" title="הוסף הסתייגות" style="background:#27ae60; color:#fff; border:0; border-radius:50%; width:38px; height:38px; font-size:22px; font-weight:900; line-height:1;">+</button></div>';
      bar.querySelector('[data-a=list]').addEventListener('click', function(){ presetModal(inst); });
      bar.querySelector('[data-a=embed]').addEventListener('click', function(){ embed(inst); });
      bar.querySelector('[data-a=add]').addEventListener('click', function(){ if(addBtn) addBtn.click(); });
      title.parentNode.insertBefore(bar, title.nextSibling);
      if(addBtn) addBtn.style.display = 'none';
      // תמונות
      var ph = blk.nextElementSibling;
      if(ph && ph.querySelector('[data-soilphotoinput$=".boardPhotos"]')){
        var sh = ph.querySelector('.subhead'); if(sh){ sh.textContent = '📷 תמונות'; }
        ph.style.borderStyle = 'dashed';
      }
    });
    // כפתורי "+ הוסף מתקן" / "העתק מתקן" בתחתית — בסרטון ההוספה בראש הרשימה (הכפתור נשאר פעיל לשימוש הכפתור העליון)
    var add = document.getElementById('btnAddInstallation');
    if(add && list.length && document.querySelector('.g7-insthead')){ var row = add.parentElement; if(row) row.style.display = 'none'; }
  }
  function stack(){
    document.querySelectorAll('.gen-tests-cards .g3-card:not([data-g9])').forEach(function(card){
      card.setAttribute('data-g9', '1');
      var v = card.querySelector('[data-k=value]'); if(!v) return;
      var row = v.parentElement && v.parentElement.parentElement; if(!row) return;
      var cells = Array.prototype.slice.call(row.children);
      row.style.flexDirection = 'column'; row.style.gap = '6px';
      var order = ['value','sign','unit'];
      cells.sort(function(a, b){ var ka = (a.querySelector('[data-k]') || {}).getAttribute ? a.querySelector('[data-k]').getAttribute('data-k') : '', kb = (b.querySelector('[data-k]') || {}).getAttribute ? b.querySelector('[data-k]').getAttribute('data-k') : ''; return order.indexOf(ka) - order.indexOf(kb); });
      cells.forEach(function(c){ row.appendChild(c); c.style.width = '100%'; var lab = c.firstElementChild; if(lab && !lab.hasAttribute('data-k')) lab.style.display = 'none'; });
      var pt = card.querySelector('input[data-k=point]');
      if(pt && pt.value === 'רציפות הארקה') pt.style.display = 'none';
    });
  }
  function paint(sel){
    var v = sel.value;
    sel.style.background = !v ? '#fff3b0' : v === 'לא תקין' ? '#fde2e2' : '#e3f6ea';
    sel.style.color = !v ? '#6b5300' : v === 'לא תקין' ? '#9b1c1c' : '#16613a';
    sel.style.borderColor = !v ? '#e0c040' : v === 'לא תקין' ? '#e08080' : '#7cc79a';
    sel.style.fontWeight = '700'; sel.style.textAlignLast = 'center';
  }
  function items(){
    document.querySelectorAll('.gen-tests-cards .g3-card:not([data-g9i])').forEach(function(card){
      card.setAttribute('data-g9i', '1');
      Array.prototype.forEach.call(card.querySelectorAll('[data-geninspdup], [data-genrcdclear], [data-genleakclear]'), function(b){ b.style.display = 'none'; });
      Array.prototype.forEach.call(card.querySelectorAll('button'), function(b){ if(/נקה נתוני בדיקה/.test(b.textContent)) b.style.display = 'none'; });
      card.querySelectorAll('[data-textpath$=".rcd.generalResult"], [data-textpath$=".leakageRelay.generalResult"], [data-textpath$=".customResult"]').forEach(function(sel){
        if(sel.tagName !== 'SELECT') return;
        var f = sel.closest('.field'), l = f && f.querySelector('label'); if(l) l.style.display = 'none';
        var o = sel.querySelector('option[value=""]'); if(o) o.textContent = 'יש לעדכן סטטוס';
        paint(sel); sel.addEventListener('change', function(){ paint(sel); });
      });
      var rel = { 'equipmentNumber':"מס' ציוד:", 'breakerType':'סוג מפסק:', 'breakerSize':'גודל מפסק:', 'manufacturer':'יצרן מפסק:' };
      Object.keys(rel).forEach(function(k){
        var el = card.querySelector('[data-textpath$=".rcd.' + k + '"], [data-customselect$=".rcd.' + k + '"]');
        var f = el && el.closest('.field'), l = f && f.querySelector('label'); if(l) l.textContent = rel[k];
        if(k === 'equipmentNumber' && el && el.tagName === 'INPUT' && !el.placeholder) el.placeholder = 'מספר ציוד';
      });
      card.querySelectorAll('textarea[data-textpath$=".generalNotes"], textarea[data-textpath$=".customNotes"]').forEach(function(t){ var f = t.closest('.field'), l = f && f.querySelector('label'); if(l) l.style.display = 'none'; t.placeholder = 'הערות והסברים...'; });
      card.querySelectorAll('[data-genrcdtype]').forEach(function(cb){ var sp = cb.parentElement.querySelector('span span'); if(sp && /זרם צפוי/.test(sp.textContent)) sp.style.display = 'none'; });
    });
    // "מיקומי בדיקה והערות לסעיפים" — לסוף המתקן (לא בסרטון)
    document.querySelectorAll('.gen-tests-cards > details:not([data-g9])').forEach(function(d){
      d.setAttribute('data-g9', '1');
      var inst = d.closest('.dc-group-block[data-instid]'); if(!inst) return;
      var ph = inst.querySelector('[data-soilphotoinput$=".boardPhotos"]'); var blk = ph && ph.closest('.dc-group-block');
      if(blk && blk.parentNode){ d.style.marginTop = '12px'; blk.parentNode.insertBefore(d, blk.nextSibling); }
    });
  }
  function supply(){
    document.querySelectorAll('[data-customselect$=".supplySource"]:not([data-g9])').forEach(function(sel){
      sel.setAttribute('data-g9', '1');
      var f = sel.closest('.field'), l = f && f.querySelector('label'); if(l) l.style.display = 'none';
      var o = sel.querySelector('option[value=""]'); if(o) o.textContent = 'בחר מקור הזנה';
    });
  }
  function run(){ try { if(getReportType() !== 'GENERAL') return; insts(); stack(); items(); supply(); } catch(err){ console.error('gen9', err); } }
  var orig = render;
  render = function(){ try { if(getReportType() === 'GENERAL' && typeof collapsedInstTests !== 'undefined') (G().installations || []).forEach(function(i){ collapsedInstTests.delete(i.id + '-deficiencies'); }); } catch(e){} var r = orig.apply(this, arguments); run(); return r; };
  setTimeout(run, 0);
})();
