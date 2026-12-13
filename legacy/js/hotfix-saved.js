/* תוספת 13.12.2026 — "📂 דוחות שמורים" בכל דוח (כמו "טיוטות שמורות" ב-VLF):
   כפתור ירוק בראש הדוח שפותח חלון עם כל הדוחות השמורים מאותו סוג דוח בלבד —
   לא לפי פרויקט ולא לפי לקוח, רק לפי תאריך (החדש למעלה, עם כותרת לכל יום).
   בחלון: רענן, סנכרן, חיפוש, ולכל דוח: טען / תצוגה מקדימה / מחק (מחיקה = סל מחזור הקיים, לא מחיקה פיזית).
   דוחות שעברו לארכיון אוטומטי (מגבלת 5 טיוטות) מוצגים גם הם — שום דוח לא "נעלם". */
(function(){
  if(typeof render !== 'function') return;
  var cache = {}, open = false, query = '', selected = {}, loading = false, lastErr = '';

  function code(){ try { return getPrimaryReportTypeCode(); } catch(e){ try { return getReportType(); } catch(e2){ return ''; } } }
  function typeName(){ try { return (typeof getTypeDisplayLabel === 'function' ? getTypeDisplayLabel(state.settings.formTypeName) : state.settings.formTypeName) || 'דוח'; } catch(e){ return 'דוח'; } }
  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function dayKey(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function heDate(d){ return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  var DAYS = ['יום א׳','יום ב׳','יום ג׳','יום ד׳','יום ה׳','יום ו׳','שבת'];
  function parseD(s){
    if(!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if(m) return new Date(+m[1], +m[2] - 1, +m[3], 12);
    m = String(s).match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
    if(m) return new Date(+m[3], +m[2] - 1, +m[1], 12);
    var d = new Date(s); return isNaN(d) ? null : d;
  }

  async function fetchList(force){
    var c = code(); if(!c) return [];
    if(cache[c] && !force) return cache[c];
    loading = true; lastErr = ''; paint();
    var items = [];
    try {
      if(typeof supabaseClient !== 'undefined' && supabaseClient && typeof cloudCurrentUser !== 'undefined' && cloudCurrentUser){
        var res = await supabaseClient.from('reports')
          .select('id, report_number, report_title, status, inspection_date, updated_at, created_at, site:report_data->meta->>siteName, addr:report_data->meta->>address, client:report_data->meta->>client, mdate:report_data->meta->>date, clients(name)')
          .eq('report_type', c).is('deleted_at', null).order('updated_at', { ascending: false }).limit(1000);
        if(res.error) lastErr = res.error.message;
        (res.data || []).forEach(function(r){
          items.push({ src: 'cloud', id: r.id, number: r.report_number || '', title: r.site || r.report_title || '', addr: r.addr || '',
            client: r.client || (r.clients && r.clients.name) || '', date: parseD(r.mdate) || parseD(r.inspection_date) || new Date(r.updated_at),
            updated: new Date(r.updated_at), status: r.status });
        });
      }
    } catch(e){ lastErr = (e && e.message) || String(e); }
    try {
      var inCloud = {}; items.forEach(function(i){ inCloud[i.id] = 1; });
      (typeof draftsIndex !== 'undefined' ? draftsIndex : []).forEach(function(d){
        if((d.reportType || '') !== c) return;
        if(d.cloudReportId && inCloud[d.cloudReportId]) return;
        var t = new Date(d.timestamp);
        items.push({ src: 'local', id: d.slot, number: d.reportNumber || '', title: d.siteName || '', addr: d.address || '', client: d.client || '', date: t, updated: t, status: 'local' });
      });
    } catch(e){}
    items.sort(function(a, b){ return (b.date - a.date) || (b.updated - a.updated); });
    cache[c] = items; loading = false;
    paint(); banner();
    return items;
  }

  async function saveCurrentFirst(){
    try { if(typeof isCloudIdentityLocked === 'function' && isCloudIdentityLocked() && typeof saveReportToCloud === 'function') await saveReportToCloud(); } catch(e){}
  }
  async function load(it, thenPreview){
    await saveCurrentFirst();
    close();
    var ok = it.src === 'cloud' ? await loadCloudDraft(it.id) : (await loadDraft(it.id), true);
    if(ok !== false && thenPreview && typeof openPreviewModal === 'function') setTimeout(function(){ openPreviewModal(); }, 350);
  }
  async function remove(list){
    var cloudItems = list.filter(function(i){ return i.src === 'cloud'; });
    if(!cloudItems.length){ showToast('אפשר להעביר לסל רק דוחות שנשמרו בענן'); return; }
    var msg = cloudItems.length === 1 ? 'להעביר את הדוח "' + (cloudItems[0].title || cloudItems[0].number || 'ללא שם') + '" לסל המחזור?' : 'להעביר ' + cloudItems.length + ' דוחות לסל המחזור?';
    if(!confirm(msg + '\nאפשר לשחזר מסל המחזור.')) return;
    for(var k = 0; k < cloudItems.length; k++){ await deleteCloudDraft(cloudItems[k].id); }
    selected = {};
    await fetchList(true);
  }

  function close(){ open = false; var m = document.getElementById('svdModal'); if(m) m.remove(); }
  function openModal(){ open = true; query = ''; selected = {}; paint(); fetchList(true); }

  var BTN = 'border-radius:10px; font-weight:700; font-size:14px; padding:10px 8px; cursor:pointer; flex:1; min-height:44px;';
  var FILL = 'background:var(--amber); color:#fff; border:1px solid var(--amber);';
  var OUT = 'background:var(--rd-btn-bg, var(--panel)); color:var(--rd-btn-text, var(--text)); border:1px solid var(--rd-btn-line, var(--line));';
  var DEL = 'background:var(--rd-btn-bg, var(--panel)); color:var(--bad); border:1px solid var(--bad);';
  function paint(){
    if(!open) return;
    var m = document.getElementById('svdModal');
    if(!m){
      m = document.createElement('div'); m.id = 'svdModal';
      m.style.cssText = 'position:fixed; inset:0; z-index:9999; background:rgba(20,30,45,.55); display:flex; align-items:center; justify-content:center; padding:12px;';
      m.addEventListener('click', function(e){ if(e.target === m) close(); });
      document.body.appendChild(m);
    }
    var items = cache[code()] || [];
    var q = query.trim().toLowerCase();
    var shown = !q ? items : items.filter(function(i){ return [i.title, i.client, i.number, i.addr].join(' ').toLowerCase().indexOf(q) > -1; });
    var nCloud = items.filter(function(i){ return i.src === 'cloud'; }).length, nLocal = items.length - nCloud;
    var nSel = Object.keys(selected).length;
    var html = '<div dir="rtl" style="background:var(--panel, #fff); color:var(--text, #16212E); width:100%; max-width:640px; max-height:92vh; border-radius:16px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 60px rgba(0,0,0,.35);">'
      + '<div style="display:flex; align-items:center; justify-content:space-between; padding:14px 16px; border-bottom:1px solid var(--line, #e3e8ee); background:var(--navy, #0F2E4D); color:#fff;"><div style="font-weight:800; font-size:17px;">📂 דוחות שמורים — ' + esc(typeName()) + '</div>'
      + '<button type="button" data-a="x" style="background:transparent; color:#fff; border:1px solid rgba(255,255,255,.5); border-radius:50%; width:34px; height:34px; font-size:16px; font-weight:900;">✕</button></div>'
      + '<div style="display:flex; gap:8px; padding:12px 16px 6px;"><button type="button" data-a="refresh" style="' + BTN + OUT + '">🔄 רענן</button><button type="button" data-a="sync" style="' + BTN + FILL + '">☁️ סנכרן</button></div>'
      + '<div style="padding:6px 16px 10px; border-bottom:1px solid var(--line, #e3e8ee);"><input type="search" data-a="q" value="' + esc(query) + '" placeholder="חיפוש: שם, לקוח, מספר דוח, מיקום..." style="width:100%; padding:11px 14px; border-radius:10px; border:1px solid var(--line, #d5dde5); font-size:15px; background:var(--panel2, var(--panel)); color:inherit;"></div>'
      + (nSel ? '<div style="display:flex; gap:8px; justify-content:center; padding:8px 16px; background:var(--bad-bg, rgba(180,35,24,.08));"><button type="button" data-a="bulkdel" style="background:var(--bad); color:#fff; border:0; border-radius:8px; padding:7px 14px; font-weight:800;">🗑 מחק ' + nSel + (nSel === 1 ? ' דוח' : ' דוחות') + '</button><button type="button" data-a="unsel" style="background:var(--rd-btn-bg, var(--panel)); color:var(--rd-btn-text, var(--text)); border:1px solid var(--rd-btn-line, var(--line)); border-radius:8px; padding:7px 14px; font-weight:800;">בטל בחירה</button></div>' : '')
      + '<div data-a="list" style="overflow:auto; padding:10px 14px; flex:1;">';
    if(loading && !items.length) html += '<div style="text-align:center; padding:30px; color:var(--text-dim, #6b7a8a);">🔄 טוען דוחות...</div>';
    else if(!shown.length) html += '<div style="text-align:center; padding:30px; color:var(--text-dim, #6b7a8a);">' + (lastErr ? '⚠️ ' + esc(lastErr) : (q ? 'לא נמצאו דוחות לחיפוש הזה' : 'אין עדיין דוחות שמורים מסוג זה')) + '</div>';
    var lastDay = '';
    shown.forEach(function(it, idx){
      var dk = dayKey(it.date);
      if(dk !== lastDay){ lastDay = dk; html += '<div style="font-weight:900; font-size:14px; color:var(--amber); margin:12px 4px 8px; display:flex; align-items:center; gap:8px;">📅 ' + DAYS[it.date.getDay()] + ', ' + heDate(it.date) + '<span style="flex:1; height:1px; background:var(--line, #d5dde5);"></span></div>'; }
      var key = it.src + ':' + it.id, sel = !!selected[key];
      var badge = it.src === 'local' ? '<span style="background:var(--rd-pending-bg, #FFFBEB); color:var(--text-dim); border:1px solid var(--rd-pending-line, #F0DFA6); border-radius:20px; padding:3px 10px; font-size:12px; font-weight:800;">💾 מקומי</span>'
        : (it.status === 'archived' ? '<span style="background:var(--na-bg, #E3E8EF); color:var(--na, #475569); border-radius:20px; padding:3px 10px; font-size:12px; font-weight:800;">📦 ארכיון</span>' : '<span style="background:var(--rd-sub-bg, #EEF4FA); color:var(--rd-sub-text, #0F2E4D); border:1px solid var(--rd-sub-line, #D8E5F2); border-radius:20px; padding:3px 10px; font-size:12px; font-weight:800;">☁️ ענן</span>');
      var t = it.updated, time = pad(t.getHours()) + ':' + pad(t.getMinutes());
      html += '<div style="border:1.5px solid ' + (sel ? 'var(--amber)' : 'var(--rd-row-line, var(--line))') + '; background:' + (sel ? 'var(--rd-sub-bg, var(--panel2))' : 'var(--rd-row-bg, var(--panel))') + '; border-radius:14px; padding:12px 14px; margin-bottom:10px;">'
        + '<div style="display:flex; align-items:center; gap:10px;"><input type="checkbox" data-sel="' + idx + '" ' + (sel ? 'checked' : '') + ' ' + (it.src === 'cloud' ? '' : 'disabled') + ' style="width:22px; height:22px; flex:none;">'
        + '<div style="font-weight:900; font-size:16px; flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + esc(it.title || 'ללא שם') + '</div>' + badge + '</div>'
        + '<div style="display:flex; flex-wrap:wrap; gap:6px 16px; font-size:13px; color:var(--text-dim, #5f6b7a); margin:8px 0 10px;">'
        + (it.number ? '<span>📋 דוח: ' + esc(it.number) + '</span>' : '') + (it.client ? '<span>👤 ' + esc(it.client) + '</span>' : '') + (it.addr ? '<span>📍 ' + esc(it.addr) + '</span>' : '')
        + '<span>📅 ' + heDate(it.date) + '</span><span>🕒 ' + time + '</span></div>'
        + '<div style="display:flex; gap:8px;"><button type="button" data-load="' + idx + '" style="' + BTN + FILL + '">📂 טען</button><button type="button" data-prev="' + idx + '" style="' + BTN + OUT + '">👁 תצוגה מקדימה</button>'
        + (it.src === 'cloud' ? '<button type="button" data-del="' + idx + '" style="' + BTN + DEL + '">🗑 מחק</button>' : '') + '</div></div>';
    });
    html += '</div><div style="padding:10px 16px; border-top:1px solid var(--line, #e3e8ee); font-size:13px; color:var(--text-dim, #5f6b7a); text-align:center;">סה״כ: ' + items.length + ' דוחות | ☁️ בענן: ' + nCloud + ' | 💾 מקומיים: ' + nLocal + (q ? ' | מוצגים: ' + shown.length : '') + '</div></div>';
    var hadFocus = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-a') === 'q';
    var scroll = (m.querySelector('[data-a=list]') || {}).scrollTop || 0;
    m.innerHTML = html;
    var listEl = m.querySelector('[data-a=list]'); if(listEl) listEl.scrollTop = scroll;
    var qi = m.querySelector('[data-a=q]');
    if(hadFocus){ qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
    qi.addEventListener('input', function(){ query = qi.value; paint(); });
    m.querySelector('[data-a=x]').addEventListener('click', close);
    m.querySelector('[data-a=refresh]').addEventListener('click', function(){ fetchList(true); });
    m.querySelector('[data-a=sync]').addEventListener('click', async function(){
      try { if(typeof syncPendingReports === 'function') await syncPendingReports(); if(typeof saveReportToCloud === 'function' && typeof isCloudIdentityLocked === 'function' && isCloudIdentityLocked()) await saveReportToCloud(); } catch(e){}
      await fetchList(true); showToast('✅ הסנכרון הסתיים');
    });
    var bd = m.querySelector('[data-a=bulkdel]'); if(bd) bd.addEventListener('click', function(){ remove(shown.filter(function(i){ return selected[i.src + ':' + i.id]; })); });
    var us = m.querySelector('[data-a=unsel]'); if(us) us.addEventListener('click', function(){ selected = {}; paint(); });
    Array.prototype.forEach.call(m.querySelectorAll('[data-sel]'), function(cb){ cb.addEventListener('change', function(){ var it = shown[+cb.getAttribute('data-sel')], k = it.src + ':' + it.id; if(cb.checked) selected[k] = 1; else delete selected[k]; paint(); }); });
    Array.prototype.forEach.call(m.querySelectorAll('[data-load]'), function(b){ b.addEventListener('click', function(){ load(shown[+b.getAttribute('data-load')], false); }); });
    Array.prototype.forEach.call(m.querySelectorAll('[data-prev]'), function(b){ b.addEventListener('click', function(){ load(shown[+b.getAttribute('data-prev')], true); }); });
    Array.prototype.forEach.call(m.querySelectorAll('[data-del]'), function(b){ b.addEventListener('click', function(){ remove([shown[+b.getAttribute('data-del')]]); }); });
  }

  function banner(){
    try {
      if(typeof activeTab !== 'undefined' && activeTab !== 'inspection') return;
      var meta = document.querySelector('.card[data-key="meta"]'); if(!meta) return;
      var b = document.getElementById('svdBanner');
      var n = (cache[code()] || null);
      var label = '📂 דוחות שמורים' + (n ? ' (' + n.length + ')' : '');
      if(b && b.nextElementSibling === meta){ var btn = b.querySelector('button'); if(btn.textContent !== label) btn.textContent = label; b.querySelector('.svd-t').textContent = typeName(); return; }
      if(b) b.remove();
      b = document.createElement('div'); b.id = 'svdBanner';
      b.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; background:var(--panel, #fff); border:1px solid var(--line, #e3e8ee); border-radius:var(--radius, 14px); padding:12px 16px; margin:0 0 14px;';
      b.innerHTML = '<div class="svd-t" style="font-weight:900; font-size:16px;">' + esc(typeName()) + '</div><button type="button" style="background:var(--amber); color:#fff; border:0; border-radius:10px; padding:10px 18px; font-weight:700; font-size:14px; cursor:pointer; min-height:44px;">' + esc(label) + '</button>';
      b.querySelector('button').addEventListener('click', openModal);
      meta.parentNode.insertBefore(b, meta);
    } catch(e){ console.error('saved banner', e); }
  }
  var lastCode = null;
  var orig = render;
  render = function(){
    var r = orig.apply(this, arguments);
    var c = code(); if(c !== lastCode){ lastCode = c; }
    banner();
    return r;
  };
  window.openSavedReportsModal = openModal;
  setTimeout(banner, 0);
})();
