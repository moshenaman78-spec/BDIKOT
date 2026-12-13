/* תוספת 12.12.2026 — "דוח + חשבונית (רווחית)": הפקת חשבונית מס מהצעת מחיר ברווחית ושליחה יחד עם הדוח.
   הכול עובר דרך השרת (rivhit-invoice) שבודק מי המשתמש:
   • אתה והמשרד: רואים סכומים ופריטים, ושולחים בוואטסאפ / מייל / Fireberry לבחירה.
   • בודק: לא רואה סכום ולא מקבל את קובץ החשבונית — השרת שולח ללקוח מייל (דוח + חשבונית) ושומר ב-Fireberry.
   כל עוד מפתח רווחית / המייל לא הוגדרו בשרת — החלון מסביר מה חסר ולא מפיק כלום. */
(function(){
  var box = null, st = null, busy = false, pendingShare = null;

  function fnUrl(){ return state.settings.supabaseUrl + '/functions/v1/rivhit-invoice'; }
  async function api(body){
    var token = await getFireberrySessionToken();
    if(!token) throw new Error('צריך להיות מחובר לענן');
    var r = await fetch(fnUrl(), { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    var d = await r.json().catch(function(){ return {}; });
    if(!r.ok || d.error) throw new Error(d.error || ('שגיאה ' + r.status));
    return d;
  }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n){ try{ return Number(n).toLocaleString('he-IL', { style: 'currency', currency: 'ILS' }); }catch(e){ return n; } }
  function quoteFromMeeting(){
    var s = (state.meta.fireberryMeetingSubject || '') + ' ' + (state.meta.fireberryMeetingDescription || '');
    var m = s.match(/(?:הצעת\s*מחיר|הצעה|הצ["״׳']?מ|quote)\D{0,8}(\d{3,8})/i);
    return m ? m[1] : '';
  }
  function b64(file){ return file.arrayBuffer().then(function(buf){ var bytes = new Uint8Array(buf), bin = ''; for(var i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(bin); }); }
  function fileFromB64(b, name){ var bin = atob(b), u = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], name, { type: 'application/pdf' }); }

  function ensureBox(){
    if(box) return box;
    box = document.createElement('div');
    box.id = 'rivhitInvoiceModal';
    box.style.cssText = 'position:fixed; inset:0; background:rgba(10,20,40,.55); z-index:100000; display:none; align-items:center; justify-content:center; padding:12px;';
    box.innerHTML = '<div style="background:#fff; color:#123; width:100%; max-width:560px; max-height:92vh; overflow:auto; border-radius:16px; box-shadow:0 10px 40px rgba(0,0,0,.3); direction:rtl; font-family:inherit;">'
      + '<div style="display:flex; justify-content:space-between; align-items:center; padding:14px 18px; border-bottom:1px solid #e3e8ef; background:#f5f8fc; border-radius:16px 16px 0 0;"><b style="font-size:17px; color:#1d4f91;">🧾 דוח + חשבונית מס (רווחית)</b><button type="button" id="rvClose" style="border:0; background:none; font-size:22px; cursor:pointer;">✕</button></div>'
      + '<div id="rvBody" style="padding:16px 18px; font-size:14px; line-height:1.6;"></div></div>';
    document.body.appendChild(box);
    box.querySelector('#rvClose').addEventListener('click', close);
    box.addEventListener('click', function(e){ if(e.target === box) close(); });
    return box;
  }
  function close(){ if(box) box.style.display = 'none'; pendingShare = null; }
  function body(html){ ensureBox().querySelector('#rvBody').innerHTML = html; }
  function note(text, color){ return '<div style="padding:10px 12px; border-radius:10px; margin:8px 0; background:' + (color || '#fff7e6') + ';">' + text + '</div>'; }
  var BTN = 'style="width:100%; padding:12px; border-radius:10px; border:1px solid #1d4f91; background:#1d4f91; color:#fff; font-weight:700; font-size:15px; cursor:pointer; margin-top:8px;"';
  var BTN2 = 'style="width:100%; padding:10px; border-radius:10px; border:1px dashed #1d4f91; background:#fff; color:#1d4f91; font-weight:700; cursor:pointer; margin-top:8px;"';
  var INP = 'style="width:100%; padding:10px; border-radius:8px; border:1px solid #c9d3e0; font-size:15px; box-sizing:border-box;"';

  async function open(){
    ensureBox().style.display = 'flex';
    body('⏳ בודק חיבור…');
    try{ st = await api({ action: 'status' }); }
    catch(e){ body(note('⚠️ ' + esc(e.message), '#fdecea')); return; }
    render();
  }

  function render(){
    var owner = st.role === 'owner';
    var h = '';
    if(!st.rivhit){
      h += note('🔌 החיבור לרווחית עוד לא הוגדר.<br>אחרי שיוכנס בשרת המפתח <b>RIVHIT_API_TOKEN</b> — החלון הזה יעבוד.');
      body(h + '<button type="button" id="rvX" ' + BTN2 + '>סגור</button>'); box.querySelector('#rvX').onclick = close; return;
    }
    if(st.rivhitMode === 'test') h += note('🧪 מצב בדיקה — מחובר לחשבון הניסיון של רווחית', '#eef6ff');
    if(!owner && !st.mail){
      h += note('📧 שליחת מייל עוד לא הוגדרה בשרת, ולכן אי אפשר להפיק חשבונית מכאן כרגע.<br>אפשר לשלוח את הדוח בלבד בכפתור הירוק.');
      body(h + '<button type="button" id="rvX" ' + BTN2 + '>סגור</button>'); box.querySelector('#rvX').onclick = close; return;
    }
    var qn = state.meta.rivhitQuoteNumber || quoteFromMeeting();
    h += '<label style="font-weight:700;">מספר הצעת מחיר</label><input id="rvQuote" inputmode="numeric" ' + INP + ' value="' + esc(qn) + '" placeholder="למשל 1234">';
    if(qn && !state.meta.rivhitQuoteNumber) h += '<div style="font-size:12px; color:#2e7d32;">✓ נמצא בזימון ב-Fireberry</div>';
    h += '<button type="button" id="rvFind" ' + BTN2 + '>🔎 הצעות מחיר פתוחות של ' + esc(state.meta.client || 'הלקוח') + '</button><div id="rvList"></div><div id="rvPreview"></div>';
    if(owner){
      h += '<div style="margin-top:12px; font-weight:700;">איך לשלוח?</div>'
        + '<label style="display:block; margin:6px 0;"><input type="checkbox" id="rvWa" checked> 📲 וואטסאפ — הדוח והחשבונית יחד</label>'
        + '<label style="display:block; margin:6px 0;"><input type="checkbox" id="rvMail"' + (st.mail ? ' checked' : ' disabled') + '> 📧 מייל ללקוח' + (st.mail ? '' : ' <span style="color:#a15c00;">(המייל עוד לא הוגדר בשרת)</span>') + '</label>'
        + '<input id="rvMailTo" ' + INP + ' placeholder="מייל הלקוח" value="' + esc(state.meta.rivhitEmailTo || state.meta.fireberryContactEmail || '') + '"' + (st.mail ? '' : ' disabled') + '>'
        + '<label style="display:block; margin:6px 0;"><input type="checkbox" id="rvFb"' + (state.meta.fireberryClientId ? ' checked' : ' disabled') + '> 🗂️ שמירה ב-Fireberry (כרטיס לקוח + זימון)' + (state.meta.fireberryClientId ? '' : ' <span style="color:#a15c00;">(הדוח לא מקושר ללקוח)</span>') + '</label>';
    } else {
      h += note('📧 הדוח וחשבונית המס יישלחו ללקוח <b>במייל</b> מכתובת החברה, ויישמרו ב-Fireberry.', '#eef6ff')
        + '<label style="font-weight:700;">מייל הלקוח</label><input id="rvMailTo" ' + INP + ' value="' + esc(state.meta.rivhitEmailTo || state.meta.fireberryContactEmail || '') + '">';
    }
    if(state.meta.rivhitInvoiceNumber) h += note('⚠️ לדוח הזה כבר הופקה חשבונית מס ' + esc(state.meta.rivhitInvoiceNumber) + (state.meta.rivhitInvoiceQuote ? ' (מהצעה ' + esc(state.meta.rivhitInvoiceQuote) + ')' : '') + '. רווחית לא תפיק שוב מאותה הצעה לאותו דוח.');
    h += (owner ? '<button type="button" id="rvCheck" ' + BTN2 + '>🧪 בדיקה בלי הפקה</button>' : '')
      + '<button type="button" id="rvIssue" ' + BTN + '>✅ אשר, הפק חשבונית ושלח</button><div id="rvResult"></div>';
    body(h);
    box.querySelector('#rvFind').onclick = findQuotes;
    if(owner){ box.querySelector('#rvCheck').onclick = function(){ issue(true); }; box.querySelector('#rvQuote').onchange = function(){ if(this.value) preview(this.value); }; if(qn) preview(qn); }
    box.querySelector('#rvIssue').onclick = function(){ issue(false); };
  }

  async function findQuotes(){
    var el = box.querySelector('#rvList'); el.innerHTML = '⏳ מחפש…';
    try{
      var d = await api({ action: 'quotes', clientName: state.meta.client || '' });
      if(!d.quotes.length){ el.innerHTML = note('לא נמצאו הצעות מחיר פתוחות ללקוח "' + esc(state.meta.client || '') + '". אפשר להקליד מספר הצעה ידנית.'); return; }
      el.innerHTML = d.quotes.map(function(q){
        return '<button type="button" data-q="' + q.number + '" style="display:block; width:100%; text-align:right; padding:9px 12px; margin-top:6px; border:1px solid #c9d3e0; border-radius:8px; background:#f8fafc; cursor:pointer;">הצעה <b>' + q.number + '</b> · ' + esc(q.date) + ' · ' + esc(q.customerName) + (q.total != null ? ' · <b>' + money(q.total) + '</b>' : '') + '</button>';
      }).join('');
      Array.prototype.forEach.call(el.querySelectorAll('button[data-q]'), function(b){ b.onclick = function(){ box.querySelector('#rvQuote').value = b.getAttribute('data-q'); el.innerHTML = ''; if(st.role === 'owner') preview(b.getAttribute('data-q')); }; });
    }catch(e){ el.innerHTML = note('⚠️ ' + esc(e.message), '#fdecea'); }
  }

  async function preview(n){
    var el = box.querySelector('#rvPreview'); if(!el) return; el.innerHTML = '⏳ טוען את ההצעה…';
    try{
      var d = await api({ action: 'preview', quoteNumber: n });
      var rows = (d.items || []).map(function(it){ return '<tr><td style="padding:4px 6px;">' + esc(it.description || '') + '</td><td style="padding:4px 6px; text-align:center;">' + esc(it.quantity == null ? '' : it.quantity) + '</td><td style="padding:4px 6px; text-align:left;">' + (it.price_nis != null ? money(it.price_nis) : '') + '</td></tr>'; }).join('');
      el.innerHTML = '<div style="margin-top:10px; border:1px solid #e3e8ef; border-radius:10px; padding:10px;"><b>הצעה ' + d.quote.number + ' · ' + esc(d.quote.customerName) + '</b>'
        + '<table style="width:100%; border-collapse:collapse; margin-top:6px; font-size:13px;"><tr style="background:#f1f5fa;"><th style="text-align:right; padding:4px 6px;">פריט</th><th>כמות</th><th style="text-align:left; padding:4px 6px;">מחיר</th></tr>' + rows + '</table>'
        + '<div style="margin-top:6px; font-weight:700;">סה"כ בהצעה: ' + money(d.quote.total) + '</div></div>';
      if(state.meta.client && d.quote.customerName && !namesClose(d.quote.customerName, state.meta.client)) el.innerHTML += note('⚠️ שם הלקוח ברווחית ("' + esc(d.quote.customerName) + '") שונה מהלקוח בדוח ("' + esc(state.meta.client) + '"). בדוק שזו ההצעה הנכונה.');
    }catch(e){ el.innerHTML = note('⚠️ ' + esc(e.message), '#fdecea'); }
  }
  function namesClose(a, b){ var n = function(s){ return String(s).replace(/["'״׳.,\-–()]/g, ' ').replace(/בע\s*מ|בעמ/g, ' ').replace(/\s+/g, ' ').trim(); }; var x = n(a), y = n(b); return x === y || x.indexOf(y) >= 0 || y.indexOf(x) >= 0; }

  async function fbUpload(file){
    var token = await getFireberrySessionToken();
    var mid = state.meta.fireberryMeetingId || '';
    var r = await fetch(state.settings.supabaseUrl + '/functions/v1/fireberry-sync-report', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fireberryClientId: state.meta.fireberryClientId, fireberryMeetingId: mid, pdfBase64: await b64(file), pdfFilename: file.name, jsonContent: null, jsonFilename: '',
        saveToClient: true, linkToMeeting: !!mid, attachPdfToMeeting: !!mid, backupJson: false, alreadySynced: { client: false, meeting: false, json: false } }) });
    var d = await r.json().catch(function(){ return {}; });
    return r.ok && d.clientFileSynced;
  }

  async function issue(checkOnly){
    if(busy) return;
    var owner = st.role === 'owner';
    var res = box.querySelector('#rvResult');
    var qn = (box.querySelector('#rvQuote').value || '').trim();
    var mailTo = box.querySelector('#rvMailTo') ? box.querySelector('#rvMailTo').value.trim() : '';
    if(!/^\d+$/.test(qn)){ res.innerHTML = note('צריך מספר הצעת מחיר', '#fdecea'); return; }
    var wa = owner && box.querySelector('#rvWa') && box.querySelector('#rvWa').checked;
    var mail = owner ? (box.querySelector('#rvMail') && box.querySelector('#rvMail').checked) : true;
    var fb = owner ? (box.querySelector('#rvFb') && box.querySelector('#rvFb').checked) : !!state.meta.fireberryClientId;
    if(mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mailTo)){ res.innerHTML = note('צריך כתובת מייל תקינה של הלקוח', '#fdecea'); return; }
    if(!checkOnly && !window.confirm('להפיק חשבונית מס ברווחית מהצעת מחיר ' + qn + '?\n\nחשבונית מס שהופקה אי אפשר למחוק (רק לבטל בחשבונית זיכוי).')) return;
    busy = true;
    var btn = box.querySelector('#rvIssue'); if(btn) btn.disabled = true;
    try{
      var common = { quoteNumber: Number(qn), clientName: state.meta.client || '', reportId: state.settings.cloudReportId || '', reportNumber: state.meta.reportNumber || '',
        siteName: state.meta.siteName || '', reportDate: state.meta.issueDate || state.meta.date || '' };
      if(checkOnly){
        res.innerHTML = '⏳ בודק מול רווחית (בלי להפיק)…';
        await api(Object.assign({ action: 'issue', checkOnly: true }, common));
        res.innerHTML = note('✅ הבדיקה עברה — רווחית מוכנה להפיק חשבונית מס מהצעה ' + esc(qn) + '. לא הופק שום מסמך.', '#e7f6ec');
        return;
      }
      res.innerHTML = '⏳ מכין את קובץ הדוח…';
      var report = await window.buildSharePdfFile();
      state.meta.rivhitQuoteNumber = qn; if(mailTo) state.meta.rivhitEmailTo = mailTo;
      if(!owner){
        res.innerHTML = '⏳ מפיק ושולח ללקוח…';
        var r = await api(Object.assign({ action: 'issue', emailTo: mailTo, reportPdfBase64: await b64(report), reportFilename: report.name,
          fireberryClientId: state.meta.fireberryClientId || '', fireberryMeetingId: state.meta.fireberryMeetingId || '' }, common));
        state.meta.rivhitInvoiceQuote = qn; state.meta.rivhitInvoiceNumber = 'הופקה';
        try{ scheduleSave(); }catch(e){}
        res.innerHTML = note((r.emailed ? '✅ הדוח והחשבונית נשלחו ללקוח במייל.' : '⚠️ החשבונית הופקה אבל המייל לא נשלח — המשרד יטפל.')
          + '<br>' + (r.fireberry ? '✅ נשמרו ב-Fireberry.' : (state.meta.fireberryClientId ? '⚠️ לא נשמרו ב-Fireberry.' : '')), r.emailed ? '#e7f6ec' : '#fff7e6');
        return;
      }
      res.innerHTML = '⏳ מפיק חשבונית מס ברווחית…';
      var d = await api(Object.assign({ action: 'issue' }, common));
      state.meta.rivhitInvoiceQuote = qn; state.meta.rivhitInvoiceNumber = d.documentNumber || 'הופקה';
      try{ scheduleSave(); }catch(e){}
      var lines = ['✅ הופקה חשבונית מס ' + esc(d.documentNumber || '') + ' (' + money(d.total) + ')'];
      if(!d.invoicePdfBase64){ res.innerHTML = note(lines[0] + '<br>⚠️ לא התקבל קובץ PDF מרווחית — אפשר להוריד אותה מרווחית.', '#fff7e6'); return; }
      var invoice = fileFromB64(d.invoicePdfBase64, d.invoiceFilename || 'חשבונית מס.pdf');
      if(fb){ res.innerHTML = '⏳ שומר ב-Fireberry…'; var a = await fbUpload(report), b = await fbUpload(invoice); lines.push(a && b ? '✅ נשמרו ב-Fireberry' : '⚠️ השמירה ב-Fireberry לא הצליחה במלואה'); }
      if(mail){
        res.innerHTML = '⏳ שולח מייל ללקוח…';
        try{ await api(Object.assign({ action: 'email', to: mailTo, attachments: [{ name: report.name, base64: await b64(report) }, { name: invoice.name, base64: d.invoicePdfBase64 }] }, common)); lines.push('✅ נשלח ללקוח במייל'); }
        catch(e){ lines.push('⚠️ המייל לא נשלח: ' + esc(e.message)); }
      }
      res.innerHTML = note(lines.join('<br>'), '#e7f6ec');
      if(wa){
        pendingShare = [report, invoice];
        res.innerHTML += '<button type="button" id="rvWaNow" style="width:100%; padding:12px; border-radius:10px; border:0; background:#25D366; color:#fff; font-weight:700; font-size:15px; margin-top:8px; cursor:pointer;">📲 שלח עכשיו בוואטסאפ (דוח + חשבונית)</button>';
        box.querySelector('#rvWaNow').onclick = shareNow;
      }
    }catch(e){
      res.innerHTML = note('⚠️ ' + esc(e.message), '#fdecea');
    }finally{
      busy = false; if(btn) btn.disabled = false;
    }
  }

  async function shareNow(){
    if(!pendingShare) return;
    var caption = (window.buildWhatsappCaption ? window.buildWhatsappCaption() : '') + (state.meta.rivhitInvoiceNumber ? '\nחשבונית מס: ' + state.meta.rivhitInvoiceNumber : '');
    try{
      if(navigator.share && navigator.canShare && navigator.canShare({ files: pendingShare })){ await navigator.share({ files: pendingShare, text: caption }); }
      else { pendingShare.forEach(function(f){ var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 2000); }); }
    }catch(e){ if(!(e && e.name === 'AbortError')) showToast('שגיאה בשיתוף: ' + e.message); }
  }

  window.openRivhitInvoice = open;
  function setup(){
    var footer = document.querySelector('#previewModal .preview-modal-footer');
    if(!footer || document.getElementById('previewRivhitBtn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'previewRivhitBtn';
    b.style.cssText = 'flex:1 1 100%; min-width:160px; font-weight:700; background:#fff; color:#1d4f91; border:2px solid #1d4f91;';
    b.textContent = '🧾 דוח + חשבונית מס (רווחית)';
    b.addEventListener('click', open);
    var green = document.getElementById('previewSharePdfBtn');
    if(green && green.nextSibling) footer.insertBefore(b, green.nextSibling); else footer.appendChild(b);
  }
  if(document.readyState !== 'loading') setup(); else document.addEventListener('DOMContentLoaded', setup);
})();
