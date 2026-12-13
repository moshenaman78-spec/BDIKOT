/* תוספת 12.12.2026 — עמדת טעינה AC (ומאז גם DC, באותו מבנה): טופס והדפסה חדשים, בעיצוב של התוכנה שלנו, עם הפרמטרים
   מהסרטון (רשימות בחירה, טבלת בדיקות תקינות ✓/✗/N.A, בידוד בטבלה, לולאת תקלה לכל זוג,
   מפסק מגן עם בחירת בדיקות וכיוון (+)/(−), התקני זליגה 6/60/200mA).
   עמדות DC לא משתנות. נתונים קיימים נשמרים (אותם שדות), שדות חדשים מתווספים בלבד. */
(function(){
  if(typeof renderEvcsStationBody !== 'function' || typeof buildEvcsReportBlocks !== 'function') return;

  var VOLT = ['230V','400V'];
  var CONN = ['1x16A','1x25A','1x32A','1x40A','1x63A','3x16A','3x20A','3x25A','3x32A','3x40A','3x63A','3x80A','3x100A','3x125A','3x160A','3x250A'];
  var SRC = ['לוח ציבורי','לוח דירה','לוח קומתי','לוח חלוקה','לוח ראשי'];
  var PROT = ['TT','TN-S','TN-C-S','IT','פחת כהגנה בלעדית'];
  var POWER = ['3.7','7.4','11','22','2x7.4','2x11','2x22'];
  var STD = ['IEC 61851-1','IEC 61851-23','IEC 62955','IEC 62196-2','IEC 60364-7-722'];
  var PLUG = ['Type 2 Connector Per IEC 62196','Type 1 Connector','שקע Type 2 + כבל','כבל קבוע Type 2'];
  // עמדות DC — רשימות ייעודיות (שאר הטופס זהה ל-AC)
  var PLUG_DC = ['CCS2 (Combo 2) Per IEC 62196-3','CHAdeMO','CCS2 + CHAdeMO','GB/T','NACS'];
  var STD_DC = ['IEC 61851-1','IEC 61851-23','IEC 61851-24','IEC 62196-3','IEC 62955','IEC 60364-7-722'];
  var POWER_DC = ['30','40','50','60','90','120','150','180','240','300','360'];
  function isDC(st){ return st && st.stationType === 'DC'; }
  var CABLE_SEC = ['3x2.5','3x4','3x6','3x10','4x2.5','4x4','4x6','4x10','4x16','4x25','4x35','4x50','4x70','4x95','4x120','4x150','4x185','4x240','5x2.5','5x4','5x6','5x10','5x16','5x25'];
  var CABLE_TYPE = ['NA2XY','N2XY','Cu / PVC','Cu','N2XH'];
  var PE_SEC = ['2.5','4','6','10','16','25','35','50','ללא מוליך הארקה'];
  var PE_TYPE = ['Cu / PVC','Cu','NA2XY','N2XY'];
  var MAKERS = ['ABB','AEG','ALLEN BRADLEY','CHINT','CUTLER HAMMER','EATON','FAZ','GENERAL ELECTRIC','HAGER','HIMEL','LEGRAND','MERLIN GERIN','MOELLER','NISKO','RS','SACE','SCHNEIDER ELECTRIC','SIEMENS','SOCOMEC'];
  var RCD_SIZE = ['2x25A','2x40A','2x63A','4x16A','4x25A','4x40A','4x63A','4x80A','4x100A','4x125A','4x160A','4x200A','4x250A','4x315A','4x400A','4x630A'];
  var DISCONNECT = ['מפסק בטיחות','MCB','מפסק מגן','MCCB','MCCB+RCD','ללא'];
  var IDN = ['10','30','100','300','500'];
  var RCD_TYPE = ['Type A','Type B','Type AC','Type F','Type B+','Type EV'];
  var INS_POINTS = ['L1-L2','L2-L3','L1-L3','L1-N','L2-N','L3-N','L1-PE','L2-PE','L3-PE','N-PE','L1/L2/L3-PE','L1/L2/L3-N'];
  var LOOP_POINTS = ['L1-PE','L2-PE','L3-PE','L1-N','L2-N','L3-N','L1-L2','L2-L3','L1-L3'];
  var RCD_TESTS = [ {k:'RAMP', label:'RAMP', mult:null}, {k:'x05', label:'0.5xIΔN', mult:0.5}, {k:'x1', label:'1xIΔN', mult:1}, {k:'x5', label:'5xIΔN', mult:5} ];
  var LEAK = [
    {k:'6mA', title:'בדיקת זליגה 6mA', tests:[{k:'RAMP',label:'RAMP',fixed:null},{k:'x1',label:'1xIΔN',fixed:'6mA'}]},
    {k:'60mA', title:'בדיקת זליגה 60mA', tests:[{k:'x10',label:'10xIΔN',fixed:'60mA'}]},
    {k:'200mA', title:'בדיקת זליגה 200mA', tests:[{k:'x33',label:'33.3xIΔN',fixed:'200mA'}]}
  ];

  function pol(){ return { on:false, current:'', time:'', timeUnit:'mS' }; }
  function test(){ return { on:false, status:'', plus:pol(), minus:pol() }; }

  // מבנה הנתונים החדש — מתווסף פעם אחת לעמדה, בלי לגעת בשדות קיימים
  function ensure(st){
    var ac = st.ac;
    if(!ac.visualNotes && ac.visualNotes !== '') ac.visualNotes = '';
    if(!Array.isArray(ac.visualInspection)) ac.visualInspection = [];
    if(!ac.visualInspection.length) EVCS_STATION_VISUAL_ITEMS_TEXT.forEach(function(){ ac.visualInspection.push({status:'', notes:''}); });
    if(ac.peContinuity.notes === undefined) ac.peContinuity.notes = '';
    var ir = ac.insulationResistance;
    if(!ir.testVoltage) ir.testVoltage = '500V DC';
    if(ir.notes === undefined) ir.notes = '';
    INS_POINTS.forEach(function(p){ if(!ir.rows.some(function(r){ return r.point === p; })) ir.rows.push({ point:p, value:'', unit:'MΩ', status:'' }); });
    ir.rows.forEach(function(r){ if(r.on === undefined) r.on = !!(r.value || r.status); });
    var lp = ac.loopImpedance;
    if(lp.notes === undefined) lp.notes = '';
    LOOP_POINTS.forEach(function(p){ if(!lp.rows.some(function(r){ return r.testPoint === p; })){ var r = makeEvDcLoopRow(); r.testPoint = p; r.ZUnit = 'Ω'; lp.rows.push(r); } });
    var rc = ac.rcdTest;
    if(!rc.general) rc.general = { on:false, status:'' };
    if(rc.notes === undefined) rc.notes = '';
    if(!rc.tests){
      rc.tests = {}; RCD_TESTS.forEach(function(t){ rc.tests[t.k] = test(); });
      // העברת ערכים מהטבלה הישנה (אם מולאה) למבנה החדש
      (rc.rows || []).forEach(function(r){
        if(!r.current && !r.time && !r.status) return;
        var plus = String(r.testType).indexOf('(+)') !== -1;
        var key = /RAMP/.test(r.testType) ? 'RAMP' : (/5x/.test(r.testType) ? 'x5' : null);
        if(!key) return;
        var tgt = r.group === 'התקן זליגה DC' ? null : rc.tests[key];
        if(!tgt) return;
        tgt.on = true; if(r.status && !tgt.status) tgt.status = r.status;
        var p = plus ? tgt.plus : tgt.minus; p.on = true; p.current = r.current || ''; p.time = r.time || ''; p.timeUnit = r.timeUnit || 'mS';
      });
    }
    if(!ac.leakage){
      ac.leakage = {}; LEAK.forEach(function(g){ ac.leakage[g.k] = {}; g.tests.forEach(function(t){ ac.leakage[g.k][t.k] = test(); }); });
      (rc.rows || []).forEach(function(r){
        if(r.group !== 'התקן זליגה DC' || (!r.current && !r.time && !r.status)) return;
        var tgt = ac.leakage['6mA'].RAMP; tgt.on = true; if(r.status && !tgt.status) tgt.status = r.status;
        var p = String(r.testType).indexOf('(+)') !== -1 ? tgt.plus : tgt.minus; p.on = true; p.current = r.current || ''; p.time = r.time || ''; p.timeUnit = r.timeUnit || 'mS';
      });
    }
    if(!st.connectorType) st.connectorType = isDC(st) ? PLUG_DC[0] : PLUG[0];
  }

  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function statusSel(path, value){
    return '<select data-textpath="' + path + '" class="evac-status">'
      + ['', 'תקין', 'לא תקין'].map(function(o){ return '<option value="' + o + '"' + (value === o ? ' selected' : '') + '>' + (o === '' ? 'בחר' : (o === 'תקין' ? '✔ תקין' : '✗ לא תקין')) + '</option>'; }).join('')
      + '</select>';
  }
  function chk(path, on, label, cls){
    return '<label class="evac-chk ' + (cls || '') + (on ? ' on' : '') + '"><input type="checkbox" data-checkboxpath="' + path + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>';
  }
  function inp(path, value, ph, mode){
    return '<input type="text" data-textpath="' + path + '" value="' + escapeAttr(value || '') + '" placeholder="' + escapeAttr(ph || '') + '"' + (mode ? ' inputmode="' + mode + '"' : '') + '>';
  }
  function unitSel(path, value){
    return '<select data-textpath="' + path + '" class="evac-unit">' + ['mS','S'].map(function(o){ return '<option' + ((value || 'mS') === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
  }

  // כיוון (+)/(−) — זרם (מדידה או ערך קבוע) + זמן
  function polBlock(path, p, sign, fixedLabel){
    var color = sign === '+' ? '#1e8e4e' : '#c0392b';
    var html = '<div class="evac-pol">' + chk(path + '.on', p.on, '<b style="color:' + color + '">כיוון (' + sign + ')</b>');
    if(p.on){
      html += '<div class="evac-pol-grid">'
        + '<div><div class="evac-lbl">זרם</div>' + (fixedLabel ? '<div class="evac-fixed">' + esc(fixedLabel) + '</div>' : '<div class="evac-iu">' + inp(path + '.current', p.current, '0', 'decimal') + '<span>mA</span></div>') + '</div>'
        + '<div><div class="evac-lbl">זמן</div><div class="evac-iu">' + inp(path + '.time', p.time, '0', 'decimal') + unitSel(path + '.timeUnit', p.timeUnit) + '</div></div>'
        + '</div>';
    }
    return html + '</div>';
  }
  function testBlock(path, t, label, fixedLabel){
    var html = '<div class="evac-test' + (t.on ? ' on' : '') + '"><div class="evac-test-head">' + chk(path + '.on', t.on, '<b>' + esc(label) + '</b>');
    if(t.on) html += '<div class="evac-st"><span class="evac-lbl">סטטוס:</span>' + statusSel(path + '.status', t.status) + '</div>';
    html += '</div>';
    if(t.on) html += polBlock(path + '.plus', t.plus, '+', fixedLabel) + polBlock(path + '.minus', t.minus, '−', fixedLabel);
    return html + '</div>';
  }
  function idnLabel(mult, idn){
    var n = parseFloat(idn); if(!n) return mult + 'xIΔN';
    var v = Math.round(n * mult * 10) / 10;
    return mult + 'xIΔN (' + v + 'mA)';
  }

  var CSS = '<style id="evacCss">'
    + '.evac-table{width:100%;border-collapse:collapse;font-size:12.5px}.evac-table th{background:var(--panel,#eef2f7);padding:7px 4px;font-size:12px}'
    + '.evac-table td{border-top:1px solid var(--line,#dde3ea);padding:5px 4px;vertical-align:middle}.evac-table td.c{text-align:center;width:44px}'
    + '.evac-vbtn{width:34px;height:34px;border-radius:8px;border:1.5px solid var(--line,#cfd8e3);background:var(--card,#fff);font-weight:800;font-size:15px;cursor:pointer;color:var(--text-dim,#888)}'
    + '.evac-vbtn.V.on{background:#1e8e4e;border-color:#1e8e4e;color:#fff}.evac-vbtn.X.on{background:#c0392b;border-color:#c0392b;color:#fff}.evac-vbtn.NA.on{background:#7f8c8d;border-color:#7f8c8d;color:#fff}'
    + '.evac-chk{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px}.evac-chk input{width:18px;height:18px}'
    + '.evac-test{border:1px solid var(--line,#dde3ea);border-radius:10px;padding:10px;margin:8px 0;background:var(--card,#fff)}.evac-test.on{border-color:#3b82f6}'
    + '.evac-test-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.evac-st{display:flex;align-items:center;gap:6px}.evac-st select{min-width:110px}'
    + '.evac-pol{border-top:1px dashed var(--line,#dde3ea);margin-top:8px;padding-top:8px}.evac-pol-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}'
    + '.evac-lbl{font-size:11.5px;color:var(--text-dim,#667);margin-bottom:3px}.evac-iu{display:flex;gap:4px;align-items:center}.evac-iu input{min-width:0;flex:1}.evac-iu span{font-size:12px;color:var(--text-dim,#667)}.evac-unit{width:62px}'
    + '.evac-fixed{background:rgba(59,130,246,.10);border:1px solid rgba(59,130,246,.35);border-radius:8px;padding:8px;font-weight:700;text-align:center;font-size:12.5px;direction:ltr}'
    + '.evac-loop{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.evac-loop-card{border:1px solid var(--line,#dde3ea);border-radius:10px;overflow:hidden;background:var(--card,#fff)}'
    + '.evac-loop-card .h{background:#2c3e50;color:#fff;text-align:center;font-weight:800;padding:6px;direction:ltr}.evac-loop-card .b{padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px}.evac-loop-card .b input{min-width:0;width:100%}.evac-loop-card .s{grid-column:1/3}'
    + '#app .card-body table.evac-ins td:first-child,table.evac-ins td:first-child{min-width:0 !important}.evac-ins{table-layout:fixed}.evac-ins td input[type=text],.evac-ins td select{width:100%;min-width:0;padding:7px 4px;font-size:13px;height:auto;box-sizing:border-box}.evac-ins td{padding:4px 3px}.evac-ins tr.off td{opacity:.45}.evac-group{border:1px solid var(--line,#dde3ea);border-radius:12px;padding:10px;margin:10px 0;background:var(--panel,#f6f8fb)}'
    + '.evac-group-title{font-weight:800;margin-bottom:4px}'
    + '</style>';

  function acBody(st, base){
    ensure(st);
    var ac = st.ac, s = st.supply, b = base;
    if(!document.getElementById('evacCss')) document.head.insertAdjacentHTML('beforeend', CSS);
    var h = '';

    h += '<div class="subhead">⚙️ פרטים טכניים</div>'
      + '<div class="grid2">' + selectWithCustom('מתח הזנה', b + '.supply.voltage', s.voltage, VOLT) + selectWithCustom('גודל חיבור', b + '.supply.connectionSize', s.connectionSize, CONN) + '</div>'
      + '<div class="grid2">' + selectWithCustom('מקור זינה', b + '.supply.supplySource', s.supplySource, SRC) + selectWithCustom('שיטת הגנה בפני חשמול', b + '.supply.shockProtectionMethod', s.shockProtectionMethod, PROT) + '</div>'
      + '<div class="grid2">' + textField('שם לוח מזין', b + '.supply.panelName', s.panelName) + textField('מספר מעגל', b + '.supply.circuitNumber', s.circuitNumber) + '</div>'
      + textareaField('תיאור מערכת החשמל', b + '.systemDescription', st.systemDescription);

    h += '<div class="subhead">🔌 פרטי עמדת טעינה</div>'
      + '<div class="grid2">' + textField('יצרן', b + '.manufacturer', st.manufacturer, 'text', null, 'שם יצרן העמדה') + textField('דגם', b + '.model', st.model, 'text', null, 'דגם העמדה') + '</div>'
      + '<div class="grid2">' + textField('מספר סידורי', b + '.serialNo', st.serialNo) + selectWithCustom('הספק (kW)', b + '.ratedPower', st.ratedPower, isDC(st) ? POWER_DC : POWER) + '</div>'
      + '<div class="grid2">' + selectWithCustom(isDC(st) ? 'סוג מחבר (Connector)' : 'טיפוס בית התקע', b + '.connectorType', st.connectorType, isDC(st) ? PLUG_DC : PLUG) + textField('מיקום ההתקנה', b + '.installLocation', st.installLocation) + '</div>'
      + '<div class="field"><label>תקן וסוג העמדה</label>' + evcsMultiCheckbox(b + '.ac.standards.selected', ac.standards.selected, isDC(st) ? STD_DC : STD) + '</div>';

    h += '<div class="subhead">🧵 כבל הזנה ומוליך הארקה</div>'
      + '<div class="grid2">' + selectWithCustom('חתך כבל הזנה (mm²)', b + '.supply.cableCrossSection', s.cableCrossSection, CABLE_SEC) + selectWithCustom('סוג כבל הזנה', b + '.supply.cableType', s.cableType, CABLE_TYPE) + '</div>'
      + '<div class="grid2">' + selectWithCustom('חתך מוליך הארקה (mm²)', b + '.supply.peCrossSection', s.peCrossSection, PE_SEC) + selectWithCustom('סוג מוליך הארקה', b + '.supply.peConductor', s.peConductor, PE_TYPE) + '</div>';

    h += '<div class="subhead" style="margin-top:14px;">🛡️ מפסקים והגנות</div>'
      + '<div class="gen-card gen-card-blue"><div class="gen-card-title">🔌 מפסק ההזנה</div>'
      + '<div class="grid2">' + selectWithCustom('זרם נקוב', b + '.supply.supplyBreaker.ratedCurrent', s.supplyBreaker.ratedCurrent, CONN) + selectWithCustom('יצרן המפסק', b + '.supply.supplyBreaker.manufacturer', s.supplyBreaker.manufacturer, MAKERS) + '</div>'
      + renderGeneratorProtectionsGrid(b + '.supply.supplyBreaker.protections', s.supplyBreaker.protections) + '</div>'
      + '<div class="gen-card gen-card-yellow" style="margin-top:10px;"><div class="gen-card-title" style="color:#e7cc76;">🔌 מפסק מגן במעלה הזינה</div>'
      + '<div class="grid2">' + selectWithCustom('מפסק מגן (גודל)', b + '.supply.upstreamBreaker.ratedCurrent', s.upstreamBreaker.ratedCurrent, RCD_SIZE) + selectWithCustom('יצרן', b + '.supply.upstreamBreaker.manufacturer', s.upstreamBreaker.manufacturer, MAKERS) + '</div></div>'
      + '<div class="grid2" style="margin-top:10px;">' + selectWithCustom('שיטת הגנה בעמדת הטעינה', b + '.supply.upstreamBreaker.protectionMethod', s.upstreamBreaker.protectionMethod, PROT) + selectWithCustom('אמצעי ניתוק בסמוך לעמדה', b + '.supply.upstreamBreaker.disconnectMeansNearStation', s.upstreamBreaker.disconnectMeansNearStation, DISCONNECT) + '</div>';

    // בדיקות תקינות — טבלה אחת
    h += '<div class="subhead">✅ בדיקות תקינות</div>'
      + '<div style="overflow-x:auto;"><table class="evac-table"><thead><tr><th style="text-align:right;">תיאור</th><th>✔<br>תקין</th><th>✗<br>לא תקין</th><th>N.A</th></tr></thead><tbody>'
      + EVCS_STATION_VISUAL_ITEMS_TEXT.map(function(label, i){
          var v = (ac.visualInspection[i] || {}).status || '';
          var p = b + '.ac.visualInspection.' + i + '.status';
          return '<tr><td>' + esc(label) + '</td>'
            + '<td class="c"><button type="button" class="evac-vbtn V' + (v === 'V' ? ' on' : '') + '" data-evacvis="' + p + '|V">✔</button></td>'
            + '<td class="c"><button type="button" class="evac-vbtn X' + (v === 'X' ? ' on' : '') + '" data-evacvis="' + p + '|X">✗</button></td>'
            + '<td class="c"><button type="button" class="evac-vbtn NA' + (v === 'N/A' ? ' on' : '') + '" data-evacvis="' + p + '|N/A">–</button></td></tr>';
        }).join('')
      + '</tbody></table></div>'
      + '<div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap;"><button type="button" class="add-btn" data-evacvisall="' + b + '.ac.visualInspection|V">✔ סמן הכול תקין</button><button type="button" class="today-btn" data-evacvisall="' + b + '.ac.visualInspection|">נקה סימונים</button></div>'
      + textareaField('הערות לבדיקות התקינות', b + '.ac.visualNotes', ac.visualNotes);

    // רציפות הארקה
    var pe = ac.peContinuity.groundContinuity;
    h += '<div class="subhead">⏚ רציפות הארקה</div>'
      + '<div class="grid2">' + textField('מדידה (נקודה)', b + '.ac.peContinuity.groundContinuity.measurementPoint', pe.measurementPoint) + textField('Rpe (Ω)', b + '.ac.peContinuity.groundContinuity.value', pe.value, 'text', 'decimal', '<0.5') + '</div>'
      + '<div class="field"><label>תקין?</label>' + statusSel(b + '.ac.peContinuity.groundContinuity.result', pe.result) + '</div>'
      + textareaField('הערות לרציפות הארקה', b + '.ac.peContinuity.notes', ac.peContinuity.notes);

    // התנגדות בידוד
    var ir = ac.insulationResistance;
    h += '<div class="subhead">🔋 התנגדות בידוד</div>'
      + '<div class="grid2">' + selectWithCustom('מתח בדיקה', b + '.ac.insulationResistance.testVoltage', ir.testVoltage, ['500V DC','250V DC','1000V DC']) + '<div></div></div>'
      + '<div style="overflow-x:auto;"><table class="evac-table evac-ins"><colgroup><col style="width:30px"><col style="width:28%"><col style="width:34%"><col></colgroup><thead><tr><th></th><th style="text-align:right;">בדיקה</th><th>Riso (MΩ)</th><th>תקין</th></tr></thead><tbody>'
      + ir.rows.map(function(r, i){
          var p = b + '.ac.insulationResistance.rows.' + i;
          return '<tr class="' + (r.on ? '' : 'off') + '"><td style="text-align:center;"><input type="checkbox" style="width:18px;height:18px;" data-checkboxpath="' + p + '.on"' + (r.on ? ' checked' : '') + '></td>'
            + '<td style="direction:ltr;text-align:right;font-weight:600;">' + esc(r.point) + '</td>'
            + '<td>' + (r.on ? '<input type="text" list="evacIsoList" data-textpath="' + p + '.value" value="' + escapeAttr(r.value || '') + '" placeholder="999">' : '') + '</td>'
            + '<td>' + (r.on ? statusSel(p + '.status', r.status) : '') + '</td></tr>';
        }).join('')
      + '</tbody></table></div><datalist id="evacIsoList"><option value=">999"><option value="999"><option value=">500"><option value=">200"><option value=">100"></datalist>'
      + '<div style="display:flex;gap:8px;margin:8px 0;"><button type="button" class="add-btn" data-evacinsall="' + b + '.ac.insulationResistance.rows">סמן את כל השורות + 999 ✔</button></div>'
      + textareaField('הערות להתנגדות בידוד', b + '.ac.insulationResistance.notes', ir.notes);

    // לולאת תקלה
    var lp = ac.loopImpedance;
    h += '<div class="subhead">⚡ מדידת לולאת תקלה</div><div class="evac-loop">'
      + lp.rows.map(function(r, i){
          var p = b + '.ac.loopImpedance.rows.' + i;
          return '<div class="evac-loop-card"><div class="h">' + esc(r.testPoint || '—') + '</div><div class="b">'
            + '<div><div class="evac-lbl">Isc (A)</div>' + inp(p + '.Isc', r.Isc, '', 'decimal') + '</div>'
            + '<div><div class="evac-lbl">Z (Ω)</div>' + inp(p + '.Z', r.Z, '', 'decimal') + '</div>'
            + '<div class="s"><div class="evac-lbl">סטטוס</div>' + statusSel(p + '.result', r.result) + '</div></div></div>';
        }).join('') + '</div>'
      + textareaField('הערות ללולאת תקלה', b + '.ac.loopImpedance.notes', lp.notes);

    // מפסק מגן
    var rc = ac.rcdTest;
    h += '<div class="subhead">🛡️ בדיקת מפסק מגן במעלה הזינה</div>'
      + '<div class="grid2">' + selectWithCustom('זרם הפעלה נקוב IΔN (mA)', b + '.ac.rcdTest.iDeltaN', rc.iDeltaN, IDN) + selectWithCustom('סוג מפסק', b + '.ac.rcdTest.deviceType', rc.deviceType, RCD_TYPE) + '</div>'
      + '<div class="grid2">' + selectWithCustom('גודל מפסק', b + '.ac.rcdTest.ratedCurrent', rc.ratedCurrent, RCD_SIZE) + textField('יצרן', b + '.ac.rcdTest.manufacturer', rc.manufacturer) + '</div>'
      + '<div class="evac-test' + (rc.general.on ? ' on' : '') + '"><div class="evac-test-head">' + chk(b + '.ac.rcdTest.general.on', rc.general.on, '<b>✓ בדיקה כללית</b>')
      + (rc.general.on ? '<div class="evac-st"><span class="evac-lbl">סטטוס:</span>' + statusSel(b + '.ac.rcdTest.general.status', rc.general.status) + '</div>' : '') + '</div>'
      + '<div style="font-size:11.5px;color:var(--text-dim,#667);margin-top:6px;">בדיקה כללית מסכמת את המפסק; אפשר בנוסף לבחור את סוגי הבדיקות שבוצעו.</div></div>'
      + '<div class="evac-lbl" style="margin-top:8px;font-weight:700;">בחר סוגי בדיקות:</div>'
      + RCD_TESTS.map(function(t){
          return testBlock(b + '.ac.rcdTest.tests.' + t.k, rc.tests[t.k], t.label, t.mult ? idnLabel(t.mult, rc.iDeltaN) : null);
        }).join('')
      + textareaField('הערות למפסק המגן', b + '.ac.rcdTest.notes', rc.notes);

    // התקני זליגה בעמדה
    h += '<div class="subhead">⚡ התקני זליגה בעמדה</div>'
      + LEAK.map(function(g){
          return '<div class="evac-group"><div class="evac-group-title">⚡ ' + esc(g.title) + '</div><div class="evac-lbl">בחר סוגי בדיקות:</div>'
            + g.tests.map(function(t){ return testBlock(b + '.ac.leakage.' + g.k + '.' + t.k, ac.leakage[g.k][t.k], t.label, t.fixed ? t.label + ' (' + t.fixed + ')' : null); }).join('')
            + '</div>';
        }).join('');

    return h;
  }

  function tail(st, base){
    return '<div class="subhead">📸 תמונות העמדה</div>' + soilPhotoGallery(base + '.photos', st.photos)
      + '<div class="subhead">ציוד בדיקה</div>' + textareaField('ציוד בדיקה (אחד בכל שורה)', base + '.equipmentUsedText', (st.equipmentUsed || []).join('\n'))
      + '<div class="subhead">הערות</div>' + textareaField('', base + '.notes', st.notes)
      + '<div class="subhead">ממצאים</div>'
      + (st.findings || []).map(function(f, fi){ return '<div style="display:flex; gap:8px; align-items:flex-start; margin-bottom:8px;"><textarea data-textpath="' + base + '.findings.' + fi + '" style="flex:1;">' + escapeHtml(f) + '</textarea><button type="button" class="del-panel-btn" data-delrow="' + base + '.findings|' + fi + '">🗑</button></div>'; }).join('')
      + '<button type="button" class="add-btn" data-addrow="' + base + '.findings|' + escapeAttr(JSON.stringify('')) + '">+ הוסף ממצא</button>'
      + '<div class="subhead">סיכום</div>' + textareaField('', base + '.summaryText', st.summaryText)
      + '<div class="subhead">מסקנה</div>' + selectField('מסקנה', base + '.conclusion.status', st.conclusion.status, ['מתקן חשמל מאושר', 'מתקן חשמל מאושר בכפוף לטיפול ההסתייגויות', 'מתקן חשמל לא מאושר'])
      + textareaField('הרחבה (אופציונלי)', base + '.conclusion.freeText', st.conclusion.freeText);
  }

  var origBody = renderEvcsStationBody;
  renderEvcsStationBody = function(st, base){
    if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC')) return origBody.apply(this, arguments);
    try { return acBody(st, base) + tail(st, base); }
    catch(e){ console.error('hotfix-evac', e); return origBody.apply(this, arguments); }
  };

  // ---------- לחצנים ----------
  function bindEvac(){
    document.querySelectorAll('[data-evacvis]').forEach(function(btn){
      if(btn._evac) return; btn._evac = 1;
      btn.addEventListener('click', function(){
        var a = btn.getAttribute('data-evacvis').split('|'), cur = getDeep(state, a[0]);
        setDeep(state, a[0], cur === a[1] ? '' : a[1]);
        scheduleSave(); render();
      });
    });
    document.querySelectorAll('[data-evacvisall]').forEach(function(btn){
      if(btn._evac) return; btn._evac = 1;
      btn.addEventListener('click', function(){
        var a = btn.getAttribute('data-evacvisall').split('|'), arr = getDeep(state, a[0]) || [];
        if(a[1] === '' && !window.confirm('לנקות את כל הסימונים בבדיקות התקינות?')) return;
        arr.forEach(function(it){ if(a[1] === '' || !it.status) it.status = a[1]; });
        scheduleSave(); render();
      });
    });
    document.querySelectorAll('[data-evacinsall]').forEach(function(btn){
      if(btn._evac) return; btn._evac = 1;
      btn.addEventListener('click', function(){
        var arr = getDeep(state, btn.getAttribute('data-evacinsall')) || [];
        arr.forEach(function(r){ r.on = true; if(!r.value) r.value = '>999'; if(!r.status) r.status = 'תקין'; });
        scheduleSave(); render();
      });
    });
  }
  var origRender = render;
  render = function(){ var r = origRender.apply(this, arguments); try { bindEvac(); } catch(e){ console.error('hotfix-evac bind', e); } return r; };

  // ---------- הדפסה ----------
  function H(){ var c = reportHeadingColors(); return 'background:' + c.bg + '; color:' + c.text + '; border:1px solid #bbb; border-bottom:2px solid ' + c.accent + '; font-weight:800; text-align:center; padding:5px;'; }
  function grid(title, head, rows){
    if(!rows.length) return '';
    return '<table class="tinfo-table" style="break-inside:avoid; page-break-inside:avoid; width:100%;">'
      + '<tr><td colspan="' + head.length + '" style="' + H() + '">' + esc(title) + '</td></tr>'
      + '<tr>' + head.map(function(x){ return '<td class="tinfo-label" style="text-align:center; font-weight:700;">' + esc(x) + '</td>'; }).join('') + '</tr>'
      + rows.map(function(r){ return '<tr>' + r.map(function(c, i){ return '<td style="text-align:center;' + (i === 0 ? ' direction:ltr; font-weight:600;' : '') + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('')
      + '</table>';
  }
  function stc(v){ return v === 'תקין' ? '<b style="color:#1e8e4e">✔ תקין</b>' : (v === 'לא תקין' ? '<b style="color:#c0392b">✗ לא תקין</b>' : esc(v || '')); }
  function note(t, label){ return t && t.trim() ? '<p style="font-size:12px;"><b>' + esc(label) + ':</b> ' + esc(t) + '</p>' : ''; }
  function protText(p){
    if(!p) return '';
    return Object.keys(p).filter(function(k){ return p[k] && p[k].enabled; }).map(function(k){ return k + (p[k].value ? '=' + p[k].value : ''); }).join(', ');
  }
  function testRows(name, t, fixedLabel){
    var out = [];
    if(!t || !t.on) return out;
    [['plus','(+)'],['minus','(−)']].forEach(function(x){
      var p = t[x[0]]; if(!p || !p.on) return;
      out.push([esc(name), x[1], fixedLabel ? '<bdi dir="ltr">' + esc(fixedLabel) + '</bdi>' : (p.current ? '<bdi dir="ltr">' + esc(p.current) + ' mA</bdi>' : ''), p.time ? '<bdi dir="ltr">' + esc(p.time) + ' ' + esc(p.timeUnit || 'mS') + '</bdi>' : '', stc(t.status)]);
    });
    if(!out.length) out.push([esc(name), '', fixedLabel ? esc(fixedLabel) : '', '', stc(t.status)]);
    return out;
  }


  function measRows(label, t, fixedI){
    var out = [];
    if(!t || !t.on) return out;
    [['plus','(+)'],['minus','(-)']].forEach(function(x){
      var p = t[x[0]]; if(!p || !p.on) return;
      var I = fixedI || (p.current ? p.current + 'mA' : '');
      var T = p.time ? p.time + (p.timeUnit || 'mS') : '';
      out.push({ test: x[1] + ' ' + label, meas: [I ? 'I=' + I : '', T ? 'T=' + T : ''].filter(Boolean), status: t.status });
    });
    if(!out.length) out.push({ test: label, meas: fixedI ? ['I=' + fixedI] : [], status: t.status });
    return out;
  }
  function mark(v){ return v === 'תקין' ? '<span style="font-size:15px;font-weight:800;color:#111">✓</span>' : (v === 'לא תקין' ? '<span style="font-size:15px;font-weight:800;color:#c0392b">✗</span>' : ''); }
  function rcdLeakTable(ac){
    var rc = ac.rcdTest, groups = [];
    var rows = [];
    if(rc.general && rc.general.on) rows.push({ test: 'בדיקה כללית', meas: [], status: rc.general.status });
    RCD_TESTS.forEach(function(t){
      var fixed = null;
      if(t.mult){ var n = parseFloat(rc.iDeltaN); fixed = n ? (Math.round(n * t.mult * 10) / 10) + 'mA' : null; }
      rows = rows.concat(measRows(t.label, rc.tests[t.k], fixed));
    });
    if(rows.length){
      var info = [rc.iDeltaN ? 'IΔN=' + rc.iDeltaN + 'mA' : '', rc.deviceType, rc.ratedCurrent, rc.manufacturer].filter(Boolean);
      groups.push({ title: 'מפסק מגן במעלה הזינה', info: info, rows: rows });
    }
    var lk = [];
    LEAK.forEach(function(g){ g.tests.forEach(function(t){ lk = lk.concat(measRows(t.label, ac.leakage[g.k][t.k], t.fixed)); }); });
    if(lk.length) groups.push({ title: 'התקן זליגה DC', info: ['IΔN=6mA'], rows: lk });
    if(!groups.length) return '';
    var B = 'border:1px solid #333;';
    var html = '<div class="evac-rcd-print" style="break-inside:avoid; page-break-inside:avoid;"><table style="width:100%; border-collapse:collapse; font-size:11.5px; margin:10px 0; break-inside:avoid; page-break-inside:avoid; direction:rtl;">'
      + '<tr><td colspan="5" style="' + H() + B + '">בדיקת מפסק מגן והתקן זליגה</td></tr>'
      + '<tr style="background:#e3f0fb; font-weight:700; text-align:center;"><td style="' + B + 'padding:4px; width:24%;">תיאור בדיקה</td><td style="' + B + 'padding:4px; width:18%;">IΔn / סוג / גודל</td><td colspan="2" style="' + B + 'padding:4px;">סוג בדיקה ונתוני מדידה</td><td style="' + B + 'padding:4px; width:10%;">סטטוס</td></tr>';
    groups.forEach(function(g){
      g.rows.forEach(function(r, i){
        html += '<tr style="text-align:center;">';
        if(i === 0) html += '<td rowspan="' + g.rows.length + '" style="' + B + 'padding:4px; font-weight:700;">' + esc(g.title) + '</td>'
          + '<td rowspan="' + g.rows.length + '" style="' + B + 'padding:4px; direction:ltr; text-align:center;">' + g.info.map(esc).join('<br>') + '</td>';
        html += '<td style="' + B + 'padding:4px; direction:ltr; text-align:center; width:22%;">' + esc(r.test) + '</td>'
          + '<td style="' + B + 'padding:3px; direction:ltr; text-align:center; font-size:10.5px; line-height:1.35; width:20%;">' + r.meas.map(esc).join('<br>') + '</td>'
          + '<td style="' + B + 'padding:4px;">' + mark(r.status) + '</td></tr>';
      });
    });
    return html + '</table></div>';
  }

  function printAc(st, si){
    ensure(st);
    var s = st.supply, ac = st.ac, h = '';
    var plus = function(v, u){ return v ? v + (u && !/[a-zA-Z]$/.test(String(v)) ? ' ' + u : '') : ''; };
    var techRows = [['מתח הזנה', s.voltage], ['גודל חיבור', s.connectionSize], ['מקור זינה', s.supplySource], ['שיטת הגנה בפני חשמול', s.shockProtectionMethod], ['שם לוח מזין', s.panelName], ['מספר מעגל', s.circuitNumber]].filter(function(r){ return r[1]; });
    h += printCompact2ColTable(techRows, 'פרטים טכניים');
    if(st.systemDescription) h += '<p style="font-size:12px;"><b>תיאור מערכת החשמל:</b> ' + esc(st.systemDescription) + '</p>';
    var stRows = [['יצרן', st.manufacturer], ['דגם', st.model], ['מספר סידורי', st.serialNo], ['הספק', plus(st.ratedPower, 'kW')], ['טיפוס בית התקע', st.connectorType], ['תקן העמדה', (ac.standards.selected || []).join(', ')], ['מיקום ההתקנה', st.installLocation],
      ['שנת ייצור', st.yearOfManufacture], ['IP Rating', st.ipRating]].filter(function(r){ return r[1]; });
    h += printCompact2ColTable(stRows, 'פרטי עמדת טעינה');
    var cbRows = [['חתך כבל הזנה', plus(s.cableCrossSection, 'mm²')], ['סוג כבל הזנה', s.cableType], ['חתך מוליך הארקה', plus(s.peCrossSection, 'mm²')], ['סוג מוליך הארקה', s.peConductor],
      ['מפסק ההזנה — זרם נקוב', s.supplyBreaker.ratedCurrent], ['מפסק ההזנה — יצרן', s.supplyBreaker.manufacturer], ['מפסק ההזנה — הגנות', protText(s.supplyBreaker.protections)],
      ['מפסק מגן במעלה הזינה', s.upstreamBreaker.ratedCurrent], ['מפסק מגן — יצרן', s.upstreamBreaker.manufacturer],
      ['שיטת הגנה בעמדה', s.upstreamBreaker.protectionMethod], ['אמצעי ניתוק בסמוך לעמדה', s.upstreamBreaker.disconnectMeansNearStation]].filter(function(r){ return r[1]; });
    h += printCompact2ColTable(cbRows, 'כבלים, מפסקים והגנות');

    h += printEvcsChecklistTable(EVCS_STATION_VISUAL_ITEMS_TEXT, ac.visualInspection, 'בדיקות תקינות');
    h += note(ac.visualNotes, 'הערות');

    var pe = ac.peContinuity.groundContinuity;
    if(pe.value || pe.result) h += grid('רציפות הארקה', ['מדידה', 'Rpe (Ω)', 'תקין'], [[esc(pe.measurementPoint), esc(pe.value), stc(pe.result)]]);
    h += note(ac.peContinuity.notes, 'הערות לרציפות הארקה');

    var ir = ac.insulationResistance;
    var irRows = ir.rows.filter(function(r){ return r.on && (r.value || r.status); }).map(function(r){ return [esc(r.point), esc(r.value), stc(r.status)]; });
    h += grid('התנגדות בידוד' + (ir.testVoltage ? ' (' + ir.testVoltage + ')' : ''), ['בדיקה', 'התנגדות Riso (MΩ)', 'תקין'], irRows);
    h += note(ir.notes, 'הערות להתנגדות בידוד');

    var lpRows = ac.loopImpedance.rows.filter(function(r){ return r.Isc || r.Z || r.result; }).map(function(r){ return [esc(r.testPoint), esc(r.Isc), esc(r.Z), stc(r.result)]; });
    h += grid('מדידת לולאת תקלה', ['נקודה', 'Isc (A)', 'Z (Ω)', 'סטטוס'], lpRows);
    h += note(ac.loopImpedance.notes, 'הערות ללולאת תקלה');

    // מפסק מגן + התקן זליגה — טבלה אחת בסגנון הדוח הקודם (תיאור | IΔN/סוג/גודל | סוג בדיקה ונתוני מדידה | סטטוס)
    h += rcdLeakTable(ac);
    h += note(ac.rcdTest.notes, 'הערות למפסק המגן');

    // סעיפים ישנים — רק אם מולאו בדוח קודם
    if(ac.rdcDdTest && ac.rdcDdTest.manufacturer) h += printCompact2ColTable([['יצרן', ac.rdcDdTest.manufacturer], ['זרם ניתוק מוגדר (mA)', ac.rdcDdTest.setTripCurrent]].filter(function(r){ return r[1]; }), 'RDC-DD / הגנת 6mA DC');
    if(ac.residualRelayTest && ac.residualRelayTest.relayManufacturer) h += printCompact2ColTable([['יצרן ממסר', ac.residualRelayTest.relayManufacturer], ['זרם מוגדר (mA)', ac.residualRelayTest.relaySetCurrent]].filter(function(r){ return r[1]; }), 'ממסר זליגה עם שנאי מסכם');
    return h;
  }

  var origPrint = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){
    var blocks = origPrint.apply(this, arguments);
    try {
      var stations = (state.evcsReport && state.evcsReport.stations) || [];
      stations.forEach(function(st, si){
        if(!st || (st.stationType !== 'AC' && st.stationType !== 'DC')) return;
        var blk = blocks.find(function(b){ return b.sectionKey === 'evcs-station-' + si; });
        if(!blk) return;
        blk.html = '<h2>' + esc(blk.title) + '</h2>' + printAc(st, si) + printEvcsStationPhotos(st.photos, si + 1);
      });
    } catch(e){ console.error('hotfix-evac print', e); }
    return blocks;
  };
})();
