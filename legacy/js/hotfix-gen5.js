/* דוח כללי — הזנת חשמל כמו בסרטון (סדר וקבוצות), ו"הוסף מפסק מגשר" ברמת המתקן.
   סידור מחדש של אותם שדות בלבד (אותם data-textpath — שמירה וה-PDF לא משתנים);
   שדות שאין בסרטון עוברים לקיפול "שדות נוספים" (לא נמחקים). */
(function(){
  if(typeof render !== 'function') return;
  function G(){ return state.generalElectricalInspectionReport || {}; }
  function fld(box, path){ var el = box.querySelector('[data-customselect="' + path + '"]') || box.querySelector('[data-textpath="' + path + '"]'); return el ? el.closest('.field') : null; }
  function group(title, color){
    var d = document.createElement('div');
    d.style.cssText = 'border:1px solid ' + (color || '#e0b0b0') + '; background:' + (color ? 'rgba(52,152,219,.06)' : 'rgba(231,76,60,.05)') + '; border-radius:10px; padding:10px; margin:10px 0;';
    d.innerHTML = '<div style="font-weight:800; font-size:13.5px; margin-bottom:6px;">' + title + '</div><div class="grid2"></div>';
    return d;
  }
  function relabel(f, txt){ if(f){ var l = f.querySelector('label'); if(l) l.textContent = txt; } }
  function takeToggle(box, sel){
    var cb = box.querySelector(sel); var lab = cb && cb.closest('label'); if(!lab) return [];
    var out = [lab], n = lab.nextElementSibling;
    while(n && !(n.tagName === 'LABEL' && n.classList.contains('decl-item')) && !(n.classList.contains('subhead') && /הגנות מפסק מורחבות|בדיקות לולאת תקלה/.test(n.textContent))){ out.push(n); n = n.nextElementSibling; }
    return out;
  }
  function supplies(){
    var insts = G().installations || [];
    insts.forEach(function(inst, idx){
      ((inst.electricalSupplies || {}).items || []).forEach(function(sup, i){
        var sp = 'generalElectricalInspectionReport.installations.' + idx + '.electricalSupplies.items.' + i;
        var src = document.querySelector('[data-customselect="' + sp + '.supplySource"]') || document.querySelector('[data-textpath="' + sp + '.supplySource"]'); if(!src) return;
        var box = src.closest('.grid2') && src.closest('.grid2').parentElement; if(!box || box.getAttribute('data-g5')) return;
        box.setAttribute('data-g5', '1');
        var mainGrid = src.closest('.grid2');
        var h = box.querySelector(':scope > .dc-group-head h3'); if(h && h.textContent.indexOf('⚡') < 0) h.textContent = '⚡ ' + h.textContent;
        // מקור הזנה — לבד בראש
        var top = document.createElement('div'); top.style.cssText = 'margin:6px 0;';
        top.appendChild(src.closest('.field'));
        // חתך כבל הזנה
        var g1 = group('חתך כבל הזנה:', '#9cc3e6'), g1g = g1.lastChild;
        [['parallelCables','כבלים במקביל'],['crossSection','חתך כבל'],['cableType','סוג כבל'],['groundCrossSection','מוליך הארקה'],['groundConductorType','סוג מוליך הארקה'],['parallelGroundConductors','מספר מוליכי הארקה במקביל']].forEach(function(p){ var f = fld(box, sp + '.' + p[0]); if(f){ relabel(f, p[1]); g1g.appendChild(f); } });
        // מפסק ראשי
        var g2 = group('מפסק ראשי:'), g2g = g2.lastChild;
        [['mainBreakerPoles','קטבים'],['mainBreakerSize','גודל מפסק ראשי - זרם (A)'],['mainBreakerType','סוג מפסק ראשי'],['mainBreaker','שם מפסק ראשי'],['cellNumber','מספר תא'],['boardName','שם לוח'],['breakerManufacturer','יצרן המפסק']].forEach(function(p){ var f = fld(box, sp + '.' + p[0]); if(f){ relabel(f, p[1]); g2g.appendChild(f); } });
        var bp = box.querySelector('[data-instsupplybreakerprot^="' + idx + '|' + i + '|"]');
        var bpGrid = bp && bp.closest('.grid2');
        if(bpGrid){ var sh = bpGrid.previousElementSibling; if(sh && sh.classList.contains('subhead')) sh.style.display = 'none'; var t = document.createElement('div'); t.style.cssText = 'font-weight:700; font-size:12.5px; margin:8px 0 4px;'; t.textContent = 'כוונון הגנות:'; g2.appendChild(t); g2.appendChild(bpGrid); }
        // מפסק מזין
        var g3 = group('מפסק מזין:'); g3.removeChild(g3.lastChild);
        takeToggle(box, '[data-instsupplypowersrc]').forEach(function(e){ g3.appendChild(e); });
        // גודל חיבור
        var g4 = group('גודל חיבור:', '#9cc3e6'), g4g = g4.lastChild;
        [['connectionSizePoles','קטבים'],['connectionSize','זרם (A)']].forEach(function(p){ var f = fld(box, sp + '.' + p[0]); if(f){ relabel(f, p[1]); g4g.appendChild(f); } });
        // בדיקות לולאת תקלה להזנה זו
        var g5 = group('🔌 בדיקות לולאת תקלה להזנה זו:', '#9cc3e6'); g5.removeChild(g5.lastChild);
        var lp = box.querySelector('[data-instsupplyloopselect^="' + idx + '|' + i + '|"]'); var lpGrid = lp && lp.closest('.grid2');
        if(lpGrid){ var sh2 = lpGrid.previousElementSibling; if(sh2 && sh2.classList.contains('subhead')) sh2.style.display = 'none'; g5.appendChild(lpGrid); }
        var earth = takeToggle(box, '[data-instsupplyearthmatch]');
        var second = takeToggle(box, '[data-instsupplysecondary]');
        // שדות נוספים (לא בסרטון) — קיפול
        var more = document.createElement('details');
        more.style.cssText = 'margin:10px 0; border:1px dashed var(--line, #c9d3dd); border-radius:10px; padding:6px 10px;';
        more.innerHTML = '<summary style="cursor:pointer; font-size:12.5px; font-weight:700;">שדות נוספים להזנה (אופציונלי)</summary>';
        var rest = Array.prototype.slice.call(box.children).filter(function(c){ return !c.classList.contains('dc-group-head') && c !== mainGrid; });
        more.appendChild(mainGrid);
        rest.forEach(function(c){ more.appendChild(c); });
        var anyVal = Array.prototype.some.call(more.querySelectorAll('input[type=text], textarea'), function(x){ return x.value && x.value.trim(); });
        if(anyVal) more.open = true;
        [top, g1, g2, g3, g4, g5].forEach(function(x){ box.appendChild(x); });
        earth.concat(second).forEach(function(x){ box.appendChild(x); });
        box.appendChild(more);
      });
    });
  }
  // מפסק מגשר ברמת המתקן
  var BB = [['size','גודל מפסק (A)'],['poles','קטבים'],['type','סוג מפסק'],['name','שם מפסק'],['manufacturer','יצרן'],['location','מיקום / לוח'],['notes','הערות']];
  function bridge(){
    var insts = G().installations || [];
    insts.forEach(function(inst, idx){
      var box = document.querySelector('.dc-group-block[data-instid="' + inst.id + '"]');
      if(!box || box.querySelector('.g5-bridge')) return;
      var anchor = box.querySelector('.gen-tests-cards'); if(!anchor) return;
      var b = inst.bridgeBreaker || (inst.bridgeBreaker = { enabled:false });
      var w = document.createElement('div'); w.className = 'g5-bridge'; w.style.cssText = 'margin:12px 0;';
      w.innerHTML = '<label class="decl-item ' + (b.enabled ? 'on' : '') + '" style="border:1px dashed #e0a030; background:rgba(243,156,18,.08);"><input type="checkbox" ' + (b.enabled ? 'checked' : '') + '><span>🟪 הוסף מפסק מגשר <small style="color:' + (b.enabled ? '#2ecc71' : '#95a5a6') + ';">' + (b.enabled ? '(מופעל)' : '(לא מופעל)') + '</small></span></label>';
      w.querySelector('input').addEventListener('change', function(ev){ b.enabled = !!ev.target.checked; scheduleSave(); render(); });
      if(b.enabled){
        var g = document.createElement('div'); g.className = 'grid2'; g.style.cssText = 'margin-top:8px;';
        BB.forEach(function(p){
          var f = document.createElement('div'); f.className = 'field';
          var list = p[0] === 'poles' ? (typeof GENERAL_BREAKER_POLES_OPTIONS !== 'undefined' ? GENERAL_BREAKER_POLES_OPTIONS : []) : p[0] === 'size' ? (typeof GENERAL_BREAKER_CURRENT_OPTIONS !== 'undefined' ? GENERAL_BREAKER_CURRENT_OPTIONS : []) : p[0] === 'type' ? (typeof GENERAL_BREAKER_TYPE_OPTIONS !== 'undefined' ? GENERAL_BREAKER_TYPE_OPTIONS : []) : null;
          f.innerHTML = '<label>' + p[1] + '</label>' + (list ? '<select><option value="">בחר</option>' + list.map(function(o){ return '<option' + (b[p[0]] === o ? ' selected' : '') + '>' + escapeHtml(o) + '</option>'; }).join('') + '</select>' : '<input type="text">');
          var inp = f.querySelector('input,select'); if(inp.tagName === 'INPUT') inp.value = b[p[0]] || '';
          inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', function(){ b[p[0]] = inp.value; scheduleSave(); });
          g.appendChild(f);
        });
        var st = document.createElement('div'); st.className = 'field';
        st.innerHTML = '<label>תקינות</label><select><option value="">יש לעדכן סטטוס</option>' + ['תקין','לא תקין','N.R','N.C','N.A'].map(function(o){ return '<option' + (b.status === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
        st.querySelector('select').addEventListener('change', function(ev){ b.status = ev.target.value; scheduleSave(); });
        g.appendChild(st);
        w.appendChild(g);
      }
      anchor.parentNode.insertBefore(w, anchor);
    });
  }
  // הדפסה: טבלת מפסק מגשר בעמוד המתקן (אחרי טבלאות ההזנה)
  if(typeof buildGeneralReportBlocks === 'function'){
    var ob = buildGeneralReportBlocks;
    buildGeneralReportBlocks = function(){
      var blocks = ob.apply(this, arguments) || [];
      try {
        if(getReportType() !== 'GENERAL') return blocks;
        var c = reportHeadingColors(), BD = 'border:1px solid #333; padding:4px 6px;', PX = '-webkit-print-color-adjust:exact; print-color-adjust:exact;';
        (G().installations || []).forEach(function(inst){
          var b = inst.bridgeBreaker; if(!b || !b.enabled) return;
          var rows = BB.filter(function(p){ return b[p[0]]; }); if(!rows.length && !b.status) return;
          var html = '<div style="margin:0 0 14px; break-inside:avoid;"><table style="width:100%; border-collapse:collapse; border:2px solid #222; font-size:11px; direction:rtl;">'
            + '<tr><td colspan="2" style="' + BD + ' background:' + c.bg + '; color:' + c.text + '; font-weight:900; font-size:13px; text-align:center; ' + PX + '">מפסק מגשר</td></tr>'
            + rows.map(function(p){ return '<tr><td style="' + BD + ' background:#f4f7fa; font-weight:700; width:35%; ' + PX + '">' + p[1] + ':</td><td style="' + BD + ' text-align:center;">' + escapeHtml(b[p[0]]) + '</td></tr>'; }).join('')
            + (b.status ? '<tr><td style="' + BD + ' background:#f4f7fa; font-weight:700; ' + PX + '">תקינות:</td><td style="' + BD + ' text-align:center; font-weight:800;">' + (b.status === 'תקין' ? '<span style="color:#1e8e4e">✔</span>' : b.status === 'לא תקין' ? '<span style="color:#c0392b">✗</span>' : escapeHtml(b.status)) + '</td></tr>' : '')
            + '</table></div>';
          blocks.forEach(function(bl){
            if(bl && bl.sectionKey === 'gen-installation-' + inst.id){
              var k = bl.html.indexOf('לולאות תקלה');
              var cut = k > -1 ? bl.html.lastIndexOf('<div class="vlf-t"', k) : -1;
              bl.html = cut > -1 ? bl.html.slice(0, cut) + html + bl.html.slice(cut) : bl.html + html;
            }
          });
        });
      } catch(e){ console.error('gen5 print', e); }
      return blocks;
    };
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); try { if(getReportType() === 'GENERAL'){ supplies(); bridge(); } } catch(e){ console.error('gen5', e); } return r; };
  setTimeout(function(){ try { if(getReportType() === 'GENERAL'){ supplies(); bridge(); } } catch(e){} }, 0);
})();
