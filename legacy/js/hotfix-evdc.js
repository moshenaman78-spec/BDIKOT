/* תוספת 12.12.2026 — עמדות DC: בדיקות ייעודיות במכשיר comemso Easy Chester
   (בדיקת טעינה בסימולציית רכב, סימולציית תקלות: Isolat. DC / Isolat. AC / Comm.).
   מתווסף רק לעמדות DC. נתונים קיימים לא נוגעים; השדות החדשים נשמרים ב-st.dcTests. */
(function(){
  if(typeof renderEvcsStationBody !== 'function' || typeof buildEvcsReportBlocks !== 'function') return;

  var RES = ['47k','50k','95k','200k','300k','400k','475k','500k','600k','690k','780k'];
  var POL = ['DC+','DC-'];
  var PROTO = ['DIN 70121','ISO 15118-2','ISO 15118-20','CHAdeMO','IEC 61851-1'];
  var ISO_RES = ['נעצר ב-ISO','נכנס לטעינה'];
  var COMM = [ {k:'cpShort', label:'קצר CP (CP short circuit)'}, {k:'cpPe', label:'קצר CP ל-PE'}, {k:'ppShort', label:'קצר PP'}, {k:'ppBreak', label:'נתק PP'}, {k:'peBreak', label:'נתק מוליך הארקה PE (PE line break)'} ];
  var COMM_RES = ['הטעינה נעצרה','המשיכה לטעון'];

  function isoRow(pol){ return { on:false, pol:pol, r:'', result:'', code:'', status:'' }; }
  function ensure(st){
    if(!st.dcTests) st.dcTests = {
      device:{ name:'comemso Easy Chester', artNo:'116-1-103', serial:'200004061', calib:'12/2026' },
      charge:{ on:false, protocol:'', voltage:'', current:'', duration:'', status:'' },
      iso:[isoRow('DC+'), isoRow('DC-')],
      isoAc:[{ on:false, desc:'תקלת בידוד AC (Isolat. AC)', r:'', result:'', code:'', status:'' }],
      comm:{}, notes:''
    };
    var d = st.dcTests;
    COMM.forEach(function(c){ if(!d.comm[c.k]) d.comm[c.k] = { on:false, result:'', status:'' }; });
    return d;
  }

  function esc(s){ return escapeHtml(String(s == null ? '' : s)); }
  function sel(path, value, opts, blank){
    var has = !value || opts.indexOf(value) !== -1;
    return '<select data-textpath="' + path + '">' + '<option value="">' + (blank || 'בחר') + '</option>'
      + (has ? '' : '<option selected>' + esc(value) + '</option>')
      + opts.map(function(o){ return '<option value="' + escapeAttr(o) + '"' + (value === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }
  function stSel(path, v){ return sel(path, v, ['תקין','לא תקין']); }
  function inp(path, v, ph){ return '<input type="text" data-textpath="' + path + '" value="' + escapeAttr(v || '') + '" placeholder="' + escapeAttr(ph || '') + '">'; }
  function cb(path, on){ return '<input type="checkbox" style="width:18px;height:18px;" data-checkboxpath="' + path + '"' + (on ? ' checked' : '') + '>'; }

  function form(st, base){
    var d = ensure(st), p = base + '.dcTests', h = '';
    h += '<div class="subhead">🔋 בדיקות DC — מכשיר comemso Easy Chester</div>'
      + '<div class="grid2">' + textField('מכשיר', p + '.device.name', d.device.name) + textField('מק"ט', p + '.device.artNo', d.device.artNo) + '</div>'
      + '<div class="grid2">' + textField('מספר סידורי', p + '.device.serial', d.device.serial) + textField('תוקף בדיקת מכשיר', p + '.device.calib', d.device.calib) + '</div>'
      + '<div class="evdc-snap"><button type="button" class="add-btn" data-evdcsnap="' + p + '" style="width:100%;font-size:15px;padding:12px;">📷 צלם את מסך המכשיר — מילוי אוטומטי</button>'
      + '<input type="file" accept="image/*" capture="environment" multiple data-evdcfile="' + p + '" style="display:none">'
      + '<div class="evac-lbl" style="margin-top:4px;">אפשר לצלם כמה מסכים (תוצאת בדיקה, סימולציית תקלה, תווית המכשיר). הנתונים ייכנסו לשדות ותוכל לתקן אותם.</div></div>';

    var c = d.charge;
    h += '<div class="evac-test' + (c.on ? ' on' : '') + '"><div class="evac-test-head"><label class="evac-chk">' + cb(p + '.charge.on', c.on) + '<b>בדיקת טעינה (סימולציית רכב)</b></label>'
      + (c.on ? '<div class="evac-st"><span class="evac-lbl">סטטוס:</span>' + stSel(p + '.charge.status', c.status) + '</div>' : '') + '</div>';
    if(c.on) h += '<div class="grid2" style="margin-top:8px;">' + selectWithCustom('פרוטוקול', p + '.charge.protocol', c.protocol, PROTO) + textField('משך טעינה (שניות)', p + '.charge.duration', c.duration, 'text', 'decimal', '30') + '</div>'
      + '<div class="grid2">' + textField('מתח DC שנמדד (V)', p + '.charge.voltage', c.voltage, 'text', 'decimal', '300') + textField('זרם DC שנמדד (A)', p + '.charge.current', c.current, 'text', 'decimal', '6') + '</div>';
    h += '</div>';

    function isoTable(rows, path, withPol){
      return '<div style="overflow-x:auto;"><table class="evac-table evac-ins"><colgroup><col style="width:30px">' + (withPol ? '<col style="width:17%">' : '<col style="width:24%">') + '<col style="width:21%"><col><col style="width:24%"></colgroup><thead><tr><th></th><th>' + (withPol ? 'קוטב → PE' : 'בדיקה') + '</th><th>התנגדות</th><th>תוצאה</th><th>סטטוס</th></tr></thead><tbody>'
        + rows.map(function(r, i){
            var q = path + '.' + i;
            return '<tr class="' + (r.on ? '' : 'off') + '"><td style="text-align:center;">' + cb(q + '.on', r.on) + '</td>'
              + '<td>' + (withPol ? '<div dir="ltr">' + sel(q + '.pol', r.pol, POL) + '</div>' : '<span style="font-weight:600;">' + esc(r.desc) + '</span>') + '</td>'
              + '<td>' + (r.on ? (withPol ? '<div dir="ltr">' + sel(q + '.r', r.r, RES) + '</div>' : inp(q + '.r', r.r, 'kΩ')) : '') + '</td>'
              + '<td>' + (r.on ? sel(q + '.result', r.result, ISO_RES) + '<div style="margin-top:4px;">' + inp(q + '.code', r.code, 'קוד שגיאה (אם הופיע)') + '</div>' : '') + '</td>'
              + '<td>' + (r.on ? stSel(q + '.status', r.status) : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
    }
    h += '<div class="evac-group"><div class="evac-group-title">⚡ סימולציית תקלת בידוד DC (Isolat. DC)</div>'
      + '<div class="evac-lbl">תקלת בידוד בין DC+ ל-PE או DC- ל-PE. תקין כשהעמדה מבצעת ISO Check ולא נכנסת לטעינה.</div>'
      + isoTable(d.iso, p + '.iso', true)
      + '<button type="button" class="add-btn" style="margin-top:8px;" data-addrow="' + p + '.iso|' + escapeAttr(JSON.stringify(isoRow('DC+'))) + '">+ הוסף בדיקת בידוד DC</button></div>';
    h += '<div class="evac-group"><div class="evac-group-title">⚡ סימולציית תקלת בידוד AC (Isolat. AC)</div>' + isoTable(d.isoAc, p + '.isoAc', false) + '</div>';
    h += '<div class="evac-group"><div class="evac-group-title">📡 סימולציית תקלות תקשורת (Comm.)</div>'
      + '<div style="overflow-x:auto;"><table class="evac-table evac-ins"><colgroup><col style="width:30px"><col style="width:34%"><col><col style="width:24%"></colgroup><thead><tr><th></th><th>תקלה</th><th>תוצאה</th><th>סטטוס</th></tr></thead><tbody>'
      + COMM.map(function(t){
          var r = d.comm[t.k], q = p + '.comm.' + t.k;
          return '<tr class="' + (r.on ? '' : 'off') + '"><td style="text-align:center;">' + cb(q + '.on', r.on) + '</td><td style="font-weight:600;">' + esc(t.label) + '</td>'
            + '<td>' + (r.on ? sel(q + '.result', r.result, COMM_RES) : '') + '</td><td>' + (r.on ? stSel(q + '.status', r.status) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>'
      + textareaField('הערות לבדיקות DC', p + '.notes', d.notes);
    return h;
  }

  var origBody = renderEvcsStationBody;
  renderEvcsStationBody = function(st, base){
    var html = origBody.apply(this, arguments);
    try {
      if(!st || st.stationType !== 'DC') return html;
      var anchor = '<div class="subhead">📸 תמונות העמדה</div>', i = html.indexOf(anchor), f = form(st, base);
      html = i === -1 ? html + f : html.slice(0, i) + f + html.slice(i);
    } catch(e){ console.error('hotfix-evdc', e); }
    return html;
  };


  // ---------- צילום מסך → מילוי אוטומטי (דרך שירות ה-AI הקיים בתוכנה) ----------
  function shrink(file){
    return new Promise(function(res, rej){
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function(){
        var m = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('לא ניתן לקרוא את התמונה')); };
      img.src = url;
    });
  }
  var PROMPT = 'אלה צילומים ממסך מכשיר בדיקת עמדות טעינה DC מסוג comemso Easy Chester (או מתווית המכשיר). '
    + 'קרא את מה שמופיע בפועל בתמונות והחזר רק אובייקט JSON אחד, בלי טקסט נוסף, בפורמט:\n'
    + '{"device":{"artNo":"","serial":"","calib":""},'
    + '"charge":null או {"protocol":"","voltage":"","current":"","duration":"","passed":true/false/null},'
    + '"iso":[{"pol":"DC+"|"DC-","r":"47k","stopped":true/false/null,"code":"","passed":true/false/null}],'
    + '"isoAc":[{"r":"","stopped":true/false/null,"code":"","passed":true/false/null}],'
    + '"comm":[{"k":"cpShort|cpPe|ppShort|ppBreak|peBreak","stopped":true/false/null,"passed":true/false/null}],'
    + '"note":""}\n'
    + 'הנחיות: device רק מתווית המכשיר (Art.Nr, SN, תאריך next certification). charge רק אם מוצגת תוצאת טעינה (מתח DC ב-V, זרם ב-A, משך בשניות, פרוטוקול כמו DIN 70121 / ISO 15118-2 / CHAdeMO). '
    + 'iso = תקלת בידוד DC (לשונית Isolat. DC): pol לפי הקוטב שנבחר, r לפי ההתנגדות שנבחרה (Selected) בפורמט כמו 47k. stopped=true אם העמדה עצרה בבדיקת ISO ולא נכנסה לטעינה. '
    + 'isoAc = לשונית Isolat. AC. comm = לשונית Comm.: cpShort=קצר CP, cpPe=קצר CP ל-PE, ppShort=קצר PP, ppBreak=נתק PP, peBreak=נתק PE. '
    + 'passed=true אם מופיע Test passed / PASS, false אם FAIL, אחרת null. אם Selected הוא None — אל תחזיר שורה. מספרים בלי יחידות. מה שלא מופיע — השאר ריק או מערך ריק. note: משפט קצר בעברית מה זוהה.';

  function st2(passed, stopped){ return passed === true ? 'תקין' : (passed === false ? 'לא תקין' : (stopped === true ? 'תקין' : '')); }
  function apply(d, j){
    var n = 0, s = function(v){ return v == null ? '' : String(v).trim(); };
    if(j.device){ ['artNo','serial','calib'].forEach(function(k){ if(s(j.device[k])){ d.device[k] = s(j.device[k]); n++; } }); }
    if(j.charge && (s(j.charge.voltage) || s(j.charge.current) || s(j.charge.protocol))){
      var c = d.charge; c.on = true;
      ['protocol','voltage','current','duration'].forEach(function(k){ if(s(j.charge[k])) c[k] = s(j.charge[k]); });
      var cs = st2(j.charge.passed, null); if(cs) c.status = cs; n++;
    }
    (j.iso || []).forEach(function(x){
      var pol = /-|−/.test(s(x.pol)) ? 'DC-' : 'DC+', r = s(x.r).replace(/\s*(ohm|Ω)$/i, '').replace(/^(\d+)\s*k?$/i, '$1k');
      if(!r) return;
      var row = d.iso.filter(function(q){ return q.pol === pol && q.r === r; })[0] || d.iso.filter(function(q){ return q.pol === pol && !q.r && !q.result; })[0];
      if(!row){ row = isoRow(pol); d.iso.push(row); }
      row.on = true; row.pol = pol; row.r = r;
      if(x.stopped === true) row.result = 'נעצר ב-ISO'; else if(x.stopped === false) row.result = 'נכנס לטעינה';
      if(s(x.code)) row.code = s(x.code);
      var rs = st2(x.passed, x.stopped); if(rs) row.status = rs; n++;
    });
    (j.isoAc || []).forEach(function(x){
      var row = d.isoAc[0]; row.on = true; if(s(x.r)) row.r = s(x.r);
      if(x.stopped === true) row.result = 'נעצר ב-ISO'; else if(x.stopped === false) row.result = 'נכנס לטעינה';
      if(s(x.code)) row.code = s(x.code);
      var rs = st2(x.passed, x.stopped); if(rs) row.status = rs; n++;
    });
    (j.comm || []).forEach(function(x){
      var r = d.comm[s(x.k)]; if(!r) return;
      r.on = true; if(x.stopped === true) r.result = 'הטעינה נעצרה'; else if(x.stopped === false) r.result = 'המשיכה לטעון';
      var rs = st2(x.passed, x.stopped); if(rs) r.status = rs; n++;
    });
    return n;
  }
  async function snap(path, files, btn){
    var old = btn.textContent; btn.disabled = true; btn.textContent = '⏳ קורא את המסך...';
    try {
      var blocks = [];
      for(var i = 0; i < files.length && i < 6; i++) blocks.push({ type:'image', source:{ type:'base64', media_type:'image/jpeg', data: await shrink(files[i]) } });
      blocks.push({ type:'text', text: PROMPT });
      var txt = await callClaudeApi(PROMPT, 1500, blocks);
      var j; try { j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); } catch(e){ throw new Error('לא הצלחתי לקרוא נתונים מהתמונה — נסה צילום חד יותר'); }
      var d = getDeep(state, path), n = apply(d, j || {});
      scheduleSave(); render();
      showToast(n ? ('✅ מולאו ' + n + ' פריטים מהצילום' + (j.note ? ' — ' + j.note : '') + '. בדוק ותקן אם צריך.') : ('לא זוהו נתוני בדיקה בתמונה' + (j && j.note ? ' — ' + j.note : '')), 6000);
    } catch(e){
      console.error('hotfix-evdc snap', e); showToast('❌ ' + (e && e.message ? e.message : 'קריאת הצילום נכשלה'), 7000);
      btn.disabled = false; btn.textContent = old;
    }
  }
  function bind(){
    document.querySelectorAll('[data-evdcsnap]').forEach(function(btn){
      if(btn._evdc) return; btn._evdc = 1;
      btn.addEventListener('click', function(){ var f = btn.parentNode.querySelector('[data-evdcfile]'); if(f){ f.value = ''; f.click(); } });
    });
    document.querySelectorAll('[data-evdcfile]').forEach(function(inpEl){
      if(inpEl._evdc) return; inpEl._evdc = 1;
      inpEl.addEventListener('change', function(){
        if(!inpEl.files || !inpEl.files.length) return;
        var btn = inpEl.parentNode.querySelector('[data-evdcsnap]');
        snap(inpEl.getAttribute('data-evdcfile'), Array.prototype.slice.call(inpEl.files), btn);
      });
    });
  }
  var origRender = render;
  render = function(){ var r = origRender.apply(this, arguments); try { bind(); } catch(e){ console.error('hotfix-evdc bind', e); } return r; };
  window.__evdcApply = apply;

  // ---------- הדפסה ----------
  function mark(v){ return v === 'תקין' ? '<span style="font-size:15px;font-weight:800;color:#111">✓</span>' : (v === 'לא תקין' ? '<span style="font-size:15px;font-weight:800;color:#c0392b">✗</span>' : ''); }
  function full(v){ return v === 'נעצר ב-ISO' ? 'נעצר בבדיקת ISO — לא נכנס לטעינה' : (v === 'הטעינה נעצרה' ? 'העמדה הפסיקה / לא התחילה טעינה' : (v === 'המשיכה לטעון' ? 'העמדה המשיכה לטעון' : v)); }
  function printTable(st){
    var d = st.dcTests; if(!d) return '';
    var B = 'border:1px solid #333; padding:4px; text-align:center;';
    var rows = [];
    var c = d.charge;
    if(c.on) rows.push(['בדיקת טעינה (סימולציית רכב)', c.protocol || '', [c.voltage ? 'U=' + c.voltage + 'V' : '', c.current ? 'I=' + c.current + 'A' : '', c.duration ? 't=' + c.duration + 's' : ''].filter(Boolean).join('<br>'), c.status]);
    d.iso.forEach(function(r){ if(r.on) rows.push(['תקלת בידוד DC', '<bdi dir="ltr">' + esc(r.pol) + ' → PE</bdi>', [r.r ? 'R=' + esc(r.r) + 'Ω' : '', esc(full(r.result)), r.code ? 'קוד: ' + esc(r.code) : ''].filter(Boolean).join('<br>'), r.status, 1]); });
    d.isoAc.forEach(function(r){ if(r.on) rows.push(['תקלת בידוד AC', '', [r.r ? 'R=' + esc(r.r) + (/[Ωk]$/i.test(r.r) ? '' : 'kΩ') : '', esc(full(r.result)), r.code ? 'קוד: ' + esc(r.code) : ''].filter(Boolean).join('<br>'), r.status, 1]); });
    COMM.forEach(function(t){ var r = d.comm[t.k]; if(r && r.on) rows.push(['תקלת תקשורת', esc(t.label), esc(full(r.result)), r.status, 1]); });
    if(!rows.length) return '';
    var c0 = reportHeadingColors();
    var dev = [d.device.name, d.device.artNo ? 'מק"ט ' + d.device.artNo : '', d.device.serial ? 'מס\' סידורי ' + d.device.serial : '', d.device.calib ? 'תוקף בדיקה ' + d.device.calib : ''].filter(Boolean).map(esc).join(' | ');
    var h = '<div class="evdc-print" style="break-before:page; page-break-before:always; padding-top:4px;"><table style="width:100%; border-collapse:collapse; font-size:11.5px; margin:0 0 18px; border:2px solid #2b2b2b; direction:rtl; break-inside:avoid; page-break-inside:avoid;">'
      + '<tr><td colspan="4" style="background:' + c0.bg + '; color:' + c0.text + '; border:1px solid #bbb; border-bottom:2px solid ' + c0.accent + '; font-weight:900; font-size:14px; text-align:center; padding:6px; -webkit-print-color-adjust:exact; print-color-adjust:exact;">בדיקות DC — סימולציית רכב ותקלות</td></tr>'
      + (dev ? '<tr><td colspan="4" style="' + B + ' background:#eef3f8; -webkit-print-color-adjust:exact; print-color-adjust:exact;"><b>מכשיר בדיקה:</b> ' + dev + '</td></tr>' : '')
      + '<tr style="background:#e3f0fb; font-weight:700;"><td style="' + B + ' width:24%;">תיאור בדיקה</td><td style="' + B + ' width:26%;">נקודה / פרוטוקול</td><td style="' + B + '">נתוני מדידה ותוצאה</td><td style="' + B + ' width:10%;">סטטוס</td></tr>';
    var i = 0;
    while(i < rows.length){
      var n = 1; while(i + n < rows.length && rows[i + n][0] === rows[i][0]) n++;
      for(var k = 0; k < n; k++){
        var r = rows[i + k];
        h += '<tr>' + (k === 0 ? '<td rowspan="' + n + '" style="' + B + ' font-weight:700;">' + esc(r[0]) + '</td>' : '')
          + '<td style="' + B + '">' + (r[4] ? r[1] : esc(r[1])) + '</td><td style="' + B + ' line-height:1.4;">' + r[2] + '</td><td style="' + B + '">' + mark(r[3]) + '</td></tr>';
      }
      i += n;
    }
    h += '</table>';
    if(d.notes && d.notes.trim()) h += '<p style="font-size:12px;"><b>הערות לבדיקות DC:</b> ' + esc(d.notes) + '</p>';
    return h + '</div>';
  }

  var origPrint = buildEvcsReportBlocks;
  buildEvcsReportBlocks = function(){
    var blocks = origPrint.apply(this, arguments);
    try {
      var stations = (state.evcsReport && state.evcsReport.stations) || [];
      (blocks || []).forEach(function(b){
        var m = /^evcs-station-(\d+)$/.exec((b && b.sectionKey) || ''); if(!m) return;
        var st = stations[+m[1]]; if(!st || st.stationType !== 'DC' || !st.dcTests) return;
        var t = printTable(st); if(!t) return;
        var ph = printEvcsStationPhotos(st.photos, +m[1] + 1), i = ph ? b.html.lastIndexOf(ph) : -1;
        b.html = i === -1 ? b.html + t : b.html.slice(0, i) + t + b.html.slice(i);
      });
    } catch(e){ console.error('hotfix-evdc print', e); }
    return blocks;
  };
})();
