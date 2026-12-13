/*
 * save-guard.js — שמירה בענן שלא "נתקעת" בשקט. נטען אחרי sync-fix.js.
 * נמצא ביומני השרת (13.12.2026):
 *  1. החיבור (login) של המחשב בוטל ע"י השרת (refresh_token_already_used — אותו אסימון חודש פעמיים,
 *     למשל משתי לשוניות או אחרי שינה). האפליקציה לא שמה לב: המשיכה להציג "מחובר" ושלחה הכל בלי
 *     הזדהות (401). אף דוח לא הגיע לענן מהמחשב, בלי שום הודעה.
 *     תיקון: בדיקת חיבור אמיתית (כל דקה, בחזרה לאפליקציה ולפני כל שמירה). אם החיבור אבד — פס אדום
 *     בולט "החיבור לענן נותק" + כפתור "התחבר מחדש". הנתונים נשארים במכשיר ויעלו לענן אחרי ההתחברות.
 *  2. בטלפון, שמירה איטית (7.6 שניות ברשת סלולרית) הצליחה, אבל עותק נוסף של האפליקציה באותו מכשיר
 *     (טעינה מחדש של הדף / לשונית נוספת) המשיך לשמור עם "גרסה" ישנה — כל השמירות שלו נדחו
 *     כ"קונפליקט" והדוח נתקע (בסוף נוצר דוח כפול).
 *     תיקון: אם הגרסה בענן נשמרה ע"י אותו מכשיר בדיוק — זה לא מכשיר אחר, ממשיכים לשמור מעליה
 *     אוטומטית (בלי חלון קונפליקט). מכשיר אחר — חלון הקונפליקט הרגיל, ללא שינוי.
 *     ואם הדוח פתוח בשתי לשוניות באותו מכשיר — הודעה ברורה, ובמצב כזה לא מאחדים אוטומטית.
 */
