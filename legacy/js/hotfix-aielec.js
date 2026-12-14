/* hotfix-aielec.js (2.2.558) — AI שמכיר מתקני חשמל + מילון מקצועי משותף.
 * 1. כל קריאה ל-AI (בדיקת כתיב, שיפור ניסוח, סיכום, ניתוח) מקבלת הקשר קבוע: דוח בדיקת מתקני חשמל,
 *    מונחים חשמליים נשארים כמו שהם ("הארקה" היא הארקה, לא "ירקות"), ורשימת מונחים מאושרים.
 * 2. מילון מקצועי משותף בענן (טבלה ai_dictionary): מילה שמוסיפים נשמרת לכל המשתמשים ולכל המכשירים,
 *    ולא נמחקת ברענון (עד עכשיו המילים נשמרו רק בזיכרון ונעלמו).
 * 3. ניהול המילון: בהגדרות (כרטיס "📖 מילון מקצועי ל-AI") וקיצור דרך בחלונות ה-AI.
 */
(function(){
  if(typeof callClaudeApi !== 'function') return;

  var ELECTRICAL_TERMS = [
    // הארקה והגנות
    'הארקה','הארקת יסוד','הארקת שיטה','הארקת הגנה','אלקטרודת הארקה','פס השוואת פוטנציאלים','פ"ש','השוואת פוטנציאלים','השוואת פוטנציאלים משנית',
    'מוליך הארקה','מוליך הגנה','מוליך אפס','אפס','פאזה','מופע','תלת מופעי','חד מופעי','קוטב','קוטביות','זליגה','זרם זליגה','זרם דלף',
    'ממסר פחת','מפסק פחת','מפסק מגן','מפסק זרם חצי אוטומטי','מא"ז','מאז"ים','מנתק','מנתק בעומס','מגען','ממסר','ממסר הגנה','ממסר עזר','נתיך','נתיכים','מבטח',
    'כושר ניתוק','זרם קצר','זרם נקוב','זרם עבודה','זרם התנעה','לולאת תקלה','עכבת לולאת תקלה','מתח מגע','מתח צעד','איפוס','שיטת איפוס','שיטת הגנה',
    'משגוח בידוד','התנגדות בידוד','בידוד','בידוד כפול','מבודד','מבדד','רציפות','רציפות הארקה','בדיקת רציפות','מגר','מגהאוהם','אוהם','מגה אוהם',
    // לוחות וחיווט
    'לוח חשמל','לוח ראשי','לוח משנה','לוח מונים','לוח פיקוד','תא לוח','דלת לוח','פסי צבירה','פס צבירה','מהדק','מהדקים','קלמה','קלמות','שורת מהדקים',
    'חיווט','מוליכים','גידים','כבל','כבלים','כבל הזנה','כבל מסוכך','שרוול','שרוולים','נעל כבל','נעלי כבל','צינור מריכף','תעלה','תעלות','מגש כבלים','סולם כבלים',
    'קופסת חיבורים','קופסת הסתעפות','בית תקע','בתי תקע','שקע','מפסק','לחצן חירום','מפסק חירום','שילוט','סימון','הידוק','חיבור רופף','נקודה חמה','התחממות','פיח','חריכה',
    'תרמוגרפיה','מצלמה תרמית','הרמוניות','כופל הספק','תיקון כופל הספק','קבלים','סוללת קבלים','עומס','עומס יתר','חוסר איזון','מתח','זרם','הספק','אנרגיה',
    'וולט','אמפר','וואט','קילוואט','קוט"ש','קילו וולט אמפר','הרץ','תדר',
    // סולארי, טעינה, גנרטורים, שנאים
    'מערכת סולארית','מערכת פוטו וולטאית','פאנל','פאנלים','פאנלים סולאריים','מחרוזת','מחרוזות','מערך','ממיר','ממירים','מהפך','אינוורטר','אופטימייזר','מיטב הספק',
    'מתח זרם ישר','זרם ישר','זרם חילופין','מערכת אגירה','סוללות','סוללה','מצבר','מצברים','עמדת טעינה','עמדות טעינה','טעינה מהירה','מטען','שנאי','שנאים','שנאי מסכם','שנאי זרם','שנאי מתח',
    'גנרטור','גנרטורים','מחולל','מערכת אל פסק','אל פסק','מתג העברה','מתג העברה אוטומטי','משאבה','משאבות','מנוע','מנועים','ווסת','ווסת תדר','מתנע רך',
    // תקינה ומקצוע
    'חוק החשמל','תקנות החשמל','תקן ישראלי','ת"י','חברת החשמל','חח"י','מונה','מונים','חיבור לרשת','חשמלאי','חשמלאי ראשי','חשמלאי מוסמך','בודק','בודק סוג 1','בודק סוג 2','בודק סוג 3','מהנדס חשמל',
    'מתקן','מיתקן','מתקן חשמלי','בדיקה חזותית','בדיקה ויזואלית','בדיקה תקופתית','בדיקה ראשונה','בדיקה חמש שנתית','ציוד מיטלטל','ליקוי','ליקויים','ממצא','ממצאים','מסקנה','המלצה','תקין','לא תקין','נדרש תיקון','לא ניתן לקבוע'
  ];
  var CONFUSIONS = [
    '"הארקה" = חיבור להארקה (לא "ירקות", לא "הרקה", לא "ירקה"). "הארכה" = כבל מאריך — שתיהן מילים נכונות, אל תחליף ביניהן.',
    '"פחת" (ממסר פחת) — לא "פחד". "מא"ז" — מפסק זרם חצי אוטומטי, לא שגיאה.',
    '"מגען" — רכיב מיתוג, לא "מגן". "מנתק" — לא "מנותק". "נתיך" — לא "נתך".',
    '"אפס" ו"פאזה" — מוליכים חשמליים. "מופע" — פאזה, לא "הופעה".',
    '"מבדד"/"בידוד" — חשמלי, לא קשור לבידוד חברתי. "רציפות" — רציפות מוליך ההארקה.',
    '"מחרוזת" — שרשרת פאנלים סולאריים, לא תכשיט. "מערך" — מערך פאנלים.',
    '"שקע" ו"בית תקע" — אביזר חשמלי. "לוח" — לוח חשמל.'
  ];
  var SKIP_CODES = ['RCD','RCBO','MCB','MCCB','ACB','IMD','IT','TN-S','TN-C-S','TT','PE','PEN','N','L1','L2','L3','IΔn','Icu','Ics','In','Ik','Zs','Ra','VLF','PI','DAR','DC','AC','PV','EV','UPS','ATS','VFD','IEC','IP','IK','kVA','kW','kWh','A','V','Ω','MΩ','N2XY','NA2XY','NYY','XLPE','CCS2','CHAdeMO','OCPP','SMA'];

  var custom = []; // מילים שנוספו ע"י המשתמשים (ענן)
  function allWords(){
    var set = {};
    var out = [];
    [ELECTRICAL_TERMS, (typeof professionalDictionary !== 'undefined' ? professionalDictionary : []), custom].forEach(function(arr){
      (arr || []).forEach(function(w){ w = String(w || '').trim(); if(w && !set[w]){ set[w] = 1; out.push(w); } });
    });
    return out;
  }
  function preamble(){
    return 'הקשר קבוע (חשוב): הטקסט לקוח מדוח בדיקה של מתקני חשמל, שכתב בודק/מהנדס חשמל בישראל ' +
      '(לוחות חשמל, הארקות, ממסרי פחת, מערכות סולאריות, עמדות טעינה, שנאים, גנרטורים, ציוד מיטלטל). ' +
      'פרש כל מילה בהקשר חשמלי-הנדסי. לעולם אל תחליף מונח חשמלי במילה כללית או לא קשורה, ואל "תתקן" מונח מקצועי רק כי הוא נדיר. ' +
      'כשמילה נראית כמו טעות הקלדה של מונח חשמלי — תקן אותה למונח החשמלי, לא למילה יומיומית. אם אינך בטוח — השאר כמו שהיא.\n' +
      'בלבולים נפוצים שיש להימנע מהם:\n- ' + CONFUSIONS.join('\n- ') + '\n' +
      'מונחים תקינים — אסור לסמן אותם כשגיאה ואסור לשנות אותם: ' + allWords().join(', ') + '.\n' +
      'קודים, יחידות ותקנים שיש להשאיר בדיוק כמו שהם: ' + SKIP_CODES.join(', ') + '. אין לשנות מספרים, ערכי מדידה, דגמים ושמות מסחריים.\n' +
      'שמור על משלב מקצועי של דוח הנדסי. —— סוף ההקשר. המשימה עצמה: ——\n\n';
  }

  var origCall = callClaudeApi;
  callClaudeApi = function(prompt, maxTokens, contentBlocks){
    try {
      var pre = preamble();
      if(Array.isArray(contentBlocks) && contentBlocks.length){
        contentBlocks = [{ type: 'text', text: pre }].concat(contentBlocks);
      } else if(typeof prompt === 'string'){
        prompt = pre + prompt;
      }
    } catch(e){}
    return origCall.call(this, prompt, maxTokens, contentBlocks);
  };

  // ---------- מילון משותף בענן ----------
  async function loadCloud(){
    try {
      if(typeof supabaseClient === 'undefined' || !supabaseClient || !cloudCurrentUser) return;
      var res = await supabaseClient.from('ai_dictionary').select('word, created_by, created_at').order('word');
      if(!res.error && Array.isArray(res.data)){
        custom = res.data.map(function(r){ return r.word; });
        window.__shkDictRows = res.data;
        custom.forEach(function(w){ if(typeof professionalDictionary !== 'undefined' && professionalDictionary.indexOf(w) === -1) professionalDictionary.push(w); });
        paintSettings();
      }
    } catch(e){}
  }
  async function addWord(word){
    word = String(word || '').trim().replace(/\s+/g, ' ');
    if(!word) return false;
    if(word.length > 80){ if(typeof showToast === 'function') showToast('המילה ארוכה מדי'); return false; }
    if(typeof professionalDictionary !== 'undefined' && professionalDictionary.indexOf(word) === -1) professionalDictionary.push(word);
    if(custom.indexOf(word) === -1) custom.push(word);
    try {
      if(supabaseClient && cloudCurrentUser){
        var res = await supabaseClient.from('ai_dictionary').insert({ word: word });
        if(res.error && !/duplicate|unique/i.test(res.error.message || '')) throw res.error;
      }
      if(typeof showToast === 'function') showToast('"' + word + '" נוסף למילון המקצועי');
      await loadCloud();
      return true;
    } catch(e){ if(typeof showToast === 'function') showToast('שמירת המילה בענן נכשלה: ' + (e.message || e), 4000); return false; }
  }
  async function removeWord(word){
    try {
      var res = await supabaseClient.from('ai_dictionary').delete().eq('word', word).select('word');
      if(res.error) throw res.error;
      if(!res.data || !res.data.length) throw new Error('אין הרשאה (רק מנהל או מי שהוסיף את המילה)');
      custom = custom.filter(function(w){ return w !== word; });
      if(typeof professionalDictionary !== 'undefined'){ var i = professionalDictionary.indexOf(word); if(i !== -1 && ELECTRICAL_TERMS.indexOf(word) === -1) professionalDictionary.splice(i, 1); }
      if(typeof showToast === 'function') showToast('"' + word + '" הוסר מהמילון');
      await loadCloud();
    } catch(e){ if(typeof showToast === 'function') showToast('ההסרה נכשלה: ' + (e.message || e), 4000); }
  }
  // הכפתור הקיים "הוסף למילון" בבדיקת הכתיב — עכשיו שומר בענן
  if(typeof addWordToProfessionalDictionary === 'function'){
    addWordToProfessionalDictionary = async function(word){ return addWord(word); };
  }
  window.shkAddDictionaryWord = addWord;

  // ---------- ממשק ----------
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var dictFilter = '';
  function cardHtml(){
    var rows = (window.__shkDictRows || []).filter(function(r){ return !dictFilter || r.word.indexOf(dictFilter) !== -1; });
    var me = cloudCurrentUser && cloudCurrentUser.id, admin = cloudCurrentUser && cloudCurrentUser.role === 'admin';
    var chips = rows.map(function(r){
      var canDel = admin || r.created_by === me;
      return '<span style="display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);background:var(--panel2,#f6f8fb);border-radius:999px;padding:4px 10px;margin:3px;font-size:14px">' + esc(r.word) +
        (canDel ? '<button type="button" data-dictdel="' + esc(r.word) + '" title="הסר" style="border:0;background:none;color:var(--bad,#c62828);cursor:pointer;font-size:14px;padding:0 2px">✕</button>' : '') + '</span>';
    }).join('');
    return '<div class="card-head" style="cursor:default"><span class="card-title">📖 מילון מקצועי ל-AI</span></div>' +
      '<div style="padding:12px 14px">' +
      '<p style="margin:0 0 8px;font-size:13px;color:var(--text-dim)">ה-AI מכיר כבר ' + ELECTRICAL_TERMS.length + ' מונחי חשמל (הארקה, ממסר פחת, מא"ז, מגען, פסי צבירה...). כאן מוסיפים מילים נוספות — שמות, מונחים, קיצורים — וה-AI לא יסמן ולא ישנה אותן. המילון משותף לכל המשתמשים.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><input type="text" id="shkDictInput" placeholder="מילה או מונח חדש..." style="flex:1;min-width:160px">' +
      '<button type="button" class="add-btn" id="shkDictAdd">➕ הוסף למילון</button></div>' +
      '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:14px">מילים שנוספו (' + (window.__shkDictRows || []).length + ')</b>' +
      ((window.__shkDictRows || []).length > 12 ? '<input type="text" id="shkDictFilter" value="' + esc(dictFilter) + '" placeholder="🔎 חיפוש" style="max-width:160px">' : '') + '</div>' +
      '<div style="margin-top:6px">' + (chips || '<span style="color:var(--text-dim);font-size:13px">עוד לא נוספו מילים.</span>') + '</div></div>';
  }
  function bindCard(root){
    var inp = root.querySelector('#shkDictInput'), add = root.querySelector('#shkDictAdd');
    if(add) add.onclick = async function(){ var v = inp.value; if(await addWord(v)) inp.value = ''; };
    if(inp) inp.onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); add.click(); } };
    root.querySelectorAll('[data-dictdel]').forEach(function(b){ b.onclick = function(){ removeWord(b.getAttribute('data-dictdel')); }; });
    var f = root.querySelector('#shkDictFilter');
    if(f) f.oninput = function(){ dictFilter = f.value.trim(); var pos = f.selectionStart; paintSettings(); var nf = document.getElementById('shkDictFilter'); if(nf){ nf.focus(); nf.setSelectionRange(pos, pos); } };
  }
  function paintSettings(){
    try {
      if(typeof activeTab === 'undefined' || activeTab !== 'settings' || !cloudCurrentUser) return;
      var app = document.getElementById('app'); if(!app) return;
      var card = document.getElementById('shkDictCard');
      if(!card){
        card = document.createElement('div');
        card.id = 'shkDictCard'; card.className = 'card open';
        app.appendChild(card);
      }
      card.innerHTML = cardHtml();
      bindCard(card);
    } catch(e){}
  }
  // קיצור דרך בחלון ה-AI (שיפור ניסוח / בדיקה): "הוסף מילה למילון"
  function paintModalShortcut(){
    try {
      var body = document.getElementById('aiConclusionBody');
      if(!body || body.querySelector('[data-dictquick]')) return;
      var wrap = document.createElement('div');
      wrap.setAttribute('data-dictquick', '1');
      wrap.style.cssText = 'margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px';
      wrap.innerHTML = '<span style="color:var(--text-dim)">ה-AI שינה מונח מקצועי?</span><input type="text" placeholder="המילה הנכונה" style="flex:1;min-width:120px;padding:6px 8px">' +
        '<button type="button" class="today-btn" style="padding:6px 10px">📖 הוסף למילון</button>';
      body.appendChild(wrap);
      var i = wrap.querySelector('input'), b = wrap.querySelector('button');
      b.onclick = async function(){ if(await addWord(i.value)) i.value = ''; };
    } catch(e){}
  }

  if(typeof render === 'function'){
    var origRender = render;
    render = function(){ var out = origRender.apply(this, arguments); paintSettings(); return out; };
  }
  try { new MutationObserver(function(){ paintModalShortcut(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){}

  if(typeof refreshCloudUserFromSession === 'function'){
    var origRefresh = refreshCloudUserFromSession;
    refreshCloudUserFromSession = async function(){ var out = await origRefresh.apply(this, arguments); loadCloud(); return out; };
  }
  setTimeout(loadCloud, 3000);
  window.__shkAiPreamble = preamble;
})();
