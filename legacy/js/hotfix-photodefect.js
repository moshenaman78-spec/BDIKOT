/* hotfix-photodefect.js (2.2.559) — תמונה לתיעוד או תמונה של ליקוי.
 * בכל כרטיס תמונה (תיעוד תמונות) יש תיבת סימון "⚠️ ליקוי — להעביר את ההערות להערות הדוח".
 *  - מסומן: ההערות של התמונה מופיעות גם בסעיף "הערות" של הדוח (כמו עד היום) וגם על התמונה.
 *  - לא מסומן: ההערות נשארות רק מתחת לתמונה, ולא עוברות להערות.
 * ברירת מחדל: תמונה חדשה = תיעוד (לא מסומן). תמונות שהועלו לפני העדכון נשארות מסומנות,
 * כדי שדוחות קיימים לא ישתנו.
 */
(function(){
  var CUTOFF = '2026-12-14T05:35:00.000Z';
  function isDefect(p){
    if(!p) return false;
    if(typeof p.isDefect === 'boolean') return p.isDefect;
    return !p.uploadedAt || String(p.uploadedAt) < CUTOFF; // תמונה ישנה — ממשיכה להתנהג כמו קודם
  }
  window.shkPhotoIsDefect = isDefect;

  // 1. מודל ההערות (מסך העריכה + הדפסה בדוחות הרגילים): רק תמונות ליקוי
  if(typeof buildReportNotesModel === 'function'){
    var origModel = buildReportNotesModel;
    buildReportNotesModel = function(){
      var all = state.generalPhotos;
      try {
        if(Array.isArray(all)) state.generalPhotos = all.filter(isDefect);
        return origModel.apply(this, arguments);
      } finally { state.generalPhotos = all; }
    };
  }

  // 2. דוח גמיש — תצוגה מקדימה של "הערות מהתמונות" (מספור התמונות נשמר)
  function withDocNotesHidden(fn){
    return function(){
      var photos = state.generalPhotos || [], saved = [];
      try {
        photos.forEach(function(p, i){ if(p && !isDefect(p)){ saved.push([i, p.notes]); p.notes = []; } });
        return fn.apply(this, arguments); // החלק הסינכרוני (קריאת ההערות) רץ כאן, לפני כל await
      } finally { saved.forEach(function(s){ photos[s[0]].notes = s[1]; }); }
    };
  }
  if(typeof renderFlexiblePhotoNotesPreview === 'function') renderFlexiblePhotoNotesPreview = withDocNotesHidden(renderFlexiblePhotoNotesPreview);
  if(typeof runAiGenerateFlexibleSummary === 'function') runAiGenerateFlexibleSummary = withDocNotesHidden(runAiGenerateFlexibleSummary);

  // 3. דוח גמיש — הדפסה: רשימת "הערות מהתמונות" נבנית מחדש רק מתמונות ליקוי (התמונות עצמן לא נוגעות)
  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  if(typeof buildFlexibleReportBlocks === 'function'){
    var origFlex = buildFlexibleReportBlocks;
    buildFlexibleReportBlocks = function(){
      var blocks = origFlex.apply(this, arguments);
      try {
        var RX = /<p style="font-size:11\.5px; font-weight:700; margin-top:10px;">הערות מהתמונות:<\/p><ol[^>]*>[\s\S]*?<\/ol>/;
        var items = [];
        (state.generalPhotos || []).forEach(function(p, pi){
          if(!isDefect(p)) return;
          (p.notes || []).filter(function(n){ return n && n.trim(); }).forEach(function(n){ items.push('<li>תמונה מס\' ' + (pi + 1) + (p.title ? ' — ' + esc(p.title) : '') + ' – ' + esc(n) + '</li>'); });
        });
        (blocks || []).forEach(function(b){
          if(!b || typeof b.html !== 'string' || !RX.test(b.html)) return;
          if(items.length){
            b.html = b.html.replace(RX, '<p style="font-size:11.5px; font-weight:700; margin-top:10px;">הערות מהתמונות:</p><ol style="font-size:12px; padding-right:20px;">' + items.join('') + '</ol>');
          } else {
            b.html = b.html.replace(RX, '');
            if(!/<p|<ol|<li/.test(b.html.replace(/<h\d[\s\S]*?<\/h\d>/g, ''))) b.html += '<p style="font-size:12px; color:#666;">אין הערות.</p>';
          }
        });
      } catch(e){}
      return blocks;
    };
  }

  // 4. ממשק — תיבת סימון בכל כרטיס תמונה של תיעוד התמונות
  var CB_STYLE = 'display:flex;align-items:center;gap:8px;margin:6px 0 8px;padding:6px 8px;border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:700;';
  function paint(){
    try {
      document.querySelectorAll('input[data-textpath^="generalPhotos."][data-textpath$=".title"]').forEach(function(inp){
        var path = inp.getAttribute('data-textpath').replace(/\.title$/, '');
        var m = path.match(/^generalPhotos\.(\d+)$/); if(!m) return;
        var p = (state.generalPhotos || [])[Number(m[1])]; if(!p) return;
        var on = isDefect(p);
        var lab = inp.parentElement.querySelector('label[data-photodefect]');
        if(!lab){
          lab = document.createElement('label');
          lab.setAttribute('data-photodefect', path);
          lab.innerHTML = '<input type="checkbox" style="width:18px;height:18px;margin:0;accent-color:#e53935"><span></span>';
          inp.after(lab);
          lab.querySelector('input').addEventListener('change', function(ev){
            var idx = Number(lab.getAttribute('data-photodefect').split('.')[1]);
            var ph = (state.generalPhotos || [])[idx]; if(!ph) return;
            ph.isDefect = !!ev.target.checked;
            try { scheduleSave(); } catch(e){}
            try { render(); } catch(e){}
          });
        }
        lab.querySelector('input').checked = on;
        lab.querySelector('span').textContent = on ? '⚠️ ליקוי — ההערות יופיעו גם בסעיף ההערות' : '📷 תיעוד בלבד — ההערות נשארות על התמונה (סמן אם זה ליקוי)';
        lab.style.cssText = CB_STYLE + (on ? 'background:rgba(229,57,53,.25);color:#ffcdd2;border:1px solid rgba(229,57,53,.7);' : 'background:rgba(255,255,255,.08);color:#e0e0e0;border:1px solid rgba(255,255,255,.25);');
        var card = inp.closest('div[style*="border:3px solid"]');
        if(card) card.style.borderColor = on ? '#e53935' : 'var(--amber)';
      });
    } catch(e){}
  }
  if(typeof render === 'function'){
    var origRender = render;
    render = function(){ var out = origRender.apply(this, arguments); paint(); return out; };
  }
  var t = null;
  try { new MutationObserver(function(){ if(t) return; t = setTimeout(function(){ t = null; paint(); }, 120); }).observe(document.documentElement, { childList: true, subtree: true }); } catch(e){}
})();
