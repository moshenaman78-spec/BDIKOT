/* תוספת 11.12.2026 (מחליף את hotfix-fb2) — כל גרסה של הדוח נשמרת ב-Fireberry גם בכרטיס הלקוח וגם בזימון ביומן:
   • הכפתור הירוק: שולח לוואטסאפ, ובמקביל מעלה לכרטיס הלקוח + לזימון של הלקוח בתאריך הבדיקה (אם יש זימון אחד כזה,
     או הזימון שכבר קושר לדוח).
   • חלון "סיום ושליחה (Fireberry)": אחרי תיקון בדוח מעלה שוב (קודם דילג כי "כבר סונכרן").
   • שליחה ראשונה: שם הקובץ הרגיל. אחרי כל תיקון: ‎-R1, ‎-R2… — שום קובץ ישן לא נמחק. שליחה חוזרת בלי שינוי לא מעלה עותק כפול. */
(function(){
  var BTN_LABEL = '📲 שלח PDF בוואטסאפ (עם כיתוב)';
  var busy = false, readyFile = null, readyKey = null, readyRev = 0;

  function hashStr(s){ var h = 5381; for(var i = 0; i < s.length; i++){ h = ((h << 5) + h + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16) + ':' + s.length; }
  function contentHash(){
    var copy = {};
    Object.keys(state).forEach(function(k){ if(k !== 'settings' && k !== 'activeChapterIndex') copy[k] = state[k]; });
    var meta = {};
    Object.keys(state.meta || {}).forEach(function(k){ if(!/^(fireberry|fbAuto)/.test(k)) meta[k] = state.meta[k]; });
    copy.meta = meta;
    try{ copy.__excluded = Array.from(excludedSections || []); }catch(e){}
    return hashStr(JSON.stringify(copy));
  }
  function linkedClientId(){ return (state && state.meta && state.meta.fireberryClientId) || ''; }

  // מחזיר מספר התיקון לשליחה הזו, והאם צריך להעלות ל-Fireberry
  function planRevision(){
    var m = state.meta, h = contentHash();
    var count = m.fbAutoCount;
    if(count == null) count = m.fireberryClientFileSynced ? 1 : 0; // כבר נשלח פעם דרך חלון Fireberry
    if(m.fbAutoLastHash && m.fbAutoLastHash === h) return { rev: Math.max(0, count - 1), upload: false, hash: h };
    return { rev: count, upload: true, hash: h };
  }
  function revName(base, rev){ return rev > 0 ? base + '-R' + rev : base; }
  window.currentReportRevision = function(){ try{ return planRevision().rev; }catch(e){ return 0; } };

  if(typeof window.buildWhatsappCaption === 'function'){
    var origCaption = window.buildWhatsappCaption;
    window.buildWhatsappCaption = function(){
      var t = origCaption.apply(this, arguments);
      try{
        var rev = window.__captionRev || 0;
        if(rev > 0 && state.meta.reportNumber) t = t.replace('מספר דוח: ' + state.meta.reportNumber, 'מספר דוח: ' + state.meta.reportNumber + ' (תיקון ' + rev + ')');
      }catch(e){}
      return t;
    };
  }

  function localDay(iso){
    try{ var d = new Date(iso); if(isNaN(d)) return ''; return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }catch(e){ return ''; }
  }
  // הזימון ביומן Fireberry: זה שכבר קושר לדוח, או זימון יחיד של הלקוח בתאריך הבדיקה
  async function findMeetingId(token, clientId){
    if(state.meta.fireberryMeetingId) return state.meta.fireberryMeetingId;
    if(!state.meta.date) return '';
    try{
      var resp = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-search-meetings', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fireberryClientId: clientId, inspectionDate: state.meta.date })
      });
      var body = await resp.json().catch(function(){ return {}; });
      var same = (body.meetings || []).filter(function(m){ return localDay(m.start) === state.meta.date; });
      if(same.length === 1){
        state.meta.fireberryMeetingId = same[0].fireberryMeetingId;
        state.meta.fireberryMeetingSubject = same[0].subject || '';
        state.meta.fireberryMeetingStart = same[0].start || '';
        return same[0].fireberryMeetingId;
      }
    }catch(e){}
    return '';
  }

  async function uploadToFireberry(file, plan){
    var clientId = linkedClientId();
    if(!clientId || !plan.upload) return;
    try{
      var token = await getFireberrySessionToken();
      if(!token){ showToast('⚠️ לא נשמר ב-Fireberry — צריך להיות מחובר לענן'); return; }
      var meetingId = await findMeetingId(token, clientId);
      var bytes = new Uint8Array(await file.arrayBuffer()), bin = '';
      for(var i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      var resp = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-sync-report', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fireberryClientId: clientId, fireberryMeetingId: meetingId || '', pdfBase64: btoa(bin), pdfFilename: file.name,
          jsonContent: null, jsonFilename: '', saveToClient: true, linkToMeeting: !!meetingId, attachPdfToMeeting: !!meetingId, backupJson: false,
          alreadySynced: { client: false, meeting: false, json: false } })
      });
      var body = await resp.json().catch(function(){ return {}; });
      var revTxt = plan.rev > 0 ? ' (תיקון ' + plan.rev + ')' : '';
      if(resp.ok && body.clientFileSynced){
        state.meta.fbAutoCount = plan.rev + 1;
        state.meta.fbAutoLastHash = plan.hash;
        state.meta.fireberryClientFileSynced = true;
        if(meetingId) state.meta.fireberryMeetingFileSynced = !!body.meetingFileSynced;
        state.meta.fireberrySyncStatus = 'synced';
        try{ scheduleSave(); }catch(e){}
        if(meetingId && body.meetingFileSynced) showToast('✅ נשמר בכרטיס הלקוח וגם בזימון ביומן Fireberry' + revTxt, 6000);
        else if(meetingId) showToast('✅ נשמר בכרטיס הלקוח' + revTxt + ' — ⚠️ לא נשמר בזימון ביומן: ' + ((body.errors && body.errors.meeting) || 'שגיאה'), 9000);
        else showToast('✅ נשמר בכרטיס הלקוח ב-Fireberry' + revTxt + ' (לא נמצא זימון ביומן בתאריך הבדיקה)', 7000);
      } else {
        var err = body.error || (body.errors && body.errors.client) || ('שגיאה ' + resp.status);
        showToast('⚠️ הקובץ לא נשמר בכרטיס הלקוח ב-Fireberry: ' + err, 9000);
      }
    }catch(e){
      showToast('⚠️ הקובץ לא נשמר בכרטיס הלקוח ב-Fireberry: ' + (e && e.message ? e.message : e), 9000);
    }
  }

  async function doShare(file){
    var caption = window.buildWhatsappCaption ? window.buildWhatsappCaption() : '';
    if(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })){
      await navigator.share({ files: [file], text: caption, title: file.name });
      return;
    }
    var url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
    showToast('המכשיר לא תומך בשיתוף ישיר — הקובץ ירד');
  }
  function key(){ try{ return contentHash() + '|' + state.meta.reportNumber; }catch(e){ return String(Date.now()); } }

  async function onGreen(){
    if(busy) return;
    busy = true;
    var btn = document.getElementById('previewSharePdfBtn');
    try{
      if(readyFile && readyKey === key()){
        var f = readyFile; window.__captionRev = readyRev;
        try{ await doShare(f); readyFile = null; }catch(e){ if(e && e.name === 'AbortError') readyFile = null; else throw e; }
        return;
      }
      readyFile = null;
      if(btn) btn.disabled = true;
      var plan = linkedClientId() ? planRevision() : { rev: 0, upload: false };
      var built = await window.buildSharePdfFile();
      var base = built.name.replace(/\.pdf$/i, '');
      var file = plan.rev > 0 ? new File([built], revName(base, plan.rev) + '.pdf', { type: 'application/pdf' }) : built;
      window.__captionRev = plan.rev;
      uploadToFireberry(file, plan); // ברקע — לא מעכב את וואטסאפ
      try{ await doShare(file); }
      catch(e){
        if(e && e.name === 'NotAllowedError'){
          readyFile = file; readyKey = key(); readyRev = plan.rev;
          if(btn){ btn.disabled = false; btn.textContent = '✅ ה-PDF מוכן — לחץ כאן לשליחה'; }
          showToast('✅ ה-PDF מוכן — לחץ שוב על הכפתור הירוק לשליחה');
          return;
        }
        throw e;
      }
    }catch(e){
      if(!(e && e.name === 'AbortError')){ console.error('hotfix-fb green', e); showToast('שגיאה בהכנת ה-PDF: ' + (e && e.message ? e.message : e)); }
    }finally{
      busy = false;
      if(btn){ btn.disabled = false; if(!readyFile) btn.textContent = BTN_LABEL; }
    }
  }

  function swap(){
    var old = document.getElementById('previewSharePdfBtn');
    if(!old || old.__fbAuto || typeof window.buildSharePdfFile !== 'function') return;
    var b = old.cloneNode(true); // מסיר את המאזין הישן
    b.__fbAuto = true;
    b.addEventListener('click', onGreen);
    old.parentNode.replaceChild(b, old);
  }
  if(document.readyState !== 'loading') swap(); else document.addEventListener('DOMContentLoaded', swap);

  // פתיחת החלון: אם כבר יש זימון שקושר לדוח — מוצג ונבחר ברשימה
  if(typeof openFireberryFinalizeModal === 'function'){
    var origOpenFb4 = openFireberryFinalizeModal;
    openFireberryFinalizeModal = function(){
      try{
        var mid = state.meta.fireberryMeetingId;
        if(mid){
          if(!fireberryMeetingsFound || !fireberryMeetingsFound.length) fireberryMeetingsFound = [{ fireberryMeetingId: mid, subject: state.meta.fireberryMeetingSubject || '', start: state.meta.fireberryMeetingStart || '' }];
          if(!fireberrySelectedMeetingId) fireberrySelectedMeetingId = mid;
        }
      }catch(e){}
      return origOpenFb4.apply(this, arguments);
    };
  }

  // חלון "סיום ושליחה (Fireberry)": אחרי תיקון — מעלה שוב (לכרטיס ולזימון) עם ‎-R1/‎-R2 בשם הקובץ
  if(typeof executeFireberrySync === 'function' && typeof buildReportFilename === 'function'){
    var origExec = executeFireberrySync;
    executeFireberrySync = async function(){
      if(!fireberrySyncEnabled) return origExec.apply(this, arguments);
      try{ if(fireberryLinkToMeeting && !fireberrySelectedMeetingId && state.meta.fireberryMeetingId) fireberrySelectedMeetingId = state.meta.fireberryMeetingId; }catch(e){}
      var plan = planRevision();
      if(plan.upload){ state.meta.fireberryClientFileSynced = false; state.meta.fireberryMeetingFileSynced = false; state.meta.fireberryJsonSynced = false; }
      var origName = buildReportFilename;
      if(plan.rev > 0) buildReportFilename = function(){ return revName(origName.apply(this, arguments), plan.rev); };
      try{ return await origExec.apply(this, arguments); }
      finally{
        buildReportFilename = origName;
        try{
          if(plan.upload && fireberrySyncResult && fireberrySyncResult.clientFileSynced){
            state.meta.fbAutoCount = plan.rev + 1; state.meta.fbAutoLastHash = plan.hash; scheduleSave();
          }
        }catch(e){}
      }
    };
  }
})();