(function () {
  'use strict';
  if (typeof saveReportToCloud !== 'function' || typeof raiseCloudConflict !== 'function') return;

  // ---------- פס הודעה ----------
  function banner(id, html, color) {
    var el = document.getElementById(id);
    if (!html) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = id; el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed; top:0; left:0; right:0; z-index:99999; padding:10px 14px; font:600 14px/1.4 Heebo,Arial,sans-serif; color:#fff; text-align:center; direction:rtl; box-shadow:0 2px 8px rgba(0,0,0,.3);';
      document.body.appendChild(el);
    }
    el.style.background = color; el.innerHTML = html;
    return el;
  }

  // ---------- 1. חיבור שאבד ----------
  var lost = false;
  function setLost(v) {
    if (v === lost) return; lost = v;
    if (!v) { banner('shkAuthLost', null); return; }
    var el = banner('shkAuthLost', '⚠ החיבור לענן נותק — הדוח נשמר במכשיר בלבד ולא מגיע לענן. ' +
      '<button type="button" id="shkRelogin" style="margin-inline-start:8px; padding:6px 14px; border-radius:8px; border:0; background:#fff; color:#b91c1c; font:700 14px Heebo,Arial,sans-serif; cursor:pointer;">התחבר מחדש</button>', '#b91c1c');
    var b = el && el.querySelector('#shkRelogin');
    if (b) b.addEventListener('click', function () {
      try { cloudCurrentUser = null; render(); } catch (e) { location.reload(); }
    });
    try { setSavePill('לא מחובר לענן — נשמר במכשיר בלבד', false, true); } catch (e) { /* */ }
  }
  async function hasSession() {
    try {
      if (!supabaseClient) return true; // אין ענן מוגדר — לא רלוונטי
      var r = await supabaseClient.auth.getSession();
      return !!(r && r.data && r.data.session && r.data.session.user);
    } catch (e) { return true; } // שגיאת רשת — לא מכריזים על ניתוק
  }
  async function checkAuth() {
    try { if (!cloudCurrentUser) { setLost(false); return; } } catch (e) { return; }
    var ok = await hasSession();
    setLost(!ok);
    if (ok && lostOnce) { lostOnce = false; try { scheduleSave(); } catch (e) { /* */ } }
    if (!ok) lostOnce = true;
  }
  var lostOnce = false;
  try {
    if (supabaseClient && supabaseClient.auth && supabaseClient.auth.onAuthStateChange) {
      supabaseClient.auth.onAuthStateChange(function (event, session) {
        if (event === 'SIGNED_OUT' || !session) setTimeout(checkAuth, 0);
        else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') setLost(false);
      });
    }
  } catch (e) { /* */ }
  setInterval(checkAuth, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkAuth(); });
  window.addEventListener('online', checkAuth);
  setTimeout(checkAuth, 5000);

  var origSave = saveReportToCloud;
  saveReportToCloud = async function () {
    try {
      if (cloudCurrentUser && supabaseClient && !(await hasSession())) { // לא שולחים בלי הזדהות
        setLost(true); lostOnce = true;
        setTimeout(function () { try { setSavePill('לא מחובר לענן — נשמר במכשיר בלבד', false, true); } catch (e) { /* */ } }, 0);
        return false;
      }
    } catch (e) { /* */ }
    var res = await origSave.apply(this, arguments);
    if (res === true) { try { var p = document.getElementById('savePill'); if (p && /מסנכרן|קונפליקט/.test(p.textContent)) setSavePill('נשמר בענן ✓', true); } catch (e) { /* */ } }
    return res;
  };
  try { window.saveReportToCloud = saveReportToCloud; } catch (e) { /* */ }

  // ---------- 2. לשוניות באותו מכשיר ----------
  var TAB = 'tab_' + Math.random().toString(36).slice(2, 10), others = {};
  var ch = null; try { ch = new BroadcastChannel('shk-report-tabs'); } catch (e) { /* דפדפן ישן */ }
  function myReport() { try { return (state && state.settings && state.settings.cloudReportId) || ''; } catch (e) { return ''; } }
  function sameReportOpenElsewhere() {
    var r = myReport(), now = Date.now(); if (!r) return false;
    return Object.keys(others).some(function (k) { return others[k].r === r && now - others[k].t < 12000; });
  }
  function ping() {
    if (ch) try { ch.postMessage({ tab: TAB, r: myReport(), vis: document.visibilityState }); } catch (e) { /* */ }
    banner('shkTwoTabs', sameReportOpenElsewhere() ? '⚠ הדוח הזה פתוח גם בחלון/לשונית נוספת במכשיר הזה. כדי לא לאבד שינויים — סגור את אחד מהם.' : null, '#b45309');
  }
  if (ch) ch.onmessage = function (e) { var m = e.data || {}; if (m.tab && m.tab !== TAB) { others[m.tab] = { r: m.r, t: Date.now() }; } };
  setInterval(ping, 4000); setTimeout(ping, 800);
  window.addEventListener('pagehide', function () { if (ch) try { ch.postMessage({ tab: TAB, r: '', bye: true }); } catch (e) { /* */ } });

  // ---------- 2. קונפליקט מול גרסה שנשמרה מאותו מכשיר ----------
  var origConflict = raiseCloudConflict, retries = {};
  raiseCloudConflict = async function (reportId, isDeleted) {
    try {
      if (!isDeleted && reportId && !sameReportOpenElsewhere()) {
        var r = retries[reportId] || (retries[reportId] = { n: 0, t: Date.now() });
        if (Date.now() - r.t > 120000) { r.n = 0; r.t = Date.now(); }
        if (r.n < 3) {
          var meta = await fetchCloudVersionMeta(reportId);
          var row = meta && meta.row;
          if (row && row.status === 'draft' && row.saved_by_device && row.saved_by_device === getDeviceId() && row.updated_at) {
            r.n++;
            setKnownCloudVersion(row.updated_at); // הגרסה בענן היא שלנו — ממשיכים מעליה
            cloudSavePendingKeys.add(reportId);    // נשמר שוב מיד כשהשמירה הנוכחית משתחררת
            try { cloudDebugLog('save-guard: גרסת הענן נשמרה מאותו מכשיר — ממשיכים לשמור מעליה', row.updated_at); } catch (e) { /* */ }
            return 'queued';
          }
        }
      }
    } catch (e) { /* נופלים לחלון הרגיל */ }
    return origConflict.apply(this, arguments);
  };
  try { window.raiseCloudConflict = raiseCloudConflict; } catch (e) { /* */ }
})();
