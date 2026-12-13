/*
 * data-fixes.js — תיקוני שמירת נתונים שנמצאו בבדיקה המקיפה.
 *  1. דוח SMA, טבלאות "בדיקת בידוד" בתוך כל ממיר (שנאי / שנאי בית): בטעינת דוח (פתיחה, רענון, טעינה
 *     מהענן) normalizeInsulation שמרה רק r15/r60/dar/note/unit — ונמחקו: טמפרטורה (שיטת ערך מתוקן),
 *     סיווג ידני ושיטת הבדיקה עצמה (חזרה ל-DAR). עכשיו נשמרים כל השדות ושיטת הבדיקה.
 *  2. טלפון: בדוח הארקה (כותרת סוג דוח ארוכה) הדף גלל הצידה כמה פיקסלים. כותרת ארוכה מקוצרת ב-"…",
 *     והדף לא גולל לרוחב (overflow-x: clip — לא פוגע באלמנטים צפים/דביקים).
 *  3. לוגו / חתימה / לוגו תחתון / רישיון בודק נשמרו כקישור זמני (תקף שעה) — ונשמרו במכשיר. אפליקציה
 *     שנשארה פתוחה (טלפון ברקע) המשיכה להשתמש בקישור שפג: הלוגו והחתימה יצאו ריקים ב-PDF, והדפדפן
 *     ניסה לטעון אותם שוב ושוב (עשרות בקשות שנדחו בשניות — נראה ביומני השרת 13.12 12:17).
 *     תיקון: קישור שפג (או עומד לפוג) מוחלף בקישור חדש — בפתיחה, בחזרה לאפליקציה, כל 10 דקות,
 *     לפני כל הדפסה/PDF, ומיד אם תמונה כזו נכשלה בטעינה.
 *  4. כתיבה לכתובת לא נכונה: כשהמסך מתרנדר בזמן שהסמן בתוך שדה, הדפדפן מפעיל "change"/"blur" על
 *     השדה הישן ברגע שהוא יוצא מהמסך, והאפליקציה כתבה את ערכו לכתובת (נתיב) הישנה שלו. אם בינתיים
 *     שורה נמחקה/הוזזה — הנתיב מצביע על שורה אחרת (דריסת הערות של השורה הבאה) או לא קיים (קריסה
 *     "Cannot set properties of undefined" — נתפס בבדיקת האינטראקציה בדוח עמדת טעינה).
 *     תיקון: כתיבה מאירוע של שדה שכבר יצא מהמסך — מתעלמים (הערך כבר נשמר בזמן ההקלדה); נתיב שלא
 *     קיים — לא קורס.
 * נטען אחרי app.js; לא משנה את app.js.
 */
