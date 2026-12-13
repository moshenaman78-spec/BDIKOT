/*
 * data-fixes.js — תיקוני שמירת נתונים שנמצאו בבדיקה המקיפה.
 *  1. דוח SMA, טבלאות "בדיקת בידוד" בתוך כל ממיר (שנאי / שנאי בית): בטעינת דוח (פתיחה, רענון, טעינה
 *     מהענן) normalizeInsulation שמרה רק r15/r60/dar/note/unit — ונמחקו: טמפרטורה (שיטת ערך מתוקן),
 *     סיווג ידני ושיטת הבדיקה עצמה (חזרה ל-DAR). עכשיו נשמרים כל השדות ושיטת הבדיקה.
 *  2. טלפון: בדוח הארקה (כותרת סוג דוח ארוכה) הדף גלל הצידה כמה פיקסלים. כותרת ארוכה מקוצרת ב-"…",
 *     והדף לא גולל לרוחב (overflow-x: clip — לא פוגע באלמנטים צפים/דביקים).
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
})();
