/* תוספת 12.12.2026 — במסך ההגדרות: כרטיס "רווחית" במקום כרטיס "חשבונית ירוקה" (לפי בקשה).
   מפתח ה-API של רווחית מוזן כאן, נשמר מוצפן בשרת (Supabase Vault) ואף פעם לא מוצג או חוזר לדפדפן. Super Admin בלבד. */
(function(){
  var ui = { status: null, msg: '', msgColor: '', busy: false, types: null };

  async function api(body){
    var token = await getFireberrySessionToken();
    if(!token) throw new Error('צריך להיות מחובר לענן');
    var r = await fetch(state.settings.supabaseUrl + '/functions/v1/rivhit-invoice', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var d = await r.json().catch(function(){ return {}; });
    if(!r.ok || d.error) throw new Error(d.error || ('שגיאה ' + r.status));
    return d;
  }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function cardHtml(){
    var s = ui.status;
    var line = !s ? '⚪ בודק…'
      : s.rivhit ? ('🟢 מחובר — ' + (s.rivhitMode === 'test' ? 'מפתח ניסיון' : 'מפתח אמיתי') + (s.rivhitSource === 'server' ? ' (מוגדר בשרת)' : ''))
      : '⚪ עוד לא הוזן מפתח';
    return '<div class="subhead">🧾 אינטגרציה עם רווחית (Super Admin בלבד)</div>'
      + '<div id="rvSettingsCard" style="border-radius:10px; overflow:hidden; margin-bottom:12px; border:1px solid var(--line);">'
      + '<div style="background:linear-gradient(135deg, rgba(59,130,246,0.16), rgba(59,130,246,0.05)); border-bottom:1px solid var(--line); padding:14px;">'
      + '<div style="font-size:13px; font-weight:700; color:#3b82f6; margin-bottom:4px;">💡 דוח + חשבונית מס בסיום כל בדיקה</div>'
      + '<p style="font-size:12px; color:var(--text-dim); margin:0 0 8px;">מושך את הצעת המחיר של הלקוח מרווחית, מפיק ממנה חשבונית מס, ושולח אותה יחד עם הדוח. בתצוגה המקדימה: הכפתור "🧾 דוח + חשבונית מס (רווחית)".</p>'
      + '<p style="font-size:11px; color:var(--text-dim); margin:0;">קבלת מפתח API: ברווחית ← הגדרות ← ממשק API (API Token). אם לא מוצאים — התמיכה של רווחית מפיקה אותו.</p>'
      + '</div><div style="padding:14px;">'
      + '<div style="margin-bottom:6px; font-weight:700;">' + line + '</div>'
      + (s ? '<div style="font-size:12px; color:var(--text-dim); margin-bottom:10px;">📧 שליחת מייל ללקוח: ' + (s.mail ? '🟢 מוגדרת' : '⚪ עוד לא הוגדרה (נדרשת לבודקים)') + '</div>' : '')
      + '<label style="font-size:12px; font-weight:700;">מפתח API של רווחית</label>'
      + '<input type="password" id="rvTokenInput" autocomplete="off" placeholder="' + (s && s.rivhit ? 'מפתח שמור — הדבק כאן כדי להחליף' : 'הדבק כאן את המפתח') + '" style="width:100%; direction:ltr; text-align:left; margin:4px 0 8px;">'
      + '<label class="decl-item" style="cursor:pointer; margin-bottom:8px;"><input type="checkbox" id="rvTokenTest"> <span>זה מפתח של חשבון ניסיון (בדיקות)</span></label>'
      + '<div style="display:flex; gap:8px; flex-wrap:wrap;">'
      + '<button type="button" class="add-btn" id="rvTokenSave"' + (ui.busy ? ' disabled' : '') + '>💾 שמור מפתח</button>'
      + '<button type="button" class="add-btn" id="rvTokenTestBtn"' + (ui.busy || !(s && s.rivhit) ? ' disabled' : '') + '>🔄 בדוק חיבור</button>'
      + ((s && s.rivhit && s.rivhitSource === 'app') ? '<button type="button" class="today-btn" id="rvTokenClear"' + (ui.busy ? ' disabled' : '') + '>🗑️ מחק מפתח</button>' : '')
      + '</div>'
      + (ui.msg ? '<p style="font-size:12.5px; margin:10px 0 0; color:' + (ui.msgColor || 'var(--text)') + ';">' + ui.msg + '</p>' : '')
      + '<p style="font-size:11px; color:var(--text-dim); margin:10px 0 0;">🔒 המפתח נשמר מוצפן בשרת ולא מוצג שוב באפליקציה. אחרי שמירה השדה מתרוקן.</p>'
      + '</div></div>';
  }

  function bind(root){
    var save = root.querySelector('#rvTokenSave'), test = root.querySelector('#rvTokenTestBtn'), clr = root.querySelector('#rvTokenClear');
    if(save) save.onclick = async function(){
      var v = (root.querySelector('#rvTokenInput').value || '').trim();
      if(!v){ ui.msg = 'הדבק קודם את המפתח בשדה'; ui.msgColor = 'var(--bad,#d9534f)'; refresh(); return; }
      ui.busy = true; ui.msg = '⏳ שומר…'; ui.msgColor = ''; refresh();
      try{
        await api({ action: 'set_token', value: v, test: !!root.querySelector('#rvTokenTest').checked });
        ui.status = await api({ action: 'status' });
        ui.msg = '✅ המפתח נשמר. בודק חיבור…'; ui.busy = false; refresh();
        await runTest();
      }catch(e){ ui.busy = false; ui.msg = '⚠️ ' + esc(e.message); ui.msgColor = 'var(--bad,#d9534f)'; refresh(); }
    };
    if(test) test.onclick = runTest;
    if(clr) clr.onclick = async function(){
      if(!window.confirm('למחוק את מפתח רווחית? הפקת חשבוניות תפסיק לעבוד עד שיוזן מפתח חדש.')) return;
      ui.busy = true; refresh();
      try{
        var mode = ui.status && ui.status.rivhitMode;
        await api({ action: 'clear_token', test: mode === 'test' });
        ui.status = await api({ action: 'status' });
        ui.msg = '🗑️ המפתח נמחק.'; ui.msgColor = '';
      }catch(e){ ui.msg = '⚠️ ' + esc(e.message); ui.msgColor = 'var(--bad,#d9534f)'; }
      ui.busy = false; refresh();
    };
  }

  async function runTest(){
    ui.busy = true; ui.msg = '⏳ בודק מול רווחית…'; ui.msgColor = ''; refresh();
    try{
      var d = await api({ action: 'test' });
      var name = function(id){ var t = (d.types || []).find(function(x){ return x.id === id; }); return t ? t.name + ' (' + id + ')' : String(id); };
      ui.msg = '✅ מחובר לרווחית. זוהו: "' + esc(name(d.quoteType)) + '" ו-"' + esc(name(d.invoiceType)) + '".';
      ui.msgColor = 'var(--ok,#2e9d57)';
    }catch(e){ ui.msg = '🔴 ' + esc(e.message); ui.msgColor = 'var(--bad,#d9534f)'; }
    ui.busy = false; refresh();
  }

  function refresh(){
    var card = document.getElementById('rvSettingsCard');
    if(!card) return;
    var holder = document.createElement('div'); holder.innerHTML = cardHtml();
    var sub = card.previousElementSibling;
    var newCard = holder.querySelector('#rvSettingsCard');
    card.parentNode.replaceChild(newCard, card);
    bind(newCard);
    void sub;
  }

  function apply(){
    try{
      var subs = document.querySelectorAll('.subhead');
      for(var i = 0; i < subs.length; i++){
        var sh = subs[i];
        if(sh.textContent.indexOf('אינטגרציה עם חשבונית ירוקה') === -1) continue;
        var card = sh.nextElementSibling;
        var holder = document.createElement('div'); holder.innerHTML = cardHtml();
        var parent = sh.parentNode;
        parent.insertBefore(holder.firstChild, sh); // subhead חדש
        var newCard = holder.firstChild; parent.insertBefore(newCard, sh);
        if(card && card.querySelector && card.querySelector('#btnTestGreenInvoiceConnection')) parent.removeChild(card);
        parent.removeChild(sh);
        bind(newCard);
        if(!ui.status && !ui.loading){
          ui.loading = true;
          api({ action: 'status' }).then(function(s){ ui.status = s; ui.loading = false; refresh(); }, function(e){ ui.loading = false; ui.msg = '⚠️ ' + esc(e.message); ui.msgColor = 'var(--bad,#d9534f)'; refresh(); });
        }
        break;
      }
    }catch(e){ console.error('hotfix-rvset', e); }
  }

  if(typeof render === 'function'){
    var origRender = render;
    render = function(){ var r = origRender.apply(this, arguments); apply(); return r; };
  }
  if(document.readyState !== 'loading') apply(); else document.addEventListener('DOMContentLoaded', apply);
})();
