/* hotfix-version.js — מספר גרסה לכל עדכון (בלי לגעת ב-app.js).
 * app.js נשאר 2.2.552 (APP_VERSION קבוע בקוד). כל עדכון מקבל מספר גרסה משלו כאן,
 * מוצג בכל מקום שבו מופיעה הגרסה, ויש היסטוריית גרסאות. version.json שומר "version":"2.2.552"
 * (כדי שבדיקת העדכון המקורית לא תקפוץ), ושדה "build" חדש שבו משתמשת הבדיקה כאן.
 */
(function(){
  var BASE = '2.2.552';
  var HISTORY = [
    { v: '2.2.559', date: '14.12.2026', summary: 'תמונות: לכל תמונה אפשר לסמן "ליקוי". רק הערות של תמונת ליקוי עוברות לסעיף ההערות; תמונת תיעוד שומרת את ההערה רק עליה. דוחות קיימים לא השתנו.' },
    { v: '2.2.558', date: '14.12.2026', summary: 'AI שמכיר מתקני חשמל: כל בדיקת כתיב ושיפור ניסוח מקבלים הקשר חשמלי ומאות מונחים מאושרים (הארקה, ממסר פחת, מא"ז...). מילון מקצועי משותף בענן — הוספה בהגדרות או ישר מחלון ה-AI.' },
    { v: '2.2.557', date: '14.12.2026', summary: 'פתיחת זימון חדש מתוך הדוח (מנהל/משרד): נפתח ב-Fireberry אצל הלקוח, נשלח ללקוח במייל, המשרד מקבל עותק אוטומטית, והדוח מקושר אליו.' },
    { v: '2.2.556', date: '13.12.2026', summary: 'שחזור סיסמה: משתמש שהמנוי שלו הסתיים יכול להשלים איפוס סיסמה או החלפת סיסמה זמנית (מסך החסימה מופיע רק אחרי).' },
    { v: '2.2.555', date: '13.12.2026', summary: 'סיווג משתמשים: מנהל ומשרד רואים הכול; בודק רואה רק את הדוחות והלקוחות שלו; משתמש בלי תפקיד, לא פעיל או שהמנוי שלו הסתיים לא נכנס. בפאנל הניהול: תפקיד משרד, סטטוס ותאריך סיום מנוי.' },
    { v: '2.2.554', date: '13.12.2026', summary: 'דוח גמיש — בחלון שיפור הניסוח ב-AI הטקסט המקורי קריא (רקע בהיר במקום כהה). אותו תיקון לכל תיבות העזרה עם רקע כהה.' },
    { v: '2.2.553', date: '13.12.2026', summary: 'מספור גרסאות לכל עדכון + היסטוריית גרסאות; תיקון כפתור הגיבוי ל-Fireberry (שרת); רשימת טיוטות בענן נטענת מיד ובמלואה.' }
  ];
  var BUILD = HISTORY[0];
  window.SHK_BUILD = BUILD;
  window.SHK_VERSION_HISTORY = HISTORY;

  var RX = new RegExp('v' + BASE.replace(/\./g, '\\.'), 'g');
  function patch(){
    try{
      var b = document.getElementById('versionBadge');
      if(b && b.textContent !== 'v' + BUILD.v) b.textContent = 'v' + BUILD.v;
      if(!document.body) return;
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
      while((n = w.nextNode())){ if(n.nodeValue.indexOf('v' + BASE) !== -1) list.push(n); }
      for(var i = 0; i < list.length; i++) list[i].nodeValue = list[i].nodeValue.replace(RX, 'v' + BUILD.v);
    }catch(e){}
  }
  var t = null;
  function schedule(){ if(t) return; t = setTimeout(function(){ t = null; patch(); }, 300); }

  // לחיצה על תג הגרסה — היסטוריית גרסאות
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showHistory(ev){
    if(ev){ ev.stopImmediatePropagation(); ev.preventDefault(); }
    var old = document.getElementById('shkVerModal'); if(old) old.remove();
    var m = document.createElement('div');
    m.id = 'shkVerModal';
    m.setAttribute('dir', 'rtl');
    m.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;';
    var rows = HISTORY.map(function(h, i){
      return '<div style="border:1px solid var(--line,#d0d7e2);border-radius:10px;padding:10px 12px;margin-bottom:8px;background:' + (i === 0 ? 'var(--rd-sub-bg,#eef4fb)' : 'var(--panel,#fff)') + '">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;color:var(--text,#0F2E4D)"><span>v' + esc(h.v) + (i === 0 ? ' · נוכחית' : '') + '</span><span style="font-weight:400;color:var(--text-dim,#5b6b7f)">' + esc(h.date) + '</span></div>' +
        '<div style="margin-top:4px;color:var(--text,#0F2E4D);font-size:14px;line-height:1.5">' + esc(h.summary) + '</div></div>';
    }).join('');
    m.innerHTML = '<div style="background:var(--panel,#fff);border-radius:var(--radius,12px);max-width:520px;width:100%;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25)">' +
      '<div style="background:var(--navy,#0F2E4D);color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center"><b>היסטוריית גרסאות</b><button type="button" id="shkVerClose" style="background:none;border:0;color:#fff;font-size:20px;cursor:pointer">✕</button></div>' +
      '<div style="padding:12px;overflow:auto">' + rows +
      '<div style="font-size:13px;color:var(--text-dim,#5b6b7f);margin-top:6px">כל עדכון מקבל מספר גרסה. אפשר לחזור לכל גרסה קודמת מהרשימה במקרה הצורך.</div></div></div>';
    m.addEventListener('click', function(e){ if(e.target === m || e.target.id === 'shkVerClose') m.remove(); });
    document.body.appendChild(m);
  }

  // בדיקת גרסה חדשה בשרת (שדה build ב-version.json)
  var dismissed = null;
  function showUpdateBar(v, summary){
    if(document.getElementById('shkUpdBar') || dismissed === v) return;
    var bar = document.createElement('div');
    bar.id = 'shkUpdBar';
    bar.setAttribute('dir', 'rtl');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:var(--navy,#0F2E4D);color:#fff;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.3);font-size:14px';
    bar.innerHTML = '<div style="flex:1">גרסה חדשה <b>v' + esc(v) + '</b> זמינה' + (summary ? ' — ' + esc(summary) : '') + '</div>' +
      '<button type="button" id="shkUpdGo" style="background:var(--amber,#1760A8);color:#fff;border:0;border-radius:8px;padding:7px 12px;font-weight:700;cursor:pointer;white-space:nowrap">רענן עכשיו</button>' +
      '<button type="button" id="shkUpdNo" style="background:none;color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:7px 10px;cursor:pointer;white-space:nowrap">אחר כך</button>';
    document.body.appendChild(bar);
    document.getElementById('shkUpdNo').onclick = function(){ dismissed = v; bar.remove(); };
    document.getElementById('shkUpdGo').onclick = async function(){
      try{ if(typeof storageAPI !== 'undefined' && typeof state !== 'undefined' && typeof sanitizeStateForLocalSave === 'function'){ await storageAPI.set('inspection-current', JSON.stringify(sanitizeStateForLocalSave(state)), false); } }catch(e){}
      window.location.href = window.location.pathname + '?_r=' + Date.now();
    };
  }
  async function checkBuild(){
    try{
      var r = await fetch('/version.json?b=' + Date.now(), { cache: 'no-store' });
      if(!r.ok) return;
      var d = await r.json();
      if(d && d.build && d.build !== BUILD.v) showUpdateBar(d.build, d.buildSummary || '');
    }catch(e){}
  }

  function init(){
    patch();
    try{ new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); }catch(e){}
    var b = document.getElementById('versionBadge');
    if(b) b.addEventListener('click', showHistory, true);
    setTimeout(checkBuild, 4000);
    setInterval(checkBuild, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) checkBuild(); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
