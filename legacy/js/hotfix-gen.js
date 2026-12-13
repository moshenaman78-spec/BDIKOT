/* תוספת 12.12.2026 — דוח כללי לבדיקת מתקן חשמל, סעיף 07 "רישום ובדיקת לוחות חשמל":
   במקום טבלה אחת פשוטה — טבלאות (שדות) עם קווים, כמו בסרטון: מספר קו, שם קו, גודל/סוג/יצרן מבטח,
   כבלים במקביל, חתך וסוג כבל, התנגדות בידוד, עכבת לולאת תקלה (מדידות), הערות, סטטוס.
   כפתורי ↑ ↓ שכפול מחיקה צמצום לכל קו; הוסף יציאה / שכפל טבלה / צמצם טבלה / הוסף טבלה.
   הנתונים נשמרים ב-boards.tables. השורות הישנות (boards.rows) לא נמחקות — מועברות פעם אחת לטבלה 1. */
(function(){
  if(typeof renderGeneralInspectionCards !== 'function' || typeof buildGeneralInspectionExtrasBlocks !== 'function') return;

  var FIELD = ['שדה כוח','שדה מאור','שדה שקעים','שדה מיזוג','שדה פיקוד','שדה חירום','שדה מנועים','הזנות ללוחות משנה'];
  var SIZE = ['1x6A','1x10A','1x16A','1x20A','1x25A','1x32A','1x40A','1x50A','1x63A','3x10A','3x16A','3x20A','3x25A','3x32A','3x40A','3x50A','3x63A','3x80A','3x100A','3x125A','3x160A','3x200A','3x250A','3x315A','3x400A','3x500A','3x630A','3x800A','3x1000A','4x16A','4x25A','4x40A','4x63A','4x80A','4x100A','4x125A','4x160A','4x250A','4x400A','4x630A'];
  var BTYPE = ['MCB Type C','MCB Type B','PKZM','MCCB','ACB','נתיך'];
  var MAKERS = ['ABB','AEG','ALLEN BRADLEY','CHINT','CULTER HUMMER','EATON','FAZ','GENERAL ELECTRIC','HAGER','HIMEL','LEGRAND','MERLIN GERIN','MOELLER','NISKO','RS','SACE','SCHNEIDER ELECTRIC','SIEMENS','SOCOMEC','SUSSOL','TECHNOELECTRIC','TELERGON'];
  var CABLES = ['1','2','3','4','5','6','7','8','9','10'];
  var SECTION = ['3x1.5','3x2.5','3x4','3x6','3x10','3x16','5x1.5','5x2.5','5x4','5x6','5x10','5x16','5x25','5x35','4x2.5','4x4','4x6','4x10','4x16','4x25','4x35','4x50','4x70','4x95','4x120','4x150','4x185','4x240','3x35+16','3x50+25','3x70+35','3x95+50','3x120+70','3x150+70','3x185+95','3x240+120','3x300+150','3x(1x150)','3x(1x185)','3x(1x240)','3x(1x300)','4x(1x120)','4x(1x150)','4x(1x185)','4x(1x240)','4x(1x300)'];
  var CTYPE = ['N2XY','NYY','NAYY','NA2XY','NHXHXFE','H07RN-F','N2XBY','RVK/Cu'];
  var INS_V = ['999','500','200','100','50','20','1.5','1','0.5','0.25'];
  var LOOP_P = ['L-PE','L-N','L1-PE','L2-PE','L3-PE','L1-N','L2-N','L3-N','L1-L2','L2-L3','L1-L3'];
  var STATUS = ['תקין','לא תקין','לא נבדק','לא רלוונטי'];

  var P = 'generalElectricalInspectionReport.boards';
  function line(n){ return { no:String(n || ''), name:'', size:'', type:'', maker:'', cables:'1', section:'', cableType:'', insPre:'>', insVal:'', insUnit:'MΩ', loops:[], status:'', notes:'', open:true }; }
  function table(){ return { fieldType:'', lines:[line(1)], open:true }; }
  function filled(r){ return r && Object.keys(r).some(function(k){ return r[k] && String(r[k]).trim(); }); }
  function ensure(b){
    if(!b) return null;
    if(!Array.isArray(b.tables)){
      var rows = (b.rows || []).filter(filled);
      b.tables = [{ fieldType:'', open:true, lines: rows.length ? rows.map(function(r, i){
        var l = line(r.circuitNo || (i + 1)); l.name = [r.circuitName, r.destination].filter(Boolean).join(' — ');
        l.size = r.breakerSize || ''; l.type = r.breakerType || ''; l.section = r.cableCrossSection || ''; l.cableType = r.cableType || '';
        l.status = r.result || ''; l.notes = [r.insulationType ? 'בידוד: ' + r.insulationType : '', r.notes].filter(Boolean).join(' | '); l.open = false; return l;
      }) : [line(1)] }];
    }
    return b;
  }

  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function ea(s){ return escapeAttr(String(s == null ? '' : s)); }
  function sel(path, v, opts, ph){
    var has = !v || opts.indexOf(v) !== -1;
    return '<select data-textpath="' + path + '"><option value="">' + (ph || 'בחר') + '</option>' + (has ? '' : '<option selected>' + esc(v) + '</option>')
      + opts.map(function(o){ return '<option value="' + ea(o) + '"' + (v === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }
  function btn(act, label, cls, title){ return '<button type="button" class="g7b ' + (cls || '') + '" data-g7="' + act + '"' + (title ? ' title="' + title + '"' : '') + '>' + label + '</button>'; }

  var CSS = '<style id="g7css">'
    + '.g7-table{border:1.5px solid #2c8fbf;border-radius:12px;margin:12px 0;background:var(--card,#fff);overflow:hidden}'
    + '.g7-thead{display:flex;justify-content:space-between;align-items:center;background:#d9eef7;padding:8px 10px;font-weight:800;color:#0f2e4d}'
    + '.g7-line{border:1px solid var(--line,#dde3ea);border-radius:10px;margin:10px;background:var(--panel,#f8fafc)}'
    + '.g7-lhead{display:flex;justify-content:space-between;align-items:center;gap:6px;background:#e3f0fb;padding:6px 8px;border-radius:10px 10px 0 0;font-weight:800;color:#0f2e4d}'
    + '.g7-lbody{padding:8px 10px}.g7-btns{display:flex;gap:4px;flex-wrap:wrap}'
    + '.g7b{border:0;border-radius:7px;padding:5px 9px;font-size:12px;font-weight:700;color:#fff;cursor:pointer;background:#3b82f6}'
    + '.g7b.r{background:#e74c3c}.g7b.g{background:#22a55a}.g7b.k{background:#6b7280}.g7b.o{background:#f39c12}.g7b.big{padding:9px 14px;font-size:13.5px}'
    + '.g7-ins{display:grid;grid-template-columns:64px 1fr 80px;gap:6px}.g7-ins select,.g7-ins input{min-width:0}'
    + '.g7-loop{display:grid;grid-template-columns:1fr 1fr 70px 1fr 34px;gap:5px;align-items:center;margin-bottom:6px}.g7-loop select,.g7-loop input{min-width:0;padding:6px 4px}'
    + '.g7-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:6px 10px 12px}'
    + '.g7-sum{font-weight:600;color:var(--text-dim,#556);font-size:12.5px;padding:0 10px 8px}'
    + '</style>';

  function lineHtml(t, i, l, n){
    var p = P + '.tables.' + t + '.lines.' + i, a = t + '|' + i;
    var h = '<div class="g7-line"><div class="g7-lhead"><span>קו ' + esc(l.no || (i + 1)) + (l.name ? ' — ' + esc(l.name) : '') + '</span><span class="g7-btns">'
      + btn('lup|' + a, '↑', '', 'למעלה') + btn('ldn|' + a, '↓', '', 'למטה') + btn('ldup|' + a, '⊕', 'g', 'שכפל קו') + btn('ldel|' + a, '✕', 'r', 'מחק קו')
      + btn('ltog|' + a, l.open ? 'צמצם ▴' : 'הרחב ▾', 'k') + '</span></div>';
    if(!l.open){
      var s = [l.size, l.type, l.section && (l.cables && l.cables !== '1' ? l.cables + '×' : '') + l.section, l.cableType, l.insVal && (l.insPre || '') + l.insVal + ' ' + (l.insUnit || ''), l.status].filter(Boolean).join(' · ');
      return h + (s ? '<div class="g7-sum" style="padding-top:6px;">' + esc(s) + '</div>' : '') + '</div>';
    }
    h += '<div class="g7-lbody">'
      + '<div class="grid2">' + textField('מספר קו', p + '.no', l.no) + textField('שם קו', p + '.name', l.name, 'text', null, 'תיאור הקו') + '</div>'
      + '<div class="grid2">' + selectWithCustom('גודל מבטח', p + '.size', l.size, SIZE) + selectWithCustom('סוג מבטח', p + '.type', l.type, BTYPE) + '</div>'
      + '<div class="grid2">' + selectWithCustom('יצרן המבטח', p + '.maker', l.maker, MAKERS) + '<div class="field"><label>מספר כבלים במקביל</label>' + sel(p + '.cables', l.cables, CABLES) + '</div></div>'
      + '<div class="grid2">' + selectWithCustom('חתך כבל הזנה', p + '.section', l.section, SECTION) + selectWithCustom('סוג כבל', p + '.cableType', l.cableType, CTYPE) + '</div>'
      + '<div class="field"><label>התנגדות בידוד</label><div class="g7-ins" dir="ltr">' + sel(p + '.insPre', l.insPre, ['>','<','='], ' ')
      + '<input type="text" list="g7insList" inputmode="decimal" data-textpath="' + p + '.insVal" value="' + ea(l.insVal) + '" placeholder="999">'
      + sel(p + '.insUnit', l.insUnit, ['kΩ','MΩ','GΩ'], ' ') + '</div></div>'
      + '<div class="field"><label>עכבת לולאת תקלה</label>'
      + (l.loops || []).map(function(m, k){
          var q = p + '.loops.' + k;
          return '<div class="g7-loop">' + sel(q + '.point', m.point, LOOP_P, 'נקודה')
            + '<input type="text" inputmode="decimal" data-textpath="' + q + '.z" value="' + ea(m.z) + '" placeholder="Z">'
            + sel(q + '.unit', m.unit || 'Ω', ['Ω','mΩ'], ' ')
            + sel(q + '.status', m.status, ['תקין','לא תקין'], 'סטטוס')
            + btn('mdel|' + a + '|' + k, '✕', 'r') + '</div>';
        }).join('')
      + btn('madd|' + a, '+ הוסף מדידה', 'o') + '</div>'
      + '<div class="field"><label>סטטוס</label>' + sel(p + '.status', l.status, STATUS) + '</div>'
      + textareaField('הערות', p + '.notes', l.notes)
      + '</div></div>';
    return h;
  }

  function sectionHtml(b){
    var h = '';
    b.tables.forEach(function(t, ti){
      var tp = P + '.tables.' + ti;
      h += '<div class="g7-table"><div class="g7-thead"><span>טבלה ' + (ti + 1) + (t.fieldType ? ' — ' + esc(t.fieldType) : '') + '</span><span class="g7-btns">'
        + btn('tdup|' + ti, '⊕', 'g', 'שכפל טבלה') + btn('tdel|' + ti, '✕', 'r', 'מחק טבלה') + btn('ttog|' + ti, t.open ? 'צמצם ▴' : 'הרחב ▾', 'k') + '</span></div>';
      if(t.open){
        h += '<div style="padding:8px 10px 0;">' + selectWithCustom('סוג השדה', tp + '.fieldType', t.fieldType, FIELD) + '</div>'
          + t.lines.map(function(l, i){ return lineHtml(ti, i, l, t.lines.length); }).join('')
          + '<div class="g7-actions">' + btn('ladd|' + ti, '+ הוסף יציאה', 'o big') + btn('tdup|' + ti, '📋 שכפל טבלה', 'g big') + btn('ttog|' + ti, 'צמצם טבלה ▴', 'k big') + '</div>';
      } else {
        h += '<div class="g7-sum" style="padding-top:8px;">' + t.lines.length + ' קווים</div>';
      }
      h += '</div>';
    });
    h += '<div class="g7-actions">' + btn('tadd', '+ הוסף טבלה', 'o big') + '</div>'
      + '<datalist id="g7insList">' + INS_V.map(function(v){ return '<option value="' + v + '">'; }).join('') + '</datalist>';
    return h;
  }

  var origRender = renderGeneralInspectionCards;
  renderGeneralInspectionCards = function(){
    var html = origRender.apply(this, arguments);
    try {
      var g = state.generalElectricalInspectionReport, b = g && g.boards;
      if(!b || !b.enabled) return html;
      ensure(b);
      if(!document.getElementById('g7css')) document.head.insertAdjacentHTML('beforeend', CSS);
      var s = html.indexOf('<section class="card" data-key="gen-boards">'); if(s === -1) return html;
      var a = html.indexOf('<div class="dc-table-wrap">', s), e = html.indexOf('</section>', s);
      if(a === -1 || a > e) return html;
      var notesAt = html.indexOf('data-textpath="generalElectricalInspectionReport.boards.notes"', a);
      var cut = html.lastIndexOf('<', notesAt);
      // מחליפים את הטבלה + כפתור "הוסף שורה" (עד שדה ההערות) בטבלאות/קווים החדשים
      var addBtn = html.indexOf('+ הוסף שורה</button>', a);
      var end = (addBtn !== -1 && addBtn < e) ? addBtn + '+ הוסף שורה</button>'.length : (cut > a && cut < e ? cut : e);
      html = html.slice(0, a) + sectionHtml(b) + html.slice(end);
    } catch(err){ console.error('hotfix-gen render', err); }
    return html;
  };

  function move(arr, i, d){ var j = i + d; if(j < 0 || j >= arr.length) return; var x = arr[i]; arr[i] = arr[j]; arr[j] = x; }
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  document.addEventListener('click', function(ev){
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-g7]') : null; if(!el) return;
    ev.preventDefault(); ev.stopPropagation();
    try {
      var b = ensure(state.generalElectricalInspectionReport.boards), a = el.getAttribute('data-g7').split('|'), act = a[0];
      var t = a[1] != null ? b.tables[+a[1]] : null, i = +a[2];
      if(act === 'tadd') b.tables.push(table());
      else if(act === 'tdup' && t){ var c = clone(t); b.tables.splice(+a[1] + 1, 0, c); }
      else if(act === 'tdel' && t){ if(!window.confirm('למחוק את טבלה ' + (+a[1] + 1) + ' וכל הקווים שבה?')) return; b.tables.splice(+a[1], 1); if(!b.tables.length) b.tables.push(table()); }
      else if(act === 'ttog' && t) t.open = !t.open;
      else if(act === 'ladd' && t){ var last = t.lines[t.lines.length - 1], n = last && /^\d+$/.test(last.no) ? +last.no + 1 : t.lines.length + 1; t.lines.forEach(function(x){ x.open = false; }); t.lines.push(line(n)); }
      else if(act === 'ldup' && t){ var d = clone(t.lines[i]); if(/^\d+$/.test(d.no)) d.no = String(+d.no + 1); t.lines.forEach(function(x){ x.open = false; }); d.open = true; t.lines.splice(i + 1, 0, d); }
      else if(act === 'ldel' && t){ if(!window.confirm('למחוק את קו ' + (t.lines[i].no || i + 1) + '?')) return; t.lines.splice(i, 1); }
      else if(act === 'lup' && t) move(t.lines, i, -1);
      else if(act === 'ldn' && t) move(t.lines, i, 1);
      else if(act === 'ltog' && t) t.lines[i].open = !t.lines[i].open;
      else if(act === 'madd' && t){ var L = t.lines[i]; (L.loops || (L.loops = [])).push({ point:'', z:'', unit:'Ω', status:'' }); }
      else if(act === 'mdel' && t) t.lines[i].loops.splice(+a[3], 1);
      scheduleSave(); render();
    } catch(e){ console.error('hotfix-gen click', e); }
  }, true);

  // ---------- הדפסה ----------
  var origPrint = buildGeneralInspectionExtrasBlocks;
  buildGeneralInspectionExtrasBlocks = function(){
    var blocks = origPrint.apply(this, arguments);
    try {
      var g = state.generalElectricalInspectionReport, b = g && g.boards;
      if(!b || !b.enabled || !Array.isArray(b.tables)) return blocks;
      var tbls = b.tables.map(function(t){ return { t:t, lines:(t.lines || []).filter(function(l){ return l.name || l.size || l.type || l.section || l.insVal || (l.loops || []).some(function(m){ return m.z; }) || l.notes || l.status; }) }; }).filter(function(x){ return x.lines.length; });
      var notesBlock = typeof printSectionNotesBlock === 'function' ? printSectionNotesBlock(b.notes) : '';
      var idx = -1; blocks.forEach(function(x, k){ if(x.sectionKey === 'gen-boards') idx = k; });
      if(!tbls.length && !notesBlock){ if(idx !== -1) blocks.splice(idx, 1); return blocks; }
      var c = reportHeadingColors(), B = 'border:1px solid #444; padding:4px 5px; text-align:center; vertical-align:middle;';
      var html = '<h2>רישום ובדיקת לוחות חשמל</h2>';
      tbls.forEach(function(x, k){
        var title = 'טבלה ' + (k + 1) + (x.t.fieldType ? ' — ' + x.t.fieldType : '');
        html += '<table style="width:100%; border-collapse:collapse; font-size:10.5px; margin:0 0 16px; border:2px solid #2b2b2b; direction:rtl;">'
          + '<thead><tr><td colspan="8" style="background:' + c.bg + '; color:' + c.text + '; border:1px solid #bbb; border-bottom:2px solid ' + c.accent + '; font-weight:900; font-size:13px; text-align:center; padding:6px; -webkit-print-color-adjust:exact; print-color-adjust:exact;">' + esc(title) + '</td></tr>'
          + '<tr style="background:#e3f0fb; font-weight:700; -webkit-print-color-adjust:exact; print-color-adjust:exact;">'
          + ['מס\' קו','שם הקו','מבטח','יצרן','כבל','בידוד','לולאת תקלה','סטטוס / הערות'].map(function(hh){ return '<td style="' + B + '">' + hh + '</td>'; }).join('') + '</tr></thead><tbody>'
          + x.lines.map(function(l){
              var cable = [l.cables && l.cables !== '1' ? l.cables + '×' : '', l.section].join('') + (l.cableType ? ' ' + l.cableType : '');
              var ins = l.insVal ? (l.insPre && l.insPre !== '=' ? l.insPre : '') + l.insVal + ' ' + (l.insUnit || '') : '';
              var loops = (l.loops || []).filter(function(m){ return m.z; }).map(function(m){ return (m.point ? m.point + ': ' : '') + m.z + ' ' + (m.unit || 'Ω') + (m.status === 'לא תקין' ? ' ✗' : ''); }).join('<br>');
              var st = l.status === 'תקין' ? '<b>✓ תקין</b>' : (l.status === 'לא תקין' ? '<b style="color:#c0392b">✗ לא תקין</b>' : esc(l.status));
              return '<tr style="break-inside:avoid; page-break-inside:avoid;"><td style="' + B + ' font-weight:700;">' + esc(l.no) + '</td><td style="' + B + '">' + esc(l.name) + '</td>'
                + '<td style="' + B + ' direction:ltr;">' + esc([l.size, l.type].filter(Boolean).join(' ')) + '</td><td style="' + B + '">' + esc(l.maker) + '</td>'
                + '<td style="' + B + ' direction:ltr;">' + esc(cable) + '</td><td style="' + B + ' direction:ltr;">' + esc(ins) + '</td>'
                + '<td style="' + B + ' direction:ltr; font-size:10px;">' + loops + '</td><td style="' + B + '">' + st + (l.notes ? (st ? '<br>' : '') + '<span style="font-size:10px;">' + esc(l.notes) + '</span>' : '') + '</td></tr>';
            }).join('') + '</tbody></table>';
      });
      var blk = { level:1, sectionKey:'gen-boards', title:'רישום ובדיקת לוחות חשמל', html: html + notesBlock };
      if(idx !== -1) blocks[idx] = blk; else { var at = -1; blocks.forEach(function(x, k){ if(at === -1 && /^gen-(finalcircuits|notes|conclusion|summary)$/.test(x.sectionKey || '')) at = k; }); if(at === -1) blocks.push(blk); else blocks.splice(at, 0, blk); }
    } catch(e){ console.error('hotfix-gen print', e); }
    return blocks;
  };
})();

/* תוספת: (1) סטטוס בסעיפי הבדיקה של המתקן — כמו בסרטון: תקין / לא תקין / N.R לא רלוונטי / N.C לא נבדק / N.A לא ישים;
   (2) כוונון הגנות מפסק — רשימת ערכים מוכנה לכל הגנה (L, S, I, G, Ir, Isd, Ii, Ig, Io), עם אפשרות להקליד ערך אחר. */
(function(){
  if(typeof selectField === 'function'){
    var origSel = selectField;
    selectField = function(label, path, value, options){
      try {
        if(typeof path === 'string' && /^generalElectricalInspectionReport\.installations\.\d+\.visualChecks\.\d+\.status$/.test(path)
           && Array.isArray(options) && options.join('|') === 'תקין|לא תקין|N.R'){
          var args = Array.prototype.slice.call(arguments); args[3] = ['תקין','לא תקין','N.R','N.C','N.A'];
          return origSel.apply(this, args);
        }
      } catch(e){}
      return origSel.apply(this, arguments);
    };
  }
  function range(a, b, st, d){ var o = []; for(var x = a; x <= b + 1e-9; x += st) o.push(x.toFixed(d)); return o; }
  var LISTS = {
    L: range(0.4, 1, 0.01, 2), Ir: range(0.4, 1, 0.01, 2), Io: range(0.4, 1, 0.01, 2),
    S: range(1.5, 10, 0.5, 1), Isd: range(1.5, 10, 0.5, 1),
    I: range(1.5, 25, 0.5, 1), Ii: range(1.5, 25, 0.5, 1),
    G: range(0.2, 1, 0.05, 2), Ig: range(0.2, 1, 0.05, 2)
  };
  if(typeof renderGeneralInspectionCards === 'function'){
    var orig = renderGeneralInspectionCards;
    renderGeneralInspectionCards = function(){
      var html = orig.apply(this, arguments);
      try {
        var used = {};
        html = html.replace(/(<input[^>]*data-textpath="[^"]*\.breakerProtections\.(\w+)\.value")/g, function(all, a, k){
          if(!LISTS[k]) return all; used[k] = 1; return a + ' list="gprot_' + k + '"';
        });
        var dl = Object.keys(used).map(function(k){ return '<datalist id="gprot_' + k + '">' + LISTS[k].map(function(v){ return '<option value="' + v + '">'; }).join('') + '</datalist>'; }).join('');
        if(dl) html += dl;
      } catch(e){ console.error('hotfix-gen prot', e); }
      return html;
    };
  }
})();

/* תיקון: בדוח כללי עם מתקן אחד או יותר — סעיפים 07 (יציאות לוח), 08 (מעגלים סופיים), מסקנות וטבלת סיכום
   לא הודפסו בכלל (הודפסו רק כשאין מתקנים). מוסיפים אותם בסוף, בלי כפילות של בדיקות 5.2 שכבר מודפסות בתוך המתקן. */
(function(){
  if(typeof buildGeneralReportBlocks !== 'function' || typeof buildGeneralInspectionExtrasBlocks !== 'function') return;
  var orig = buildGeneralReportBlocks;
  buildGeneralReportBlocks = function(){
    var blocks = orig.apply(this, arguments) || [];
    try {
      var g = state.generalElectricalInspectionReport;
      if(getReportType() === 'GENERAL' && g && (g.installations || []).length){
        var keep = { 'gen-boards':1, 'gen-finalcircuits':1, 'gen-conclusion':1, 'gen-summary':1 };
        buildGeneralInspectionExtrasBlocks().forEach(function(b){ if(b && keep[b.sectionKey]) blocks.push(b); });
      }
    } catch(e){ console.error('hotfix-gen extras', e); }
    return blocks;
  };
})();

/* תוספת: דוח כללי מודפס — כל טבלה בנפרד, ברוחב מלא, אחת מתחת לשנייה (בלי הצמדה של שתי טבלאות זו לצד זו),
   עם רווח ברור ביניהן. */
(function(){
  var CSS = '<style>.gen-sep{margin:0 0 16px;break-inside:avoid;page-break-inside:avoid}.gen-sep>table{width:100%!important;margin:0!important}</style>';
  function sep(html){
    if(!html || html.indexOf('<table') === -1) return html;
    var out = '', i = 0, depth = 0, start = -1, re = /<table\b|<\/table>/g, m;
    while((m = re.exec(html))){
      if(m[0] === '</table>'){ depth--; if(depth === 0 && start !== -1){ var end = m.index + 8; out += html.slice(i, start) + '<div class="gen-sep">' + html.slice(start, end) + '</div>'; i = end; start = -1; } }
      else { if(depth === 0) start = m.index; depth++; }
    }
    return out + html.slice(i);
  }
  ['buildGeneralReportBlocks', 'buildGeneralReportDetailsBlocks', 'buildGeneralElectricalSuppliesBlocks'].forEach(function(name){
    if(typeof window[name] !== 'function') return;
    var orig = window[name];
    window[name] = function(){
      var blocks = orig.apply(this, arguments) || [];
      try {
        if(getReportType() !== 'GENERAL') return blocks;
        blocks.forEach(function(b, k){ if(b && b.html){ b.html = sep(b.html); if(k === 0 && name === 'buildGeneralReportBlocks') b.html = CSS + b.html; } });
      } catch(e){ console.error('hotfix-gen sep', e); }
      return blocks;
    };
  });
})();