(function () {
  'use strict';
  if (typeof normalizeInsulation !== 'function') return;
  var orig = normalizeInsulation;
  normalizeInsulation = function (saved, template) {
    var base = orig.apply(this, arguments);
    try {
      if (!base || base === template || !Array.isArray(base.rows)) return base;
      var src = Array.isArray(saved) ? saved : (saved && Array.isArray(saved.rows) ? saved.rows : []);
      base.rows = base.rows.map(function (r, i) {
        var s = src[i] || {};
        return Object.assign({}, s, r, { temp: s.temp || '', manualClassification: s.manualClassification || '' });
      });
      base.testMethod = (saved && !Array.isArray(saved) && saved.testMethod) || (template && template.testMethod) || 'dar';
    } catch (e) { /* */ }
    return base;
  };

  try {
    var st = document.createElement('style'); st.id = 'shkUiFixes';
    st.textContent = 'html,body{overflow-x:clip;max-width:100%;}' +
      '#headerTitleText{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block;max-width:100%;vertical-align:bottom;}' +
      'header.top h1{min-width:0;overflow:hidden;}';
    document.head.appendChild(st);
  } catch (e) { /* */ }

  // ---------- 3. רענון קישורים זמניים של תמונות החברה ----------
  var IMG_FIELDS = [['logo', 'logoCloudPath'], ['signature', 'signatureCloudPath'], ['footerLogo', 'footerLogoCloudPath'], ['inspectorLicense', 'inspectorLicenseCloudPath']];
  function tokenExpMs(url) {
    try {
      var m = /[?&]token=([^&]+)/.exec(url); if (!m) return 0;
      var part = m[1].split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (part.length % 4) part += '=';
      var exp = JSON.parse(atob(part)).exp; return exp ? exp * 1000 : 0;
    } catch (e) { return 0; }
  }
  var refreshing = null;
  async function refreshCompanyImages(force) {
    if (refreshing) return refreshing;
    var mine = (async function () {
      await null; // תמיד אסינכרוני — כך הנעילה משתחררת רק אחרי שהוגדרה
      try {
        if (typeof supabaseClient === 'undefined' || !supabaseClient || !state || !state.settings) return false;
        var st = state.settings, changed = false;
        for (var i = 0; i < IMG_FIELDS.length; i++) {
          var f = IMG_FIELDS[i][0], pf = IMG_FIELDS[i][1], v = st[f], path = st[pf];
          if (!path || typeof v !== 'string' || !/^https?:/.test(v) || v.indexOf('token=') < 0) continue;
          var exp = tokenExpMs(v);
          if (!force && exp && exp > Date.now() + 5 * 60 * 1000) continue; // עדיין תקף
          try { delete signedUrlCache[path]; } catch (e) { /* */ }
          var url = await getCloudFileSignedUrl(path);
          if (url && url !== v) {
            st[f] = url; changed = true;
            document.querySelectorAll('img').forEach(function (im) { if (im.getAttribute('src') === v) im.src = url; });
          }
        }
        return changed;
      } catch (e) { return false; } finally { if (refreshing === mine) refreshing = null; }
    })();
    refreshing = mine;
    return mine;
  }
  try { window.shkRefreshCompanyImages = refreshCompanyImages; } catch (e) { /* */ }
  setTimeout(function () { refreshCompanyImages(false); }, 3000);
  setInterval(function () { refreshCompanyImages(false); }, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refreshCompanyImages(false); });
  // תמונה מהאחסון שנכשלה בטעינה (קישור שפג) — רענון אחד, בלי לולאת ניסיונות
  var lastErrRefresh = 0;
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && /\/storage\/v1\/object\/sign\//.test(t.src || '') && Date.now() - lastErrRefresh > 30000) {
      lastErrRefresh = Date.now(); refreshCompanyImages(true);
    }
  }, true);
  // לפני הדפסה/PDF — קודם מרעננים, ואז הממיר הקיים הופך לתמונה מוטמעת
  if (typeof ensureSettingsImagesAreBase64 === 'function') {
    var origEns = ensureSettingsImagesAreBase64;
    ensureSettingsImagesAreBase64 = async function () { try { await refreshCompanyImages(false); } catch (e) { /* */ } return origEns.apply(this, arguments); };
  }

  // ---------- 4. כתיבה בטוחה מאירועי שדות ----------
  var rendering = false;
  if (typeof renderInner === 'function') {
    var origRI = renderInner;
    renderInner = function () { rendering = true; try { return origRI.apply(this, arguments); } finally { rendering = false; } };
  }
  if (typeof setDeep === 'function') {
    var origSetDeep = setDeep;
    setDeep = function (obj, path, value) {
      try {
        var ev = window.event;
        if (ev && /^(change|blur|focusout|input)$/.test(ev.type) && ev.target && ev.target.nodeType === 1 && (rendering || ev.target.isConnected === false)) return; // שדה שיוצא מהמסך בזמן רינדור
        var parts = String(path).split('.'), cur = obj;
        for (var i = 0; i < parts.length - 1; i++) { cur = cur == null ? cur : cur[parts[i]]; }
        if (cur == null || typeof cur !== 'object') return; // הנתיב כבר לא קיים (שורה נמחקה) — לא כותבים ולא קורסים
      } catch (e) { /* */ }
      return origSetDeep.apply(this, arguments);
    };
  }
})();
