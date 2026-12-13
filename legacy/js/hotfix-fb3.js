/* תוספת 11.12.2026 — חלון "סיום ושליחת הדוח" (Fireberry):
   1) אפשרות מסומנת הופיעה כפס ירוק כהה עם טקסט כהה (לא קריא) — עכשיו רקע ירוק בהיר וטקסט כהה.
   2) זימון: אם יש ב-Fireberry זימון ללקוח בדיוק בתאריך הבדיקה — הוא נבחר אוטומטית, וה-PDF נשמר גם בזימון
      (ביומן Fireberry). אם יש כמה באותו יום או אף אחד — בוחרים ידנית מהרשימה, כמו קודם. */
(function(){
  try{
    var st = document.createElement('style');
    st.textContent = '.preview-modal .decl-item.on{background:#e3f5e9 !important; border-color:#2e9d57 !important; color:#0d3b1e !important;}'
      + '.preview-modal .decl-item.on span{color:#0d3b1e !important;}'
      + '.preview-modal .decl-item:not(.on) span{color:inherit;}';
    document.head.appendChild(st);
  }catch(e){}

  function localDay(iso){
    try{ var d = new Date(iso); if(isNaN(d)) return ''; return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }catch(e){ return ''; }
  }
  if(typeof searchFireberryMeetingsForCurrentReport === 'function'){
    var origSearch = searchFireberryMeetingsForCurrentReport;
    searchFireberryMeetingsForCurrentReport = async function(){
      var r = await origSearch.apply(this, arguments);
      try{
        if(!fireberrySelectedMeetingId && fireberryMeetingsFound && fireberryMeetingsFound.length > 1 && state.meta.date){
          var same = fireberryMeetingsFound.filter(function(m){ return localDay(m.start) === state.meta.date; });
          if(same.length === 1){ fireberrySelectedMeetingId = same[0].fireberryMeetingId; }
        }
        if(typeof renderFireberryFinalizeModalBody === 'function') renderFireberryFinalizeModalBody();
      }catch(e){ console.error('hotfix-fb3 meetings', e); }
      return r;
    };
  }
})();
