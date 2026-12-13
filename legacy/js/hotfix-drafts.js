/* תיקון 13.12.2026 — "טיוטות בענן" מראה 30 ומשהו ורק אחרי רענון 67:
   הרשימה הורידה כל פעם את כל תוכן כל הדוחות (כולל תמונות — כ-43MB), אז עד שההורדה נגמרה (או נכשלה)
   הוצגו רק הטיוטות המקומיות של המכשיר. עכשיו:
   1. הרשימה נטענת בגרסה קלה (כ-80KB) דרך draft_list_light — רק פרטי הכרטיס.
   2. הרשימה האחרונה נשמרת במכשיר ומוצגת מיד בכניסה, ומתרעננת ברקע בכל כניסה למסך הטיוטות.
   3. תצוגה מקדימה / יצוא של טיוטת ענן מורידים את הדוח המלא רק כשלוחצים. */
(function(){
  if(typeof fetchCloudDrafts !== 'function') return;
  var KEY = 'shk_cloud_drafts_light_v1';
  var origFetch = fetchCloudDrafts, lastOk = 0;

  function toRow(r){
    var rd = r.light || {};
    if(rd._photos) rd.generalPhotos = new Array(rd._photos).fill(null);
    if(rd._panels != null){ var p = {}; for(var i = 0; i < rd._panels; i++) p['p' + i] = 1; rd.panels = p; }
    return { id: r.id, report_number: r.report_number, report_type: r.report_type, report_title: r.report_title, status: r.status,
      updated_at: r.updated_at, created_at: r.created_at, client_id: r.client_id, project_id: r.project_id, created_by: r.created_by,
      clients: r.client_name ? { name: r.client_name } : null, projects: r.project_name ? { name: r.project_name } : null,
      report_data: rd, _light: true };
  }
  function saveSnap(rows){
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), user: (cloudCurrentUser && cloudCurrentUser.id) || '', rows: rows })); } catch(e){}
  }

  fetchCloudDrafts = async function(){
    if(!supabaseClient || !cloudCurrentUser) return null;
    try {
      var res = await supabaseClient.rpc('draft_list_light');
      if(!res.error && Array.isArray(res.data)){
        var rows = res.data.map(toRow);
        lastOk = Date.now(); saveSnap(rows);
        return rows;
      }
      if(typeof cloudDebugLog === 'function') cloudDebugLog('draft_list_light: שגיאה — חוזר לשליפה המלאה', res.error && res.error.message);
    } catch(e){}
    var full = await origFetch.apply(this, arguments);
    if(full) lastOk = Date.now();
    return full;
  };

  // כניסה למסך הטיוטות: תמיד מרענן ברקע (זול עכשיו), אבל מציג מיד את הרשימה האחרונה
  if(typeof loadCloudDraftsIfNeeded === 'function'){
    var origLoad = loadCloudDraftsIfNeeded;
    loadCloudDraftsIfNeeded = function(force){
      var snap = cloudDrafts && cloudDrafts.__snap;
      if(snap || !lastOk || Date.now() - lastOk > 20000) force = true;
      return origLoad.call(this, force);
    };
  }

  // מציג מיד את הרשימה האחרונה שנשמרה במכשיר (עד שהרענון מהענן מגיע)
  function seed(){
    try {
      if(typeof cloudDrafts === 'undefined' || cloudDrafts !== null) return;
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if(!s || !Array.isArray(s.rows)) return;
      if(s.user && cloudCurrentUser && cloudCurrentUser.id && s.user !== cloudCurrentUser.id) return;
      var arr = s.rows.slice(); arr.__snap = true;
      cloudDrafts = arr;
    } catch(e){}
  }
  seed();
  if(typeof render === 'function'){
    var origRender = render;
    render = function(){ if(typeof cloudDrafts !== 'undefined' && cloudDrafts === null && typeof cloudCurrentUser !== 'undefined' && cloudCurrentUser) seed(); return origRender.apply(this, arguments); };
  }

  // גודל הדוח בכרטיס — לפי הגודל האמיתי בענן (לא לפי הגרסה הקלה)
  if(typeof computeDraftExtraFields === 'function'){
    var origExtra = computeDraftExtraFields;
    computeDraftExtraFields = function(rd){
      var r = origExtra.apply(this, arguments);
      try { if(rd && rd._size){ var b = rd._size; r.sizeLabel = b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1024).toFixed(0) + ' KB'; } } catch(e){}
      return r;
    };
  }

  // תצוגה מקדימה / יצוא — מורידים את הדוח המלא לפני הפעולה
  async function ensureFull(key){
    var d = cloudDrafts ? cloudDrafts.find(function(x){ return x.id === key; }) : null;
    if(!d || !d._light) return;
    try {
      if(typeof showToast === 'function') showToast('טוען את הדוח המלא מהענן...');
      var res = await supabaseClient.from('reports').select('report_data').eq('id', key).single();
      if(!res.error && res.data){ d.report_data = res.data.report_data; delete d._light; }
    } catch(e){}
  }
  ['previewDraft', 'exportDraft'].forEach(function(name){
    try {
      var orig = eval(name);
      if(typeof orig !== 'function') return;
      var wrapped = async function(key, source){ if(source === 'cloud') await ensureFull(key); return orig.apply(this, arguments); };
      if(name === 'previewDraft') previewDraft = wrapped; else exportDraft = wrapped;
    } catch(e){}
  });
})();
