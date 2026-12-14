/* hotfix-meeting.js (2.2.557) — פתיחת זימון חדש ב-Fireberry מתוך חלון "קישור הדוח ל-Fireberry",
 * כשאין זימון מסודר. הזימון נוצר אצל הלקוח, בבעלות המשרד, Fireberry שולח אותו ללקוח
 * ("מיילים נוספים לזימון"), והמשרד מקבל עותק קבוע (shked@shked.co.il). אחרי היצירה הדוח מקושר אליו.
 * רק מנהל / משרד (role=admin). השרת (fireberry-create-meeting) בודק את ההרשאה בעצמו.
 * עדכון 14.12.2026 — זימון בדיעבד: אפשר לבחור תאריך/שעה שכבר עברו (הגעתי ב-06:00, פותח ב-08:00).
 *   משך "עד עכשיו" (כשההתחלה בעבר) — הזימון נרשם מההגעה ועד רגע הפתיחה. בחלון האישור: "🕓 זימון בדיעבד".
 *   רק תאריך שרחוק יותר מ-60 יום אחורה נחסם (כנראה טעות הקלדה).
 */
(function(){
  if(typeof renderFireberryUnifiedModal !== 'function') return;
  var opts = null, optsErr = '', busy = false;
  var F = null; // מצב הטופס
  function isAdmin(){ try { return !!(cloudCurrentUser && cloudCurrentUser.role === 'admin' && !window.__shkBlocked); } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function todayYMD(){ var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function localClientEmail(name){
    try {
      var c = (typeof findClientByName === 'function') ? findClientByName(name) : null;
      if(!c) return '';
      if(c.email) return c.email;
      var arr = c.emails_json || c.emails || [];
      if(Array.isArray(arr) && arr.length) return typeof arr[0] === 'string' ? arr[0] : (arr[0].email || arr[0].value || '');
    } catch(e){}
    return '';
  }
  async function call(body){
    var token = await getFireberrySessionToken();
    if(!token) throw new Error('לא מחובר לענן');
    var r = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-create-meeting', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    var j = await r.json().catch(function(){ return {}; });
    if(!r.ok || j.error) throw new Error(j.error || ('שגיאה ' + r.status));
    return j;
  }
  function startForm(){
    var m = state.meta || {};
    var typeName = (state.settings && state.settings.formTypeName) || '';
    F = {
      clientId: m.fireberryClientId || '', clientName: m.fireberryClientName || '',
      search: '', results: [], searching: false,
      subject: '', date: m.date || todayYMD(), time: '09:00', duration: 60,
      location: m.address || m.clientAddress || m.siteName || '',
      emails: m.fireberryContactEmail || localClientEmail(m.fireberryClientName || m.client || ''),
      contactId: m.fireberryContactId || '',
      inspectorId: '', description: '', error: '', confirm: false, typeName: typeName
    };
    F.subject = defaultSubject();
    if(!opts && !optsErr){ call({ action: 'options' }).then(function(o){ opts = o; if(F && !F.inspectorId) F.inspectorId = guessInspector(); rerender(); }).catch(function(e){ optsErr = e.message; rerender(); }); }
    else if(opts) F.inspectorId = guessInspector();
  }
  function guessInspector(){
    if(!opts || !opts.inspectors || !opts.inspectors.length) return '';
    var me = (cloudCurrentUser && (cloudCurrentUser.name || cloudCurrentUser.email) || '').split('@')[0];
    var hit = opts.inspectors.find(function(i){ return me && i.name && (i.name.indexOf(me) !== -1 || me.indexOf(i.name) !== -1); });
    return hit ? hit.id : '';
  }
  function inspectorName(){ if(!opts || !F.inspectorId) return ''; var i = opts.inspectors.find(function(x){ return x.id === F.inspectorId; }); return i ? i.name : ''; }
  function defaultSubject(){
    var parts = [(F && F.typeName) || 'בדיקה'];
    if(F && F.clientName) parts.push(F.clientName);
    return parts.join(' — ');
  }
  function rerender(){ if(fbUnifiedScreen === 'newmeeting') renderFireberryUnifiedModal(); }
  function startDate(){ return new Date(F.date + 'T' + (F.time || '00:00') + ':00'); }
  function isPast(){ var t = startDate().getTime(); return !isNaN(t) && t < Date.now() - 5 * 60000; }
  function hhmm(d){ return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function endDate(){ var st = startDate(); if(F.duration === 0){ var now = new Date(); return now.getTime() - st.getTime() >= 15 * 60000 ? now : new Date(st.getTime() + 15 * 60000); } return new Date(st.getTime() + F.duration * 60000); }
  function pastNoteHtml(){ return '🕓 <b>זימון בדיעבד</b> — יירשם ב-Fireberry משעה ' + esc(F.time) + ' עד ' + esc(hhmm(endDate())) + (F.duration === 0 ? '' : '. אפשר לבחור משך "עד עכשיו".'); }
  function durLabel(){ return F.duration === 0 ? 'עד עכשיו (' + hhmm(endDate()) + ')' : (F.duration + ' דק\''); }

  function formHtml(){
    var inspOpts = '<option value="">— בחר בודק —</option>' + (opts && opts.inspectors ? opts.inspectors.map(function(i){ return '<option value="' + esc(i.id) + '"' + (i.id === F.inspectorId ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') : '');
    if(F.duration === 0 && !isPast()) F.duration = 60; // "עד עכשיו" רלוונטי רק לזימון בדיעבד
    var durOpts = (isPast() ? '<option value="0"' + (F.duration === 0 ? ' selected' : '') + '>עד עכשיו</option>' : '') +
      [30, 60, 90, 120, 180, 240, 300, 360, 480].map(function(d){ return '<option value="' + d + '"' + (d === F.duration ? ' selected' : '') + '>' + (d < 60 ? d + ' דק\'' : (d / 60) + ' שע\'') + '</option>'; }).join('');
    var clientBlock = F.clientId
      ? '<div style="display:flex;align-items:center;gap:8px;background:var(--rd-sub-bg,#eef4fb);border:1px solid var(--line);border-radius:10px;padding:8px 10px"><span style="flex:1"><b>' + esc(F.clientName || 'לקוח') + '</b></span><button type="button" class="today-btn" data-nmchangeclient="1">שנה</button></div>'
      : '<input type="text" data-nmfield="search" value="' + esc(F.search) + '" placeholder="🔎 הקלד שם לקוח ב-Fireberry..." style="width:100%">' +
        '<div data-nmresults style="margin-top:6px">' + resultsHtml() + '</div>';
    var L = function(t){ return '<label style="display:block;font-size:12px;color:var(--text-dim);margin:10px 0 4px">' + t + '</label>'; };
    var html = '<button type="button" class="fb-back-btn" data-fbunifiedback="1">← חזרה</button>' +
      '<p style="font-size:13px;color:var(--text-dim);margin:6px 0 0">הזימון ייפתח ב-Fireberry אצל הלקוח, יישלח ללקוח במייל, והמשרד (' + esc((opts && opts.officeEmail) || 'shked@shked.co.il') + ') יקבל אותו אוטומטית. הדוח יקושר אליו.</p>' +
      L('לקוח') + clientBlock +
      L('כותרת הזימון') + '<input type="text" data-nmfield="subject" value="' + esc(F.subject) + '" style="width:100%">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:130px">' + L('תאריך') + '<input type="date" data-nmfield="date" value="' + esc(F.date) + '" style="width:100%"></div>' +
        '<div style="flex:1;min-width:100px">' + L('שעה') + '<input type="time" data-nmfield="time" value="' + esc(F.time) + '" style="width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2,#f6f8fb);color:var(--text);font:inherit"></div>' +
        '<div style="flex:1;min-width:100px">' + L('משך') + '<select data-nmfield="duration" style="width:100%">' + durOpts + '</select></div>' +
      '</div>' +
      (isPast() ? '<div data-nmpast="1" style="margin-top:8px;font-size:13px;color:var(--text);background:var(--rd-sub-bg,#eef4fb);border:1px solid var(--line);border-radius:10px;padding:7px 10px">' + pastNoteHtml() + '</div>' : '') +
      L('כתובת') + '<input type="text" data-nmfield="location" value="' + esc(F.location) + '" style="width:100%">' +
      L('בודק') + (optsErr ? '<div style="color:var(--bad)">' + esc(optsErr) + '</div>' : '<select data-nmfield="inspectorId" style="width:100%">' + inspOpts + '</select>') +
      L('מייל הלקוח לשליחת הזימון (אפשר כמה, מופרדים בפסיק)') + '<input type="text" dir="ltr" data-nmfield="emails" value="' + esc(F.emails) + '" placeholder="name@company.co.il" style="width:100%">' +
      L('הערות (לא חובה)') + '<textarea data-nmfield="description" rows="2" style="width:100%">' + esc(F.description) + '</textarea>' +
      (F.error ? '<div style="color:var(--bad,#c62828);margin-top:10px;font-weight:700">🔴 ' + esc(F.error) + '</div>' : '');
    if(F.confirm){
      var when = F.date.split('-').reverse().join('.') + ' ' + F.time;
      html += '<div data-nmconfirm="1" style="margin-top:12px;border:2px solid var(--amber);border-radius:12px;padding:10px 12px;background:var(--panel)">' +
        '<b>לאשר ולשלוח?</b><div style="font-size:14px;line-height:1.7;margin-top:4px">' +
        (isPast() ? '🕓 <b>זימון בדיעבד</b> — ' + esc(F.date.split('-').reverse().join('.')) + ', מ-' + esc(F.time) + ' עד ' + esc(hhmm(endDate())) + '<br><span style="color:var(--text-dim);font-size:13px">הלקוח יקבל מייל זימון על ביקור שכבר התקיים.</span><br>' : '📅 ' + esc(when) + ' · ' + esc(durLabel()) + '<br>') + '👤 ' + esc(F.clientName) + (inspectorName() ? ' · בודק: ' + esc(inspectorName()) : '') +
        '<br>✉️ יישלח ל: <span dir="ltr">' + esc(F.emails) + '</span><br>📋 עותק למשרד: <span dir="ltr">' + esc((opts && opts.officeEmail) || 'shked@shked.co.il') + '</span></div></div>';
    }
    return html;
  }
  function resultsHtml(){
    if(F.searching) return '<div style="color:var(--text-dim)">מחפש...</div>';
    if(!F.results.length) return F.search.length >= 2 ? '<div style="color:var(--text-dim)">לא נמצאו לקוחות</div>' : '';
    return F.results.slice(0, 8).map(function(c){ return '<button type="button" class="fb-choice-btn" style="padding:8px 10px;margin:4px 0;font-size:14px" data-nmpick="' + esc(c.fireberryClientId) + '" data-nmname="' + esc(c.name) + '">👤 ' + esc(c.name) + '</button>'; }).join('');
  }
  function footerHtml(){
    if(busy) return '<button type="button" class="add-btn" disabled style="width:100%">⏳ פותח זימון ב-Fireberry...</button>';
    if(F.confirm) return '<div style="display:flex;gap:8px"><button type="button" class="today-btn" data-nmcancel="1" style="flex:1">ערוך</button><button type="button" class="add-btn" data-nmsend="1" style="flex:2">✅ פתח זימון ושלח ללקוח</button></div>';
    return '<button type="button" class="add-btn" data-nmnext="1" style="width:100%">המשך לאישור</button>';
  }

  var searchTimer = null;
  function attach(){
    document.querySelectorAll('[data-nmfield]').forEach(function(el){
      var k = el.getAttribute('data-nmfield');
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function(){
        F[k] = k === 'duration' ? Number(el.value) : el.value;
        if(k === 'date' || k === 'time' || k === 'duration') {
          clearTimeout(F.__pastT);
          F.__pastT = setTimeout(function(){
            var note = document.querySelector('#fbUnifiedBody [data-nmpast]');
            if(!!note !== isPast() || (k !== 'duration' && isPast() !== !!document.querySelector('[data-nmfield="duration"] option[value="0"]'))) { rerender(); return; }
            if(note) note.innerHTML = pastNoteHtml();
          }, k === 'duration' ? 0 : 500);
        }
        if(F.confirm){ F.confirm = false; var f = document.getElementById('fbUnifiedFooter'); if(f) f.innerHTML = footerHtml(); attachFooter(); }
        if(k === 'search'){
          clearTimeout(searchTimer);
          searchTimer = setTimeout(doSearch, 400);
        }
      });
    });
    document.querySelectorAll('[data-nmchangeclient]').forEach(function(b){ b.addEventListener('click', function(){ F.clientId = ''; F.clientName = ''; F.search = ''; F.results = []; rerender(); }); });
    attachPicks(); attachFooter();
  }
  function attachPicks(){
    document.querySelectorAll('[data-nmpick]').forEach(function(b){ b.addEventListener('click', function(){
      var oldDefault = defaultSubject();
      F.clientId = b.getAttribute('data-nmpick'); F.clientName = b.getAttribute('data-nmname');
      if(!F.subject || F.subject === oldDefault) F.subject = defaultSubject();
      if(!F.emails) F.emails = localClientEmail(F.clientName);
      rerender();
    }); });
  }
  function attachFooter(){
    document.querySelectorAll('[data-nmnext]').forEach(function(b){ b.addEventListener('click', function(){
      F.error = validate();
      if(!F.error) F.confirm = true;
      rerender();
      setTimeout(function(){ var el = document.querySelector('[data-nmconfirm]') || document.querySelector('#fbUnifiedBody [style*="--bad"]'); if(el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 50);
    }); });
    document.querySelectorAll('[data-nmcancel]').forEach(function(b){ b.addEventListener('click', function(){ F.confirm = false; rerender(); }); });
    document.querySelectorAll('[data-nmsend]').forEach(function(b){ b.addEventListener('click', send); });
  }
  async function doSearch(){
    if(!F || F.search.trim().length < 2){ if(F){ F.results = []; } updResults(); return; }
    F.searching = true; updResults();
    try {
      var token = await getFireberrySessionToken();
      var r = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-search-clients', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ search: F.search.trim() }) });
      var j = await r.json().catch(function(){ return {}; });
      F.results = (r.ok && j.results) ? j.results : [];
    } catch(e){ F.results = []; }
    F.searching = false; updResults();
  }
  function updResults(){ var a = document.querySelector('[data-nmresults]'); if(a){ a.innerHTML = resultsHtml(); attachPicks(); } }
  function validate(){
    if(!F.clientId) return 'בחר לקוח מ-Fireberry';
    if(!F.subject.trim()) return 'חסרה כותרת לזימון';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(F.date) || !/^\d{2}:\d{2}$/.test(F.time)) return 'בחר תאריך ושעה';
    var list = F.emails.split(/[;,\s]+/).filter(Boolean);
    if(!list.length) return 'חסר מייל של הלקוח — הזימון נשלח אליו במייל';
    var bad = list.filter(function(e){ return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); });
    if(bad.length) return 'מייל לא תקין: ' + bad.join(', ');
    var st = startDate();
    if(isNaN(st.getTime())) return 'בחר תאריך ושעה';
    if(st.getTime() < Date.now() - 60 * 86400000) return 'התאריך רחוק מדי בעבר (יותר מ-60 יום) — בדוק את התאריך';
    return '';
  }
  async function send(){
    if(busy) return;
    busy = true; F.error = ''; rerender();
    try {
      var start = startDate(); // שעון המכשיר (ישראל)
      var end = endDate();      // "עד עכשיו" — עד רגע הפתיחה
      var res = await call({ action: 'create', fireberryClientId: F.clientId, subject: F.subject.trim(),
        startIso: start.toISOString(), endIso: end.toISOString(), location: F.location.trim(),
        description: F.description.trim(), emails: F.emails.split(/[;,\s]+/).filter(Boolean),
        inspectorId: F.inspectorId || '', contactId: F.contactId || '' });
      // מקשר את הדוח לזימון החדש — אותו מסלול כמו בחירת זימון קיים ביומן
      fbUnifiedMeetingResults = [{ fireberryMeetingId: res.fireberryMeetingId, subject: res.subject, start: res.start, end: res.end,
        location: res.location || '', contactName: '', fireberryClientId: F.clientId, clientName: F.clientName }];
      fbUnifiedSelectedMeetingId = res.fireberryMeetingId;
      fbUnifiedScreen = 'meeting';
      busy = false;
      await linkFbUnifiedReport();
      if(typeof showToast === 'function') showToast('✅ הזימון נפתח ב-Fireberry ונשלח ל-' + res.sentTo.join(', ') + ' (עותק למשרד). הדוח קושר אליו.', 6000);
      F = null;
    } catch(e){
      busy = false; F.confirm = false; F.error = e.message || String(e); rerender();
    }
  }

  var origRender = renderFireberryUnifiedModal;
  renderFireberryUnifiedModal = function(){
    if(fbUnifiedScreen === 'newmeeting'){
      if(!F) startForm();
      var titleEl = document.getElementById('fbUnifiedTitle'), bodyEl = document.getElementById('fbUnifiedBody'), footerEl = document.getElementById('fbUnifiedFooter');
      if(!bodyEl) return;
      titleEl.textContent = '➕ פתיחת זימון חדש';
      bodyEl.innerHTML = formHtml();
      footerEl.innerHTML = footerHtml();
      attachFbUnifiedEventListeners(); // כפתור "חזרה"
      attach();
      return;
    }
    var out = origRender.apply(this, arguments);
    try {
      if(!isAdmin()) return out;
      var bodyEl2 = document.getElementById('fbUnifiedBody');
      if(!bodyEl2) return out;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'fb-choice-btn'; btn.setAttribute('data-nmopen', '1');
      if(fbUnifiedScreen === 'choice'){
        btn.innerHTML = '<span class="fb-choice-icon">➕</span><span>אין זימון? פתח זימון חדש ושלח ללקוח</span>';
        bodyEl2.appendChild(btn);
      } else if(fbUnifiedScreen === 'meeting'){
        btn.style.cssText = 'margin-top:12px;font-size:14px;padding:10px';
        btn.innerHTML = '➕ אין זימון מתאים? פתח זימון חדש';
        bodyEl2.appendChild(btn);
      } else return out;
      btn.addEventListener('click', function(){ F = null; fbUnifiedScreen = 'newmeeting'; renderFireberryUnifiedModal(); });
    } catch(e){}
    return out;
  };
})();
