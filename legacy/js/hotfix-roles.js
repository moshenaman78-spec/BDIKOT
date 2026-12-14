/* hotfix-roles.js (2.2.555, עדכון 2.2.556: לא חוסם מסך שחזור/החלפת סיסמה) — סיווג משתמשים וכניסה למערכת.
 * ההרשאות עצמן נאכפות בשרת (Supabase RLS): מנהל/משרד רואים הכול, בודק רואה רק את הדוחות שלו
 * ואת הלקוחות שיש לו דוח אצלם / שבחר מ-Fireberry. כאן רק:
 *  1. מסך חסימה למשתמש בלי תפקיד / לא פעיל / שהמנוי שלו הסתיים.
 *  2. בחירת לקוח מ-Fireberry אצל בודק: מוצא את הלקוח הקיים בענן (בלי כפילות) ופותח לו גישה.
 *  3. פאנל ניהול משתמשים: תפקיד "משרד", עריכת סטטוס ותאריך סיום מנוי.
 */
(function(){
  var ROLE_LABEL = { admin: 'מנהל', office: 'משרד', inspector: 'בודק', employee: 'עובד', viewer: 'צפייה בלבד' };
  try { ADMIN_ROLE_LABELS.admin = 'מנהל'; } catch(e){}
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function todayIL(){ try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); } catch(e){ return new Date().toISOString().slice(0,10); } }
  function fmt(d){ if(!d) return ''; var p = String(d).slice(0,10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : d; }

  // ---------- 1. מסך חסימה ----------
  function blockReason(p){
    if(!p) return { title: 'החשבון ממתין לאישור', text: 'החשבון שלך עוד לא קיבל הרשאה במערכת. פנה למשרד כדי שיפתחו לך גישה.' };
    if(p.is_super_admin) return null;
    if(p.status && p.status !== 'active') return { title: 'החשבון לא פעיל', text: 'הגישה שלך למערכת הושבתה. לפרטים פנה למשרד.' };
    if(p.subscription_end && String(p.subscription_end).slice(0,10) < todayIL()) return { title: 'המנוי הסתיים', text: 'המנוי שלך הסתיים ב-' + fmt(p.subscription_end) + '. לחידוש פנה למשרד.' };
    return null;
  }
  function inPasswordFlow(){
    try { if(typeof passwordRecoveryMode !== 'undefined' && passwordRecoveryMode) return true; } catch(e){}
    try { if(typeof cloudCurrentUser !== 'undefined' && cloudCurrentUser && cloudCurrentUser.mustChangePassword) return true; } catch(e){}
    return false;
  }
  function showBlock(r, email){
    var old = document.getElementById('shkBlock'); if(old) old.remove();
    // שחזור סיסמה / החלפת סיסמה זמנית — מאפשרים להשלים גם למשתמש חסום (מסך החסימה יופיע אחרי)
    if(!r || inPasswordFlow()) return;
    var d = document.createElement('div');
    d.id = 'shkBlock'; d.setAttribute('dir', 'rtl');
    d.style.cssText = 'position:fixed;inset:0;z-index:100001;background:var(--bg,#EEF2F6);display:flex;align-items:center;justify-content:center;padding:16px;';
    d.innerHTML = '<div style="background:var(--panel,#fff);border:1px solid var(--line,#D5DFEA);border-top:4px solid var(--amber,#1760A8);border-radius:var(--radius,14px);max-width:420px;width:100%;padding:24px 20px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.12)">' +
      '<div style="font-size:40px;line-height:1">🔒</div>' +
      '<h2 style="margin:10px 0 6px;color:var(--text,#16212E);font-size:20px">' + esc(r.title) + '</h2>' +
      '<p style="margin:0 0 6px;color:var(--text,#16212E);font-size:15px;line-height:1.6">' + esc(r.text) + '</p>' +
      (email ? '<p style="margin:0 0 16px;color:var(--text-dim,#5b6b7f);font-size:13px">' + esc(email) + '</p>' : '') +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
      '<button type="button" id="shkBlockRetry" style="background:none;border:1px solid var(--amber,#1760A8);color:var(--amber,#1760A8);border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer">בדוק שוב</button>' +
      '<button type="button" id="shkBlockOut" style="background:var(--amber,#1760A8);border:0;color:#fff;border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer">התנתק</button></div></div>';
    document.body.appendChild(d);
    document.getElementById('shkBlockOut').onclick = async function(){ try { await logoutUser(); } catch(e){} window.location.href = window.location.pathname + '?_r=' + Date.now(); };
    document.getElementById('shkBlockRetry').onclick = function(){ window.location.href = window.location.pathname + '?_r=' + Date.now(); };
  }

  async function loadOwnProfile(uid){
    var res = await supabaseClient.from('user_profiles').select('role, status, subscription_end, is_super_admin, job_title').eq('user_id', uid).maybeSingle();
    if(res.error && /job_title/.test(res.error.message || '')) res = await supabaseClient.from('user_profiles').select('role, status, subscription_end, is_super_admin').eq('user_id', uid).maybeSingle();
    if(res.error) throw res.error;
    return res.data || null;
  }

  if(typeof refreshCloudUserFromSession === 'function'){
    var origRefresh = refreshCloudUserFromSession;
    refreshCloudUserFromSession = async function(session){
      var out = await origRefresh.apply(this, arguments);
      try {
        if(session && session.user && supabaseClient){
          var p = await loadOwnProfile(session.user.id);
          var r = blockReason(p);
          window.__shkBlocked = r;
          if(cloudCurrentUser){
            cloudCurrentUser.jobTitle = (p && p.job_title) || '';
            if(!p) cloudCurrentUser.role = 'viewer';
          }
          var show = function(){ showBlock(r, session.user.email); };
          if(document.body) show(); else document.addEventListener('DOMContentLoaded', show);
        } else { window.__shkBlocked = null; showBlock(null); }
      } catch(e){ /* בלי רשת — לא נועלים (השרת ממילא לא יחזיר נתונים למשתמש חסום) */ }
      return out;
    };
  }

  // ---------- 2. לקוח מ-Fireberry אצל בודק ----------
  if(typeof findCloudClientByFireberryId === 'function'){
    var origFind = findCloudClientByFireberryId;
    findCloudClientByFireberryId = async function(fid){
      var found = await origFind.apply(this, arguments);
      if(found || !fid || !supabaseClient) return found;
      try {
        var res = await supabaseClient.rpc('claim_client_by_fireberry', { p_fireberry_id: String(fid) });
        if(!res.error && Array.isArray(res.data) && res.data.length) return res.data[0];
      } catch(e){}
      return found;
    };
  }

  // ---------- 3. פאנל ניהול משתמשים ----------
  var titles = null, titlesLoading = false;
  async function loadTitles(){
    if(titlesLoading) return; titlesLoading = true;
    try {
      var res = await supabaseClient.from('user_profiles').select('user_id, job_title, role, status, subscription_end');
      if(!res.error && res.data){ titles = {}; res.data.forEach(function(r){ titles[r.user_id] = r; }); enhance(); }
    } catch(e){} finally { titlesLoading = false; }
  }
  function uiRole(u){ var t = titles && titles[u.user_id]; if(!t) return u.role; return (t.role === 'admin' && t.job_title === 'משרד') ? 'office' : t.role; }
  function hasProfile(uid){ return !!(titles && titles[uid]); }

  async function saveProfile(uid, patch, okMsg){
    try {
      var res;
      if(hasProfile(uid)) res = await supabaseClient.from('user_profiles').update(patch).eq('user_id', uid).select('user_id');
      else res = await supabaseClient.from('user_profiles').insert(Object.assign({ user_id: uid, name: '', status: 'active', role: 'viewer' }, patch)).select('user_id');
      if(res.error) throw res.error;
      if(!res.data || !res.data.length) throw new Error('אין הרשאה (רק Super Admin יכול לשנות משתמשים)');
      if(typeof showToast === 'function') showToast(okMsg || 'עודכן');
      var u = (adminUsersList || []).find(function(x){ return x.user_id === uid; });
      if(u){ ['role','status','subscription_end'].forEach(function(k){ if(k in patch) u[k] = patch[k]; }); }
      titles = null; await loadTitles(); render();
    } catch(e){ if(typeof showToast === 'function') showToast('שגיאה בעדכון משתמש: ' + (e && e.message ? e.message : e), 5000); render(); }
  }

  // תפקיד: עוקף את השמירה המקורית (שנכשלת בשקט למשתמש בלי פרופיל ולא מכירה "משרד")
  document.addEventListener('change', function(ev){
    var sel = ev.target;
    if(!sel || !sel.matches) return;
    if(sel.matches('[data-adminroleuser]')){
      ev.stopPropagation(); ev.stopImmediatePropagation();
      var uid = sel.getAttribute('data-adminroleuser'), v = sel.value;
      saveProfile(uid, v === 'office' ? { role: 'admin', job_title: 'משרד' } : { role: v, job_title: '' }, 'התפקיד עודכן: ' + (ROLE_LABEL[v] || v));
    } else if(sel.matches('[data-shkstatus]')){
      saveProfile(sel.getAttribute('data-shkstatus'), { status: sel.value }, 'הסטטוס עודכן');
    } else if(sel.matches('[data-shksub]')){
      saveProfile(sel.getAttribute('data-shksub'), { subscription_end: sel.value || null }, sel.value ? 'המנוי עודכן עד ' + fmt(sel.value) : 'המנוי ללא הגבלה');
    }
  }, true);
  document.addEventListener('click', function(ev){
    var b = ev.target && ev.target.closest && ev.target.closest('[data-shksubclear]');
    if(b){ ev.preventDefault(); saveProfile(b.getAttribute('data-shksubclear'), { subscription_end: null }, 'המנוי ללא הגבלה'); }
  }, true);

  function enhance(){
    var sels = document.querySelectorAll('select[data-adminroleuser]');
    if(!sels.length || typeof adminUsersList === 'undefined' || !adminUsersList) return;
    if(!titles){ loadTitles(); }
    var table = sels[0].closest('table');
    if(table && !table.__shkHead){
      table.__shkHead = true;
      var ths = table.querySelectorAll('thead th');
      if(ths[4]) ths[4].textContent = 'מנוי עד';
      if(ths[5]) ths[5].textContent = 'סטטוס';
      var th = document.createElement('th'); th.textContent = 'גישה'; if(ths[5]) ths[5].after(th);
    }
    sels.forEach(function(sel){
      var uid = sel.getAttribute('data-adminroleuser');
      var u = adminUsersList.find(function(x){ return x.user_id === uid; });
      if(!u) return;
      if(!sel.querySelector('option[value="office"]')){
        var o = document.createElement('option'); o.value = 'office'; o.textContent = 'משרד';
        var adminOpt = sel.querySelector('option[value="admin"]'); if(adminOpt){ adminOpt.textContent = 'מנהל'; adminOpt.after(o); } else sel.appendChild(o);
      }
      if(titles){
        if(!hasProfile(uid)){
          if(!sel.querySelector('option[value=""]')){ var n = document.createElement('option'); n.value = ''; n.textContent = '— בלי תפקיד —'; n.disabled = true; sel.insertBefore(n, sel.firstChild); }
          sel.value = '';
        } else sel.value = uiRole(u);
      }
      var tr = sel.closest('tr'); if(!tr || tr.__shk === (titles ? 2 : 1)) return;
      var tds = tr.children, self = (typeof cloudCurrentUser !== 'undefined' && cloudCurrentUser && cloudCurrentUser.id === uid);
      var t = titles && titles[uid];
      var subEnd = t ? t.subscription_end : u.subscription_end, status = t ? t.status : (u.status || 'active');
      if(tds[4]) tds[4].innerHTML = self ? esc(subEnd ? fmt(subEnd) : 'ללא הגבלה') :
        '<input type="date" data-shksub="' + esc(uid) + '" value="' + esc(subEnd ? String(subEnd).slice(0,10) : '') + '" style="max-width:150px"' + (t ? '' : ' disabled') + '>' +
        (subEnd ? ' <button type="button" data-shksubclear="' + esc(uid) + '" title="ללא הגבלה" style="border:1px solid var(--line);background:var(--panel);border-radius:6px;cursor:pointer;padding:2px 6px">∞</button>' : '');
      if(tds[5]) tds[5].innerHTML = self ? esc(status === 'active' ? 'פעיל' : status) :
        '<select data-shkstatus="' + esc(uid) + '"' + (t ? '' : ' disabled') + '><option value="active"' + (status === 'active' ? ' selected' : '') + '>פעיל</option><option value="inactive"' + (status !== 'active' ? ' selected' : '') + '>לא פעיל</option></select>';
      var r = blockReason(t ? Object.assign({ is_super_admin: u.is_super_admin }, t) : null);
      var cell = tr.querySelector('td[data-shkaccess]');
      if(!cell){ cell = document.createElement('td'); cell.setAttribute('data-shkaccess', '1'); if(tds[5]) tds[5].after(cell); }
      cell.innerHTML = r ? '<span style="color:var(--bad,#c62828);font-weight:700">🔒 ' + esc(r.title) + '</span>' : '<span style="color:var(--ok,#2e7d32);font-weight:700">✓ נכנס</span>';
      tr.__shk = titles ? 2 : 1;
    });
    var note = table && table.parentElement && table.parentElement.nextElementSibling;
    if(note && note.tagName === 'P' && !note.__shk){
      note.__shk = true;
      note.textContent = 'מנהל ומשרד: גישה לכל הדוחות, הלקוחות והחשבוניות. בודק: רק הדוחות שלו והלקוחות שלו; מפיק חשבונית בלי לראות סכום. משתמש לא פעיל או שהמנוי שלו הסתיים לא יכול להיכנס.';
    }
  }

  if(typeof render === 'function'){
    var origRender = render;
    render = function(){
      var out = origRender.apply(this, arguments);
      try { enhance(); } catch(e){}
      try { if(inPasswordFlow()){ var ob = document.getElementById('shkBlock'); if(ob) ob.remove(); } else if(window.__shkBlocked && !document.getElementById('shkBlock') && typeof cloudCurrentUser !== 'undefined' && cloudCurrentUser) showBlock(window.__shkBlocked, cloudCurrentUser.email); } catch(e){}
      return out;
    };
  }
  // רשימת המשתמשים נטענת מחדש — מרעננים גם את התפקידים/מנויים
  document.addEventListener('click', function(ev){ if(ev.target && ev.target.id === 'btnLoadUsersList'){ titles = null; setTimeout(loadTitles, 600); } }, true);
})();
