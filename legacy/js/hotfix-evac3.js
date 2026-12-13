/* תוספת 12.12.2026 — דוח עמדות טעינה: הוסר סעיף "02 פרטים נוספים לדוח" מהטופס (לא נדרש, וממילא לא הודפס).
   "עמדות טעינה" הופך ל-02 והסעיפים שאחריו מתקדמים בהתאם. הנתונים הישנים לא נמחקים. */
(function(){
  if(typeof renderEvcsReportCards === 'function'){
    var origCards = renderEvcsReportCards;
    renderEvcsReportCards = function(){
      var html = origCards.apply(this, arguments);
      try {
        var s = html.indexOf('<section class="card" data-key="evcs-meta">');
        if(s !== -1){
          var e = html.indexOf('</section>', s);
          if(e !== -1) html = html.slice(0, s) + html.slice(e + 10);
        }
        html = html.replace('<span class="num">03</span> עמדות טעינה', '<span class="num">02</span> עמדות טעינה');
      } catch(err){ console.error('hotfix-evac3', err); }
      return html;
    };
  }
  if(typeof getSharedSectionsNextNumber === 'function'){
    var origNum = getSharedSectionsNextNumber;
    getSharedSectionsNextNumber = function(){
      try { if(getReportType() === 'EVCS') return 3; } catch(e){}
      return origNum.apply(this, arguments);
    };
  }
})();

/* תוספת: כשאמצעי הניתוק ליד העמדה הוא MCCB+RCD — הזנת פרטי המפסק המשולב (גודל, יצרן, IΔN, השהייה), כולל "אחר" לערך שונה */
(function(){
  var SIZES = ['4x25A','4x40A','4x63A','4x80A','4x100A','4x125A','4x160A','4x200A','4x250A','4x315A','4x400A','4x630A','4x800A','4x1000A','4x1250A'];
  var MAKERS = ['ABB','EATON','HAGER','LEGRAND','MERLIN GERIN','MOELLER','SCHNEIDER ELECTRIC','SIEMENS','SOCOMEC','CHINT','GENERAL ELECTRIC','SACE'];
  var IDN = ['30mA','100mA','300mA','500mA','1A','3A'];
  var DELAY = ['0 (מיידי)','60ms','150ms','300ms','500ms','1s'];
  var POLES = ['3P','4P'];
  function isComb(st){ var u = st && st.supply && st.supply.upstreamBreaker; return !!u && /MCCB\s*\+\s*RCD/i.test(u.disconnectMeansNearStation || ''); }
  function ensure(st){ var u = st.supply.upstreamBreaker; if(!u.combined) u.combined = { size:'', manufacturer:'', idn:'', delay:'', poles:'', model:'', notes:'' }; return u.combined; }
  if(typeof renderEvcsStationBody === 'function'){
    var orig = renderEvcsStationBody;
    renderEvcsStationBody = function(st, base){
      var html = orig.apply(this, arguments);
      try {
        if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC') || !isComb(st)) return html;
        var c = ensure(st), p = base + '.supply.upstreamBreaker.combined';
        var card = '<div class="gen-card" style="margin-top:10px; border-color:#8b5cf6;"><div class="gen-card-title" style="color:#8b5cf6;">🔀 מפסק משולב פחת (MCCB+RCD)</div>'
          + '<div class="grid2">' + selectWithCustom('גודל מפסק', p + '.size', c.size, SIZES) + selectWithCustom('יצרן', p + '.manufacturer', c.manufacturer, MAKERS) + '</div>'
          + '<div class="grid2">' + selectWithCustom('זרם זליגה IΔN (מכוון)', p + '.idn', c.idn, IDN) + selectWithCustom('השהייה', p + '.delay', c.delay, DELAY) + '</div>'
          + '<div class="grid2">' + selectField('קטבים', p + '.poles', c.poles, POLES) + textField('דגם', p + '.model', c.model) + '</div>'
          + textareaField('הערות למפסק המשולב', p + '.notes', c.notes)
          + '<div style="font-size:11.5px;color:var(--text-dim,#667);">אפשר לבחור "אחר (הזנה ידנית)" בכל רשימה כדי להזין ערך שונה.</div></div>';
        var anchor = '<div class="subhead">✅ בדיקות תקינות</div>';
        var i = html.indexOf(anchor);
        html = i === -1 ? html + card : html.slice(0, i) + card + html.slice(i);
      } catch(e){ console.error('hotfix-evac3 combined', e); }
      return html;
    };
  }
  if(typeof buildEvcsReportBlocks === 'function'){
    var origP = buildEvcsReportBlocks;
    buildEvcsReportBlocks = function(){
      var blocks = origP.apply(this, arguments);
      try {
        var stations = (state.evcsReport && state.evcsReport.stations) || [];
        (blocks || []).forEach(function(b){
          var m = /^evcs-station-(\d+)$/.exec((b && b.sectionKey) || ''); if(!m) return;
          var st = stations[+m[1]]; if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC') || !isComb(st)) return;
          var c = st.supply.upstreamBreaker.combined || {};
          var rows = [['גודל מפסק', c.size], ['יצרן', c.manufacturer], ['IΔN מכוון', c.idn], ['השהייה', c.delay], ['קטבים', c.poles], ['דגם', c.model]].filter(function(r){ return r[1]; });
          if(!rows.length && !c.notes) return;
          var t = b.html.indexOf('>מפסקים והגנות</td>'); if(t === -1) return;
          var e = b.html.indexOf('</table>', t); if(e === -1) return;
          var esc = function(v){ return escapeHtml(String(v == null ? '' : v)); };
          var kv = function(r){ return r ? '<td class="tinfo-label">' + esc(r[0]) + ':</td><td class="tinfo-value">' + esc(r[1]) + '</td>' : '<td class="tinfo-label"></td><td class="tinfo-value"></td>'; };
          var add = '<tr><td colspan="6" style="background:#eef3f8; border:1px solid #bbb; padding:6px 10px; font-weight:900; font-size:14px; text-align:center; -webkit-print-color-adjust:exact; print-color-adjust:exact;">מפסק משולב פחת (MCCB+RCD):</td></tr>';
          for(var i = 0; i < rows.length; i += 3) add += '<tr>' + kv(rows[i]) + kv(rows[i + 1]) + kv(rows[i + 2]) + '</tr>';
          if(c.notes) add += '<tr><td class="tinfo-label">הערות:</td><td class="tinfo-value" colspan="5">' + esc(c.notes) + '</td></tr>';
          b.html = b.html.slice(0, e) + add + b.html.slice(e);
        });
      } catch(e){ console.error('hotfix-evac3 combined print', e); }
      return blocks;
    };
  }
})();
