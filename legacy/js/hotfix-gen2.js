
/* תוספת: דוח כללי — עמוד לכל לוח בסגנון הדוח מהסרטון (VLF):
   כותרת ממוספרת + מיקום, פרטי לוח חשמל בשורה, הזנה עם מפסק ראשי ומפסק מזין זה לצד זה, לולאות תקלה,
   תוצאות בדיקה (רציפות / בידוד / מפסק מגן) עם מקרא, טבלת בדיקות כלליות, הערות ותמונות.
   בסוף הדוח: "אישור תיקון הסתייגויות" לחתימת החשמלאי (כשיש ליקוי או אישור בתנאי). */
(function(){
  if(typeof buildGeneralReportBlocks !== 'function') return;
  function e(s){ return escapeHtml(String(s == null ? '' : s)); }
  function fm(v, u){ return v ? (typeof formatMeasurement === 'function' ? formatMeasurement(v, u || '') : v + ' ' + (u || '')) : ''; }
  function C(){ return reportHeadingColors(); }
  var BD = 'border:1px solid #333; padding:4px 6px;';
  var PX = '-webkit-print-color-adjust:exact; print-color-adjust:exact;';
  function T(inner){ return '<div class="vlf-t" style="margin:0 0 14px; break-inside:avoid; page-break-inside:avoid;"><table style="width:100%; border-collapse:collapse; border:2px solid #222; font-size:11px; direction:rtl;">' + inner + '</table></div>'; }
  function title(t, n){ var c = C(); return '<tr><td colspan="' + n + '" style="' + BD + ' background:' + c.bg + '; color:' + c.text + '; font-weight:900; font-size:13px; text-align:center; ' + PX + '">' + t + '</td></tr>'; }
  function sub(t, n){ return '<tr><td colspan="' + n + '" style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + PX + '">' + t + '</td></tr>'; }
  function mark(s){
    if(!s) return '';
    if(/^(תקין|V|✓|✔)$/.test(s) || s === 'עבר') return '<b style="color:#1e8e4e; font-size:13px;">✔</b>';
    if(/^(לא תקין|X|✗|נכשל)$/.test(s)) return '<b style="color:#c0392b; font-size:13px;">✗</b>';
    return '<b>' + e(s) + '</b>';
  }
  var LEGEND = '<tr><td colspan="5" style="' + BD + ' font-size:10px; text-align:center; background:#fafafa; ' + PX + '"><b style="color:#1e8e4e">✔</b> תקין &nbsp;&nbsp; <b style="color:#c0392b">✗</b> לא תקין &nbsp;&nbsp; <b>N.R</b> לא רלוונטי &nbsp;&nbsp; <b>N.C</b> לא נבדק &nbsp;&nbsp; <b>N.A</b> לא ישים</td></tr>';

  function boardTable(inst){
    var eb = inst.electricalBoard; if(!eb || !eb.enabled) return '';
    var st = function(o){ return o && o.status ? o.status + (o.status === 'קיים ולא תקין' && o.notes ? ' — ' + o.notes : '') : ''; };
    var cols = [['מספר עבודה', eb.workNumber], ['סוג הלוח', eb.boardType === 'אחר' ? eb.boardTypeOther : eb.boardType], ['תקן הלוח', eb.boardStandard === 'אחר' ? eb.boardStandardOther : eb.boardStandard],
      ['גילוי', st(eb.detection)], ['ניתוק', st(eb.disconnection)], ['כיבוי', st(eb.fireSuppression)], ['מערכת החלפה', eb.changeoverSystem && (eb.changeoverSystem.type === 'אחר' ? eb.changeoverSystem.other : eb.changeoverSystem.type)]].filter(function(c){ return c[1]; });
    if(!cols.length) return '';
    return T(title('פרטי לוח חשמל', cols.length)
      + '<tr>' + cols.map(function(c){ return '<td style="' + BD + ' background:#eef3f8; font-weight:700; text-align:center; ' + PX + '">' + e(c[0]) + ':</td>'; }).join('') + '</tr>'
      + '<tr>' + cols.map(function(c){ return '<td style="' + BD + ' text-align:center;">' + e(c[1]) + '</td>'; }).join('') + '</tr>');
  }

  function protText(bp){
    if(!bp) return '';
    return Object.keys(bp).filter(function(k){ return bp[k] && bp[k].active && bp[k].value; }).map(function(k){ return k + '=' + bp[k].value + (bp[k].unit && !/[a-zA-Z]$/.test(bp[k].value) ? bp[k].unit : ''); }).join(', ');
  }
  function supplyTables(inst){
    if(!inst.electricalSupplies || !inst.electricalSupplies.enabled) return '';
    var out = '';
    (inst.electricalSupplies.items || []).forEach(function(s){
      var main = [
        ['גודל מבטח', s.mainBreakerSize ? (s.mainBreakerPoles ? s.mainBreakerPoles + 'x' : '') + s.mainBreakerSize + (/A$/i.test(s.mainBreakerSize) ? '' : 'A') : ''],
        ['יצרן וסוג מבטח', [s.mainBreakerType === 'אחר' ? s.mainBreakerTypeOther : s.mainBreakerType, s.breakerManufacturer].filter(Boolean).join(' | ')],
        ['שם מבטח', s.mainBreaker], ['ערכי כוונון', protText(s.breakerProtections)],
        ['גודל חיבור', s.connectionSize ? (s.connectionSizePoles ? s.connectionSizePoles + 'x' : '') + s.connectionSize + (/A$/i.test(s.connectionSize) ? '' : 'A') : ''],
        ['חתך כבל הזנה', [s.parallelCables && s.parallelCables !== '1' ? s.parallelCables + '×' : '', s.crossSection === 'אחר' ? s.crossSectionOther : s.crossSection].join('') + ((s.cableType === 'אחר' ? s.cableTypeOther : s.cableType) ? ' ' + (s.cableType === 'אחר' ? s.cableTypeOther : s.cableType) : '')],
        ['מוליך הארקה', [s.groundCrossSection === 'אחר' ? s.groundCrossSectionOther : s.groundCrossSection, s.groundConductorType === 'אחר' ? s.groundConductorTypeOther : s.groundConductorType].filter(Boolean).join(' ')]
      ].filter(function(r){ return r[1] && String(r[1]).trim(); });
      var ps = s.powerSource || {};
      var feed = [
        ['גודל מבטח', ps.breakerSize ? (ps.poles ? ps.poles + 'x' : '') + ps.breakerSize + (/A$/i.test(ps.breakerSize) ? '' : 'A') : ''],
        ['יצרן וסוג מבטח', [ps.breakerType === 'אחר' ? ps.breakerTypeOther : ps.breakerType, ps.manufacturer].filter(Boolean).join(' | ')],
        ['מספר מעגל', ps.circuitNumber]
      ].filter(function(r){ return r[1] && String(r[1]).trim(); });
      if(!main.length && !feed.length && !s.supplySource) return;
      var mainHead = 'מפסק ראשי' + (s.boardName ? ' בלוח ' + s.boardName : '') + (s.cellNumber ? ' תא ' + s.cellNumber : '');
      var feedHead = 'מפסק מזין' + (ps.description ? ' בלוח ' + ps.description : '');
      var both = s.powerSourceEnabled && feed.length;
      var n = both ? 4 : 2, rows = '';
      if(both){
        rows += '<tr><td colspan="2" style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + PX + '">' + e(mainHead) + '</td><td colspan="2" style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + PX + '">' + e(feedHead) + '</td></tr>';
        for(var i = 0; i < Math.max(main.length, feed.length); i++){
          var a = main[i], b = feed[i];
          rows += '<tr>' + (a ? '<td style="' + BD + ' background:#f4f7fa; font-weight:700; width:18%; ' + PX + '">' + e(a[0]) + ':</td><td style="' + BD + ' text-align:center; width:32%;">' + e(a[1]) + '</td>' : '<td style="' + BD + '"></td><td style="' + BD + '"></td>')
            + (b ? '<td style="' + BD + ' background:#f4f7fa; font-weight:700; width:18%; ' + PX + '">' + e(b[0]) + ':</td><td style="' + BD + ' text-align:center; width:32%;">' + e(b[1]) + '</td>' : '<td style="' + BD + '"></td><td style="' + BD + '"></td>') + '</tr>';
        }
      } else {
        if(main.length) rows += sub(e(mainHead), 2);
        main.forEach(function(a){ rows += '<tr><td style="' + BD + ' background:#f4f7fa; font-weight:700; width:35%; ' + PX + '">' + e(a[0]) + ':</td><td style="' + BD + ' text-align:center;">' + e(a[1]) + '</td></tr>'; });
      }
      out += T(title(e(s.supplySource || s.title || 'הזנת חשמל'), n) + rows);
    });
    return out;
  }

  function loopTable(inst){
    var rows = (inst.loopTests || []).filter(function(r){ return r.point && (r.Z || r.Isc || r.status); });
    if(!rows.length) return '';
    var h = '<tr>' + ['בדיקה','Z - עכבה','Isc - זרם תקלה','תקינות','הערות'].map(function(x){ return '<td style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + PX + '">' + x + '</td>'; }).join('') + '</tr>';
    return T(title('לולאות תקלה', 5) + h + rows.map(function(r){
      return '<tr><td style="' + BD + ' text-align:center; font-weight:700; direction:ltr;">' + e(r.point) + '</td><td style="' + BD + ' text-align:center; direction:ltr;">' + e(fm(r.Z, r.ZUnit)) + '</td><td style="' + BD + ' text-align:center; direction:ltr;">' + e(fm(r.Isc, r.IscUnit)) + '</td><td style="' + BD + ' text-align:center;">' + mark(r.status) + '</td><td style="' + BD + '">' + e(r.notes) + '</td></tr>';
    }).join(''));
  }

  function rcdData(sec){
    var r = sec.rcd || {};
    var info = [r.equipmentNumber ? 'מס\' ציוד: ' + r.equipmentNumber : '', r.manufacturer, r.breakerType === 'אחר' ? r.breakerTypeOther : r.breakerType, r.breakerSize, r.idnValue ? 'IΔN=' + r.idnValue + (r.idnUnit || 'mA') : ''].filter(Boolean);
    var meas = [];
    (typeof GENERAL_RCD_TEST_TYPES !== 'undefined' ? GENERAL_RCD_TEST_TYPES : []).forEach(function(k){
      var t = r.tests && r.tests[k]; if(!t || !t.selected) return;
      [['positive','+'],['negative','-']].forEach(function(d){
        var x = t[d[0]]; if(!x || !x.selected || (!x.current && !x.time)) return;
        meas.push(k + '(' + d[1] + '): ' + [x.current ? 'I=' + x.current + (x.currentUnit || 'mA') : '', x.time ? 'T=' + x.time + (x.timeUnit || 'ms') : ''].filter(Boolean).join(', '));
      });
    });
    return { info: info, meas: meas, status: r.generalResult, notes: r.generalNotes };
  }

  // ממסר זליגה: מדידות + "בדיקה כללית" (מציג את כל סוגי הבדיקות)
  function leakMeas(lr){
    var KEYS = ['RAMP','0.5×IΔn','1×IΔn','5×IΔn'], out = [];
    if(lr.generalCheck) out.push('בדיקה כללית: ' + KEYS.join(', '));
    KEYS.forEach(function(k){
      var t = lr.tests && lr.tests[k]; if(!t || !t.selected) return;
      [['positive','+'],['negative','-']].forEach(function(d){
        var x = t[d[0]]; if(!x || !x.selected || (!x.current && !x.time)) return;
        out.push(k + '(' + d[1] + '): ' + [x.current ? 'I=' + x.current + (x.currentUnit || 'mA') : '', x.time ? 'T=' + x.time + (x.timeUnit || 'ms') : ''].filter(Boolean).join(', '));
      });
    });
    var vd = lr.voltageDropOnCommandDisconnect, lp = lr.loopMatchCheck;
    if(vd && vd.status) out.push('הפסקת מתח בניתוק פיקוד: ' + vd.status);
    if(lp && (lp.status || lp.loopValue)) out.push('התאמה ללולאת תקלה' + (lp.loopValue ? ' (' + lp.loopValue + 'Ω)' : '') + (lp.status ? ': ' + lp.status : ''));
    return out;
  }

  function resultsTable(inst, idx){
    var groups = [];
    var gc = (inst.groundingContinuity || []).filter(function(r){ return r.point && (r.value || r.status); });
    if(gc.length) groups.push({ name:'רציפות הארקה', rows: gc.map(function(r){ return [e(r.point), e(fm(r.value, r.unit)) + (r.requiredValue ? '<br><span dir="rtl" style="font-size:9.5px;color:#555;">נדרש: <bdi dir="ltr">' + e(r.requiredValue) + '</bdi></span>' : ''), r.status, r.notes]; }) });
    var ins = (inst.insulationTests || []).filter(function(r){ return r.point && (r.value || r.status); });
    if(ins.length) groups.push({ name:'התנגדות בידוד', rows: ins.map(function(r){ return [e(r.point), r.value ? 'RIso ' + e(r.sign || '') + ' ' + e(r.value) + e(r.unit || 'MΩ') : '', r.status, r.notes]; }) });
    var extra = [], general = [];
    try {
      (typeof getOrderedAdditionalTests === 'function' ? getOrderedAdditionalTests(inst, idx === 0) : []).forEach(function(en){
        if(en.ref.type === 'visual'){ var v = en.data; if(v.description && v.status) general.push([e(v.description), v.status, v.notes]); return; }
        var sec = en.data;
        if(sec.kind === 'rcd'){ var d = rcdData(sec); if(d.info.length || d.meas.length || d.status) extra.push({ name:'מפסק מגן', rows:[[d.info.map(e).join('<br>'), d.meas.map(e).join('<br>'), d.status, d.notes]] }); }
        else if(sec.kind === 'leakageRelay'){ var lr = sec.leakageRelay || {}; var inf = [lr.breakerName, lr.deviceType, lr.idnValue ? 'IΔN=' + lr.idnValue + (lr.idnUnit || 'mA') : '', lr.timeValue ? 'T=' + lr.timeValue + (lr.timeUnit || 'ms') : ''].filter(Boolean); var lm = leakMeas(lr); if(inf.length || lm.length || lr.generalResult) extra.push({ name:'ממסר זליגה', rows:[[inf.map(e).join('<br>'), lm.map(e).join('<br>'), lr.generalResult, lr.generalNotes]] }); }
        else if(sec.kind === 'custom' || !sec.kind){ if(sec.customResult || sec.customNotes || sec.customDescription) general.push([e(sec.title || 'בדיקה'), sec.customResult, [sec.customDescription, sec.customNotes].filter(Boolean).join(' — ')]); }
        else { var x = buildSingleGenInspectionItemHtml(sec); if(x && x.html) extra.push({ raw: x.html }); }
      });
    } catch(err){ console.error('vlf ordered', err); }
    var out = '';
    var rowsHtml = '';
    groups.concat(extra.filter(function(x){ return !x.raw; })).forEach(function(g){
      g.rows.forEach(function(r, i){
        rowsHtml += '<tr>' + (i === 0 ? '<td rowspan="' + g.rows.length + '" style="' + BD + ' font-weight:800; text-align:center; background:#f4f7fa; width:16%; ' + PX + '">' + e(g.name) + '</td>' : '')
          + '<td dir="auto" style="' + BD + ' text-align:center; font-weight:700; width:20%;">' + r[0] + '</td><td style="' + BD + ' text-align:center; direction:ltr; font-size:10.5px;">' + r[1] + '</td>'
          + '<td style="' + BD + ' text-align:center; width:9%;">' + mark(r[2]) + '</td><td style="' + BD + ' width:22%;">' + e(r[3]) + '</td></tr>';
      });
    });
    if(rowsHtml){
      out += T(title('תוצאות בדיקה', 5) + LEGEND
        + '<tr>' + ['סוג בדיקה','בדיקה','נתונים ומדידות','תקינות','הערות'].map(function(x){ return '<td style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + PX + '">' + x + '</td>'; }).join('') + '</tr>' + rowsHtml);
    }
    extra.filter(function(x){ return x.raw; }).forEach(function(x){ out += x.raw; });
    var gen = '';
    if(general.length){
      gen = T('<tr>' + ['סוג בדיקה','תקינות','הערות'].map(function(x, k){ return '<td style="' + BD + ' background:#e3f0fb; font-weight:800; text-align:center; ' + (k === 0 ? 'width:40%;' : k === 1 ? 'width:12%;' : '') + PX + '">' + x + '</td>'; }).join('') + '</tr>'
        + general.map(function(r){ return '<tr><td style="' + BD + ' font-weight:700;">' + r[0] + '</td><td style="' + BD + ' text-align:center;">' + mark(r[1]) + '</td><td style="' + BD + '">' + e(r[2]) + '</td></tr>'; }).join(''));
    }
    return { main: out, general: gen };
  }

  function notesBox(inst){
    var lines = [];
    ['insulationSectionNotes','additionalTestsSectionNotes','groundingContinuitySectionNotes'].forEach(function(k){ if(inst[k] && inst[k].trim()) lines.push(inst[k].trim()); });
    (inst.deficiencies || []).forEach(function(d, i){ if(d.description) lines.push((d.number || i + 1) + '. ' + d.description + (d.recommendation ? ' — המלצה: ' + d.recommendation : '')); });
    if(!lines.length) return '';
    return T(title('הערות', 1) + lines.map(function(l){ return '<tr><td style="' + BD + ' padding:6px 8px;">' + e(l) + '</td></tr>'; }).join(''));
  }

  function photos(inst){
    var ps = (inst.boardPhotos || []).filter(function(p){ return p.dataUrl || p.cloudPath; });
    if(!ps.length) return '';
    return '<h3 style="text-align:center; font-size:14px; font-weight:900; text-decoration:underline; margin:6px 0 10px;">תמונות מהבדיקה</h3>' + ps.map(function(p, i){
      return '<div style="border:1px solid #999; border-radius:6px; overflow:hidden; margin:0 auto 14px; max-width:85%; break-inside:avoid; page-break-inside:avoid;"><img src="' + resolvePhotoSrc(p) + '" data-cloudpath="' + escapeAttr(p.cloudPath || '') + '" style="width:100%; max-height:430px; object-fit:contain; display:block;">'
        + '<div style="text-align:center; font-size:11px; padding:4px; background:#f6f6f6; ' + PX + '">תמונה ' + (p.photoNumber || i + 1) + (p.caption ? ' — ' + e(p.caption) : '') + '</div></div>';
    }).join('');
  }

  function extrasTables(inst){
    var h = '';
    if(inst.testedEquipment && inst.testedEquipment.enabled){
      (inst.testedEquipment.items || []).filter(function(it){ return it.name || it.type || it.model || it.serialNo; }).forEach(function(it, i){
        var r = [['שם הציוד', it.name], ['סוג', it.type], ['יצרן', it.manufacturer], ['דגם', it.model], ['מספר סידורי', it.serialNo], ['הספק', it.power], ['מיקום', it.location]].filter(function(x){ return x[1]; });
        h += T(title('ציוד נבדק #' + (i + 1), r.length) + '<tr>' + r.map(function(x){ return '<td style="' + BD + ' background:#eef3f8; font-weight:700; text-align:center; ' + PX + '">' + e(x[0]) + '</td>'; }).join('') + '</tr><tr>' + r.map(function(x){ return '<td style="' + BD + ' text-align:center;">' + e(x[1]) + '</td>'; }).join('') + '</tr>');
      });
    }
    if(inst.upsTestsEnabled){
      var u = (inst.upsTests || []).filter(function(t){ return t.status; });
      if(u.length) h += T(title('בדיקות UPS / אל-פסק', 2) + u.map(function(t){ return '<tr><td style="' + BD + ' font-weight:700;">' + e(t.name) + '</td><td style="' + BD + ' text-align:center; width:15%;">' + mark(t.status) + '</td></tr>'; }).join(''));
    }
    return h;
  }

  function instHtml(inst, idx){
    var c = C(), name = inst.installationName || ('מתקן ' + (idx + 1));
    var h = T('<tr><td style="' + BD + ' background:' + c.bg + '; color:' + c.text + '; font-weight:900; font-size:14px; text-align:center; ' + PX + '">' + (idx + 1) + '. ' + e(name) + '</td></tr>'
      + (inst.location ? '<tr><td style="' + BD + ' background:#e3f0fb; text-align:center; font-weight:700; ' + PX + '">מיקום: ' + e(inst.location) + '</td></tr>' : ''));
    var rt = resultsTable(inst, idx);
    h += boardTable(inst) + extrasTables(inst) + supplyTables(inst) + loopTable(inst) + rt.main;
    // סוגי הבדיקות (הטבלה הכללית) + הערות + תמונות — בעמוד נפרד
    var p2 = rt.general + notesBox(inst) + photos(inst);
    if(p2){
      p2 = T('<tr><td style="' + BD + ' background:' + c.bg + '; color:' + c.text + '; font-weight:900; font-size:14px; text-align:center; ' + PX + '">' + (idx + 1) + '. ' + e(name) + ' — סוגי בדיקות</td></tr>') + p2;
    }
    return { h: h, p2: p2 };
  }

  var orig = buildGeneralReportBlocks;
  buildGeneralReportBlocks = function(){
    var blocks = orig.apply(this, arguments) || [];
    try {
      var g = state.generalElectricalInspectionReport; if(!g || getReportType() !== 'GENERAL') return blocks;
      var insts = g.installations || [];
      var out = [], seen = 0;
      blocks.forEach(function(b){
        var m = b && /^gen-installation-(.+)$/.exec(b.sectionKey || '');
        if(!m){ out.push(b); return; }
        var idx = -1; insts.forEach(function(x, k){ if(x.id === m[1]) idx = k; });
        if(idx === -1){ out.push(b); return; }
        var ih = instHtml(insts[idx], idx);
        out.push({ level:1, sectionKey:b.sectionKey, title:b.title, html: ih.h, pageBreak: seen > 0 });
        if(ih.p2) out.push({ level:1, sectionKey:b.sectionKey + '-checks', title:(b.title || '') + ' — סוגי בדיקות', html: ih.p2, pageBreak: true });
        seen++;
      });
      // אישור תיקון הסתייגויות — כשיש ליקוי או אישור בתנאי
      var anyBad = JSON.stringify(insts).indexOf('"לא תקין"') !== -1 || g.conclusionKey === 'ok_cond';
      if(anyBad && insts.length){
        var cc = C();
        var box = '<div style="margin:18px 0; break-inside:avoid; page-break-inside:avoid;"><table style="width:100%; border-collapse:collapse; border:2px solid #222; font-size:11.5px; direction:rtl;">'
          + '<tr><td colspan="4" style="' + BD + ' background:' + cc.bg + '; color:' + cc.text + '; font-weight:900; font-size:13px; text-align:center; ' + PX + '">אישור תיקון הסתייגויות:</td></tr>'
          + '<tr><td colspan="4" style="' + BD + ' text-align:center; line-height:1.6; padding:8px 10px;">אני החשמלאי החתום מטה מאשר כי תיקנתי את ההסתייגויות המפורטות בדו"ח זה.<br>תיקוני הליקויים המפורטים לעיל, בוצעו על ידי ולפי כללי המקצוע והבטיחות הטובים ובהתאם לחוק החשמל ותקנותיו התשי"ד 1954 ותקני מכון התקנים הישראלי הנוגעים למתקני צריכה חשמליים.</td></tr>'
          + '<tr>' + ['שם החשמלאי:','סוג רישיון:','מס\' רישיון:','חתימה:'].map(function(x){ return '<td style="' + BD + ' background:#eef3f8; font-weight:700; text-align:center; width:25%; ' + PX + '">' + x + '</td>'; }).join('') + '</tr>'
          + '<tr>' + [0,1,2,3].map(function(){ return '<td style="' + BD + ' height:34px;"></td>'; }).join('') + '</tr></table></div>';
        out.push({ level:1, sectionKey:'gen-fix-approval', title:'אישור תיקון הסתייגויות', html: box });
      }
      return out;
    } catch(err){ console.error('hotfix-gen vlf', err); return blocks; }
  };
})();
