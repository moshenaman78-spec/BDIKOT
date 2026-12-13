/* תוספת 11.12.2026 — "שלח PDF בוואטסאפ" שומר אוטומטית גם בכרטיס הלקוח ב-Fireberry (כשהדוח מקושר ללקוח).
   כל גרסה נשמרת — שום קובץ ישן לא נמחק. שליחה ראשונה: שם הקובץ הרגיל. אחרי תיקון בדוח: אותו שם עם
   ‎-R1, ‎-R2… (R = Revision/תיקון), וגם בכיתוב בוואטסאפ מופיע "(תיקון 1)". שליחה חוזרת בלי שינוי בדוח
   לא מעלה שוב את אותו קובץ. */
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

  async function uploadToFireberry(file, plan){
    var clientId = linkedClientId();
    if(!clientId || !plan.upload) return;
    try{
      var token = await getFireberrySessionToken();
      if(!token){ showToast('⚠️ לא נשמר ב-Fireberry — צריך להיות מחובר לענן'); return; }
      var bytes = new Uint8Array(await file.arrayBuffer()), bin = '';
      for(var i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      var resp = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-sync-report', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fireberryClientId: clientId, fireberryMeetingId: '', pdfBase64: btoa(bin), pdfFilename: file.name,
          jsonContent: null, jsonFilename: '', saveToClient: true, linkToMeeting: false, attachPdfToMeeting: false, backupJson: false,
          alreadySynced: { client: false, meeting: false, json: false } })
      });
      var body = await resp.json().catch(function(){ return {}; });
      if(resp.ok && body.clientFileSynced){
        state.meta.fbAutoCount = plan.rev + 1;
        state.meta.fbAutoLastHash = plan.hash;
        state.meta.fireberryClientFileSynced = true;
        state.meta.fireberrySyncStatus = 'synced';
        try{ scheduleSave(); }catch(e){}
        showToast('✅ נשמר גם בכרטיס הלקוח ב-Fireberry' + (plan.rev > 0 ? ' (תיקון ' + plan.rev + ')' : ''), 6000);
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
})();
