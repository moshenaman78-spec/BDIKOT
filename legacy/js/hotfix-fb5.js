/* תוספת 13.12.2026 — לכל דוח שנשמר בכרטיס הלקוח ב-Fireberry נשמרים תמיד שני קבצים: ה-PDF וגם קובץ JSON.
   - ה-JSON הוא גיבוי מלא של הדוח (אותו מבנה כמו "ייצוא גיבוי": version / exportedAt / inspection),
     בלי מפתחות סודיים מההגדרות (מפתח AI וכו').
   - שם קובץ ה-JSON זהה לשם ה-PDF (כולל ‎-R1, ‎-R2 בתיקונים), רק עם ‎.json.
   - ה-JSON נשלח בבקשה נפרדת אחרי ה-PDF — אם הוא נכשל, ה-PDF לא נפגע. */
(function(){
  if(typeof window.fetch !== 'function') return;
  var origFetch = window.fetch.bind(window);
  var SECRET = /key|token|secret|password|pass$/i;

  function backupJson(){
    var copy = JSON.parse(JSON.stringify(state));
    if(copy.settings){ Object.keys(copy.settings).forEach(function(k){ if(SECRET.test(k)) delete copy.settings[k]; }); }
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), source: 'fireberry-auto', inspection: copy }, null, 2);
  }
  function jsonName(body){
    var base = String(body.pdfFilename || body.jsonFilename || 'report').replace(/\.(pdf|json)$/i, '');
    return base + '.json';
  }
  async function sendJson(url, init, body){
    var payload = {
      fireberryClientId: body.fireberryClientId, fireberryMeetingId: '',
      pdfBase64: null, pdfFilename: '', jsonContent: backupJson(), jsonFilename: jsonName(body),
      saveToClient: false, linkToMeeting: false, attachPdfToMeeting: false, backupJson: true,
      alreadySynced: { client: true, meeting: true, json: false }
    };
    var r = await origFetch(url, Object.assign({}, init, { body: JSON.stringify(payload) }));
    var j = await r.json().catch(function(){ return {}; });
    var ok = r.ok && !!j.jsonSynced;
    return { ok: ok, error: ok ? '' : (j.error || (j.errors && j.errors.json) || ('שגיאה ' + r.status)) };
  }

  window.fetch = async function(input, init){
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if(!/\/functions\/v1\/fireberry-sync-report(\?|$)/.test(url) || !init || typeof init.body !== 'string') return origFetch(input, init);
    var body;
    try { body = JSON.parse(init.body); } catch(e){ return origFetch(input, init); }
    if(!body || !body.fireberryClientId || !body.saveToClient || body.pdfBase64 == null) return origFetch(input, init);

    var wantJson = !(body.alreadySynced && body.alreadySynced.json && body.backupJson);
    // ה-PDF (ושאר השלבים) — בלי ה-JSON, שנשלח לבד אחר כך
    var first = Object.assign({}, body, { backupJson: false, jsonContent: null });
    var resp = await origFetch(input, Object.assign({}, init, { body: JSON.stringify(first) }));
    if(!wantJson) return resp;
    var data = await resp.clone().json().catch(function(){ return null; });
    if(!resp.ok || !data || data.error || !data.clientFileSynced) return resp; // ה-PDF לא נשמר — לא שולחים JSON לבד

    var js = { ok: false, error: '' };
    try { js = await sendJson(input, init, body); } catch(e){ js = { ok: false, error: (e && e.message) || String(e) }; }
    data.jsonSynced = js.ok || !!(body.alreadySynced && body.alreadySynced.json);
    data.errors = data.errors || {};
    if(!js.ok) data.errors.json = js.error;
    if(data.jsonSynced){ try { state.meta.fireberryJsonSynced = true; scheduleSave(); } catch(e){} }
    if(data.status === 'synced' && !data.jsonSynced) data.status = 'partial';
    try {
      if(js.ok) showToast('✅ נשמרו בכרטיס הלקוח ב-Fireberry: PDF + JSON', 5000);
      else showToast('⚠️ ה-PDF נשמר ב-Fireberry, אבל קובץ ה-JSON לא נשמר: ' + js.error, 9000);
    } catch(e){}
    return new Response(JSON.stringify(data), { status: resp.status, headers: { 'Content-Type': 'application/json' } });
  };
})();
