/* תוספת 12.12.2026 — עמדת AC בדוח המודפס:
   1) טבלת "בדיקת מפסק מגן והתקן זליגה" מתחילה בעמוד נפרד (פחות צפוף).
   2) "מפסקים והגנות" כטבלה ברורה עם "מפסק ההזנה" (המפסק המזין את העמדה) ו"מפסק מגן במעלה הזינה" — מודפסת תמיד,
      כמו בדוח הקודם; פרטי הכבל עוברים לטבלת "פרטי עמדת טעינה". */
(function(){
  if(typeof buildEvcsReportBlocks !== 'function') return;
  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function head(){ var c = reportHeadingColors(); return 'background:' + c.bg + '; color:' + c.text + '; border:1px solid #bbb; border-bottom:2px solid ' + c.accent + '; font-weight:800; text-align:center; padding:8px 10px; font-size:13px; -webkit-print-color-adjust:exact; print-color-adjust:exact;'; }
  function unit(v, u){ return v ? v + (u && !/[a-zA-Z]$/.test(String(v)) ? ' ' + u : '') : ''; }
  function prot(p){
    if(!p) return '';
    return ['G','I','S','L','Io','Ii','Ir','Isd'].filter(function(k){ return p[k] && p[k].enabled; }).map(function(k){ return k + ':' + (p[k].value || ''); }).join(' | ');
  }
  // מוצא טבלה לפי הכותרת שלה ומחזיר [start,end] בתוך ה-html
  function findTable(html, title){
    var t = html.indexOf('>' + title + '</td>'); if(t === -1) return null;
    var s = html.lastIndexOf('<table', t), e = html.indexOf('</table>', t);
    return (s === -1 || e === -1) ? null : [s, e + 8];
  }
  function kv(l, v){ return '<td class="tinfo-label">' + esc(l) + ':</td><td class="tinfo-value">' + esc(v) + '</td>'; }
  function sub(t, n){ return '<tr><td colspan="' + n + '" style="background:#eef3f8; border:1px solid #bbb; font-weight:800; padding:6px 10px; text-align:right; -webkit-print-color-adjust:exact; print-color-adjust:exact;">' + esc(t) + '</td></tr>'; }

  function stationTable(st){
    var s = st.supply, ac = st.ac || {};
    var rows = [['יצרן', st.manufacturer], ['דגם', st.model], ['מספר סידורי', st.serialNo], ['הספק', unit(st.ratedPower, 'kW')],
      ['תקן העמדה', ((ac.standards || {}).selected || []).join(', ')], [st.stationType === 'DC' ? 'סוג מחבר' : 'טיפוס תקע', st.connectorType],
      ['חתך כבל (mm²)', [s.cableCrossSection, s.cableType].filter(Boolean).join(' ')], ['מוליך הארקה (mm²)', [s.peCrossSection, s.peConductor].filter(Boolean).join(' ')],
      ['מיקום ההתקנה', st.installLocation], ['שנת ייצור', st.yearOfManufacture]].filter(function(r){ return r[1]; });
    if(!rows.length) return '';
    var h = '<table class="tinfo-table-2col" style="break-inside:avoid; page-break-inside:avoid;"><tr><td colspan="4" style="' + head() + '">פרטי עמדת טעינה</td></tr>';
    for(var i = 0; i < rows.length; i += 2) h += '<tr>' + kv(rows[i][0], rows[i][1]) + (rows[i + 1] ? kv(rows[i + 1][0], rows[i + 1][1]) : '<td class="tinfo-label"></td><td class="tinfo-value"></td>') + '</tr>';
    return h + '</table>';
  }
  function breakersTable(st){
    var s = st.supply, sb = s.supplyBreaker || {}, ub = s.upstreamBreaker || {};
    return '<table class="tinfo-table-2col" style="break-inside:avoid; page-break-inside:avoid; table-layout:fixed; width:100%;"><colgroup><col style="width:15%"><col style="width:19%"><col style="width:12%"><col style="width:21%"><col style="width:12%"><col style="width:21%"></colgroup><tr><td colspan="6" style="' + head() + '">מפסקים והגנות</td></tr>'
      + sub('מפסק ההזנה (המפסק המזין את העמדה):', 6)
      + '<tr>' + kv('זרם נקוב', sb.ratedCurrent) + kv('יצרן', sb.manufacturer) + kv('הגנות', prot(sb.protections)) + '</tr>'
      + ((s.panelName || s.circuitNumber) ? '<tr>' + kv('לוח מזין', s.panelName) + kv('מספר מעגל', s.circuitNumber) + '<td class="tinfo-label"></td><td class="tinfo-value"></td></tr>' : '')
      + sub('מפסק מגן במעלה הזינה:', 6)
      + '<tr>' + kv('זרם נקוב', ub.ratedCurrent) + kv('יצרן', ub.manufacturer) + '<td class="tinfo-label"></td><td class="tinfo-value"></td></tr>'
      + '<tr>' + kv('שיטת הגנה בעמדה', ub.protectionMethod) + kv('אמצעי ניתוק ליד העמדה', ub.disconnectMeansNearStation) + '<td class="tinfo-label"></td><td class="tinfo-value"></td></tr>'
      + '</table>';
  }

  // כותרות הטבלאות בעמדה: באמצע, גופן גדול יותר ב-1 ועבה יותר — כדי שיהיה ברור מה הכותרת של כל טבלה
  function boldTitles(html){
    return html.replace(/<td colspan="(\d+)" style="([^"]*)"/g, function(all, n, style){
      if(+n < 3) return all;
      var st2 = style.replace(/font-weight:\s*\d+;?/g, '').replace(/font-size:\s*[\d.]+px;?/g, '').replace(/text-align:\s*\w+;?/g, '');
      return '<td colspan="' + n + '" style="' + st2 + ' font-weight:900; font-size:14px; text-align:center;"';
    });
  }

  // רווח ברור בין הטבלאות של העמדה + מסגרת חיצונית עבה יותר
  function spaceTables(html){
    return html.replace(/<table\b([^>]*)>/g, function(all, attrs){
      if(/style="/.test(attrs)) return '<table' + attrs.replace(/style="/, 'style="margin-top:0; margin-bottom:18px; border:2px solid #2b2b2b; border-collapse:collapse; ') + '>';
      return '<table' + attrs + ' style="margin-bottom:18px; border:2px solid #2b2b2b; border-collapse:collapse;">';
    });
  }

  // לולאת תקלה: היחידה (A / Ω) רשומה ליד כל ערך, מימין למספר
  function loopUnits(html, st){
    var r = findTable(html, 'מדידת לולאת תקלה'); if(!r) return html;
    var rows = ((st.ac || {}).loopImpedance || {}).rows || [];
    var tbl = html.slice(r[0], r[1]);
    rows.forEach(function(row){
      [['Isc', 'A'], ['Z', 'Ω']].forEach(function(x){
        var v = row[x[0]]; if(!v || /[AΩ]\s*$/.test(String(v))) return;
        var cell = '<td style="text-align:center;">' + esc(v) + '</td>';
        var i = tbl.indexOf(cell, tbl.indexOf('>' + esc(row.testPoint) + '</td>'));
        if(i !== -1) tbl = tbl.slice(0, i) + '<td style="text-align:center;"><bdi dir="ltr">' + esc(v) + ' ' + x[1] + '</bdi></td>' + tbl.slice(i + cell.length);
      });
    });
    return html.slice(0, r[0]) + tbl + html.slice(r[1]);
  }

  var orig = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){
    var blocks = orig.apply(this, arguments);
    try {
      var stations = (state.evcsReport && state.evcsReport.stations) || [];
      (blocks || []).forEach(function(b){
        if(!b || !b.html) return;
        if(b.html.indexOf('class="evac-rcd-print" style="') !== -1)
          b.html = b.html.split('class="evac-rcd-print" style="').join('class="evac-rcd-print" style="break-before:page; page-break-before:always; padding-top:4px; ');
        var m = /^evcs-station-(\d+)$/.exec(b.sectionKey || ''); if(!m) return;
        // כותרת "עמדה N — AC": רק כשיש יותר מעמדה אחת, ובאמצע הדף
        if(/^<h2>/.test(b.html)){
          var multi = stations.filter(function(x){ return x && x.stationType; }).length > 1;
          b.html = multi ? b.html.replace(/^<h2>/, '<h2 style="text-align:center;">') : b.html.replace(/^<h2>[\s\S]*?<\/h2>/, '');
        }
        var st = stations[+m[1]]; if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC')) return;
        // מחליפים את "פרטי עמדת טעינה" + "כבלים, מפסקים והגנות" בשתי טבלאות בסגנון הדוח הקודם
        var cb = findTable(b.html, 'כבלים, מפסקים והגנות');
        var sd = findTable(b.html, 'פרטי עמדת טעינה');
        var newHtml = stationTable(st) + breakersTable(st);
        if(sd && cb && sd[1] <= cb[0]) b.html = b.html.slice(0, sd[0]) + newHtml + b.html.slice(cb[1]);
        else if(cb) b.html = b.html.slice(0, cb[0]) + breakersTable(st) + b.html.slice(cb[1]);
        else if(sd) b.html = b.html.slice(0, sd[1]) + breakersTable(st) + b.html.slice(sd[1]);
        else { var i = b.html.indexOf('</h2>'); i = i === -1 ? 0 : i + 5; b.html = b.html.slice(0, i) + newHtml + b.html.slice(i); }
        b.html = spaceTables(boldTitles(loopUnits(b.html, st)));
      });
    } catch(e){ console.error('hotfix-evac2', e); }
    return blocks;
  };
})();
