/* Hotfix 11.12.2026 (על גבי 2.2.552) — דוח טיפול בממירי SMA, הדפסה/PDF בלבד.
   1) כותרות הממירים ("ממיר SMA 1/2/3…") נעלמו: בלוק שכולו כותרת נמחק ב-hasMeaningfulContent.
      עכשיו הכותרת נשמרת ומאוחדת עם הסעיף הראשון של אותו ממיר.
   2) "מסדר מתח גבוה ראשי" מודפס לפני תאי המתח הגבוה (היה אחריהם ונחתך בתחתית עמוד).
   3) כשטבלה עוברת לעמוד הבא, כל הכותרות הרצופות שלפניה עוברות איתה (לא נשארת כותרת יתומה). */
(function(){
  if(typeof buildReportBlocks !== 'function' || typeof hasMeaningfulContent !== 'function' || typeof applyTablePreflight !== 'function') return;
  var HEAD_ONLY = /^\s*<h2>[^<]*<\/h2>\s*$/;

  function isInverterHeading(html){
    try{
      if(getReportType() !== 'SMA' || !HEAD_ONLY.test(html || '')) return false;
      var text = String(html).replace(/<[^>]*>/g, '').trim();
      var fallback = 'ממיר ' + getInverterBrandLabel();
      return (state.panelOrder || []).some(function(id){
        var p = state.panels && state.panels[id];
        var title = (p && p.name) || fallback;
        return text === title || text.indexOf(title + ' — ') === 0;
      });
    }catch(e){ return false; }
  }

  var origHasMeaningfulContent = hasMeaningfulContent;
  hasMeaningfulContent = function(html){
    if(isInverterHeading(html)) return true;
    return origHasMeaningfulContent.apply(this, arguments);
  };

  var origBuildReportBlocks = buildReportBlocks;
  buildReportBlocks = function(){
    var blocks = origBuildReportBlocks.apply(this, arguments);
    try{
      if(getReportType() !== 'SMA') return blocks;
      for(var i = 0; i < blocks.length - 1; i++){
        var b = blocks[i], next = blocks[i + 1];
        if(/^panel:/.test(b.sectionKey || '') && HEAD_ONLY.test(b.html || '') && next.sectionKey === b.sectionKey){
          blocks.splice(i, 2, Object.assign({}, next, { level: 1, title: b.title, html: b.html + next.html, pageBreak: !!(next.pageBreak || b.pageBreak) }));
        }
      }
      // ממיר בלי שום תוכן: הכותרת לבד לא מודפסת (כמו קודם)
      blocks = blocks.filter(function(x){ return !(/^panel:/.test(x.sectionKey || '') && HEAD_ONLY.test(x.html || '')); });
      var ms = blocks.filter(function(x){ return /^mainSwitchgear-/.test(x.sectionKey || ''); });
      var cellsAt = blocks.findIndex(function(x){ return x.sectionKey === 'hvCells'; });
      if(ms.length && cellsAt !== -1 && blocks.indexOf(ms[0]) > cellsAt){
        blocks = blocks.filter(function(x){ return ms.indexOf(x) === -1; });
        cellsAt = blocks.findIndex(function(x){ return x.sectionKey === 'hvCells'; });
        Array.prototype.splice.apply(blocks, [cellsAt, 0].concat(ms));
      }
    }catch(e){ console.error('hotfix-2553 buildReportBlocks', e); }
    return blocks;
  };

  var origApplyTablePreflight = applyTablePreflight;
  applyTablePreflight = function(blocks){
    var log = origApplyTablePreflight.apply(this, arguments);
    try{
      for(var i = 0; i < blocks.length - 1; i++){
        var a = blocks[i], n = blocks[i + 1];
        if(!n.pageBreak || a.sectionKey !== n.sectionKey) continue;
        var m = String(a.html).match(/((?:\s*<h[23][^>]*>[^<]*<\/h[23]>)+)\s*$/);
        if(!m) continue;
        var rest = String(a.html).slice(0, m.index);
        n.html = m[1] + n.html;
        if(rest.replace(/<[^>]*>/g, '').trim()){ a.html = rest; }
        else { n.pageBreak = !!a.pageBreak || n.pageBreak; blocks.splice(i, 1); i--; }
      }
    }catch(e){ console.error('hotfix-2553 preflight', e); }
    return log;
  };
})();

/* תוספת 11.12.2026 — "שכפל כדוח חדש": פותחים דוח קיים דומה, לוחצים, בוחרים מספר דוח (מוצע מספר
   חדש אוטומטי, אפשר לשנות ידנית), ונוצר דוח חדש בענן עם כל התוכן. הדוח המקורי נשאר בענן כמו שהוא. */
(function(){
  if(typeof render !== 'function' || typeof assignNewCloudReportIdentity !== 'function' || typeof saveReportToCloud !== 'function') return;
  var busy = false;

  async function numberTaken(num){
    try{
      if(!supabaseClient) return false;
      var res = await supabaseClient.from('reports').select('id').eq('report_number', num).limit(1);
      return !!(res && res.data && res.data.length);
    }catch(e){ return false; }
  }

  async function duplicateAsNewReport(){
    if(busy) return;
    if(!isCloudIdentityLocked()){ showToast('הדוח הזה עדיין לא נשמר בענן — אפשר לשנות את המספר ישירות בשדה.'); return; }
    if(!cloudCurrentUser || !supabaseClient){ showToast('צריך חיבור לענן כדי ליצור דוח חדש'); return; }
    busy = true;
    try{
      var oldNumber = state.meta.reportNumber || '';
      var suggested = await getNextReportNumber();
      var msg = 'ייווצר דוח חדש עם כל התוכן של הדוח הזה.\nהדוח המקורי (' + (oldNumber || 'ללא מספר') + ') נשאר בענן בלי שינוי.\n\nמספר הדוח החדש (אפשר לשנות):';
      var num = suggested;
      for(;;){
        num = window.prompt(msg, num);
        if(num === null){ showToast('בוטל — לא נוצר דוח חדש'); return; }
        num = String(num).trim();
        if(!num){ msg = 'צריך להזין מספר דוח.\n\nמספר הדוח החדש:'; num = suggested; continue; }
        if(num === oldNumber || await numberTaken(num)){ msg = 'המספר ' + num + ' כבר קיים בענן. בחר מספר אחר:'; continue; }
        break;
      }
      assignNewCloudReportIdentity(state.settings);
      state.meta.reportNumber = num;
      state.settings.cloudReportBaseline = null;
      showToast('יוצר דוח חדש ' + num + '…');
      var ok = await saveReportToCloud();
      try{ cloudDrafts = null; }catch(e){}
      try{ scheduleSave(); }catch(e){}
      render();
      if(ok === true || ok === 'queued') showToast('✅ נוצר דוח חדש ' + num + '. הדוח המקורי ' + (oldNumber || '') + ' נשאר בענן.');
      else if(ok === 'offline') showToast('אין אינטרנט — הדוח החדש ' + num + ' יישמר בענן כשתחזור הרשת.');
    }catch(e){
      console.error('hotfix duplicateAsNewReport', e);
      showToast('שגיאה ביצירת הדוח החדש: ' + (e && e.message ? e.message : e));
    }finally{ busy = false; }
  }
  window.duplicateAsNewReport = duplicateAsNewReport;

  function addButton(){
    try{
      if(!isCloudIdentityLocked()) return;
      var inputs = document.querySelectorAll('section[data-key="meta"] .field input[readonly]');
      for(var i = 0; i < inputs.length; i++){
        var field = inputs[i].closest('.field');
        var label = field && field.querySelector('label');
        if(!label || label.textContent.indexOf('מספר דו') !== 0) continue;
        if(field.querySelector('.dup-new-report-btn')) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'add-btn dup-new-report-btn';
        btn.style.cssText = 'margin-top:8px; width:100%; font-size:13px; padding:10px 14px; font-weight:600;';
        btn.textContent = '📄 שכפל כדוח חדש (מספר חדש)';
        btn.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); duplicateAsNewReport(); });
        field.appendChild(btn);
        return;
      }
    }catch(e){ console.error('hotfix addButton', e); }
  }

  var origRender = render;
  render = function(){
    var r = origRender.apply(this, arguments);
    addButton();
    return r;
  };
  if(document.readyState !== 'loading') addButton();
  else document.addEventListener('DOMContentLoaded', addButton);
})();

/* תוספת 11.12.2026 — כיתוב אוטומטי לוואטסאפ + קישור לפתיחת הדוח בתוכנה.
   לחיצה על "המשך לשליחה/שמירה" (או על הכפתור החדש) מעתיקה ללוח: שם המתקן, המזמין, מספר הדוח,
   תאריך הדוח וקישור. בוואטסאפ: לחיצה ארוכה על "הוספת כיתוב" ← הדבק.
   הקישור https://shked.vercel.app/?report=<מזהה> פותח את הדוח בתוכנה (אחרי התחברות). */
(function(){
  var APP_URL = 'https://shked.vercel.app/';

  function buildCaption(){
    var m = (state && state.meta) || {};
    var id = state && state.settings && state.settings.cloudReportId;
    var dateStr = '';
    try{ dateStr = m.issueDate ? formatDateIL(m.issueDate) : formatDateIL(new Date().toISOString().slice(0,10)); }catch(e){ dateStr = m.issueDate || ''; }
    var typeTitle = '';
    try{ typeTitle = getDynamicReportTypeTitle() || ''; }catch(e){}
    var lines = [];
    lines.push('📄 ' + (typeTitle || 'דו"ח בדיקה'));
    if(m.siteName) lines.push('שם המתקן: ' + String(m.siteName).trim());
    if(m.client) lines.push('המזמין: ' + String(m.client).trim());
    if(m.reportNumber) lines.push('מספר דוח: ' + m.reportNumber);
    if(dateStr) lines.push('תאריך הדוח: ' + dateStr);
    if(id && isCloudIdentityLocked()) lines.push('פתיחה בתוכנה: ' + APP_URL + '?report=' + id);
    return lines.join('\n');
  }
  window.buildWhatsappCaption = buildCaption;

  function copyText(text){
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        return navigator.clipboard.writeText(text).then(function(){ return true; }, function(){ return legacyCopy(text); });
      }
    }catch(e){}
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text){
    try{
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed; top:0; left:-9999px; opacity:0;';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }catch(e){ return false; }
  }
  function copyCaption(showFull){
    var text = buildCaption();
    return copyText(text).then(function(ok){
      if(ok) showToast('✅ הכיתוב הועתק — בוואטסאפ: לחיצה ארוכה על "הוספת כיתוב" ← הדבק', 7000);
      else showToast('לא הצלחתי להעתיק את הכיתוב אוטומטית');
      return ok;
    });
  }
  window.copyWhatsappCaption = copyCaption;

  function setup(){
    try{
      var cont = document.getElementById('previewDownloadBtn');
      if(cont && !cont.__captionHooked){
        cont.__captionHooked = true;
        cont.addEventListener('click', function(){ try{ copyCaption(false); }catch(e){} });
      }
    }catch(e){ console.error('hotfix caption setup', e); }
  }
  if(document.readyState !== 'loading') setup(); else document.addEventListener('DOMContentLoaded', setup);

  // קישור ?report=<id> — פותח את הדוח מהענן אחרי שהמשתמש מחובר
  try{
    var params = new URLSearchParams(location.search);
    var wanted = params.get('report');
    if(wanted && /^[0-9a-f-]{36}$/i.test(wanted)){
      var tries = 0;
      var timer = setInterval(function(){
        tries++;
        if(tries > 300){ clearInterval(timer); return; } // עד 5 דקות (זמן להתחבר)
        if(typeof cloudCurrentUser === 'undefined' || !cloudCurrentUser || !supabaseClient) return;
        clearInterval(timer);
        setTimeout(openWanted, 3000); // לתת לשחזור/רענון של הפתיחה להסתיים קודם
      }, 1000);
      var openWanted = function(){
        try{ history.replaceState(null, '', location.pathname); }catch(e){}
        if(state && state.settings && state.settings.cloudReportId === wanted) return;
        var s = state && state.settings;
        var unsynced = s && s.cloudReportId && (s.cloudEditSeq || 0) > (s.cloudSyncedSeq || 0);
        if(unsynced && !window.confirm('בדוח הפתוח יש שינויים שעוד לא נשמרו בענן. לפתוח את הדוח מהקישור בכל זאת?')) return;
        showToast('פותח את הדוח מהקישור…');
        loadReportFromCloud(wanted);
      };
    }
  }catch(e){ console.error('hotfix deep link', e); }
})();

/* תוספת 11.12.2026 — "שלח PDF בוואטסאפ": התוכנה מייצרת את קובץ ה-PDF בעצמה (עמודי A4, בלי לחתוך
   שורות/תמונות באמצע, עם שבירות העמוד של הדוח) ופותחת את חלון השיתוף עם הקובץ וגם עם הכיתוב
   (שם המתקן, המזמין, מספר דוח, תאריך, קישור) — בלי להעתיק ובלי להדביק. */
(function(){
  var MARGIN_MM = 10, FOOTER_MM = 17, PX_PER_MM = 96 / 25.4;
  var CONTENT_W_MM = 210 - 2 * MARGIN_MM;
  var CONTENT_W_PX = Math.round(CONTENT_W_MM * PX_PER_MM);
  var busy = false;

  function setStatus(text){
    var b = document.getElementById('previewSharePdfBtn');
    if(b) b.textContent = text;
  }
  function waitImages(doc){
    var imgs = Array.prototype.slice.call(doc.images || []);
    return Promise.all(imgs.map(function(img){
      if(img.complete) return Promise.resolve();
      return new Promise(function(res){ img.onload = img.onerror = function(){ res(); }; setTimeout(res, 8000); });
    }));
  }

  async function buildPdfFile(){
    if(typeof window.jspdf === 'undefined' || typeof window.html2canvas === 'undefined') throw new Error('ספריות ה-PDF לא נטענו — בדוק חיבור לאינטרנט ונסה שוב');
    var excl = (typeof excludedSections !== 'undefined' && excludedSections instanceof Set) ? excludedSections : new Set();
    var html = buildStandaloneDoc(buildPrintReport(excl), buildFooterHtml(), buildReportFilename(), false);
    // תמיד בתצורת הדפסה (כמו בחלון ההדפסה), בלי סימוני "עמוד הבא" של המסך
    html = html.replace(/@media\s+print/g, '@media all').replace(/@media\s+screen/g, '@media not all');
    html = html.replace('</head>', '<style>html,body{margin:0!important;padding:0!important;background:#fff!important;} .banner{display:none!important;} .sheet{width:' + CONTENT_W_PX + 'px!important;max-width:none!important;margin:0!important;padding:0!important;box-shadow:none!important;} .report-footer{position:static!important;width:' + CONTENT_W_PX + 'px;box-sizing:border-box;} .p-page-break{display:block!important;height:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important;} .p-page-break::before{content:none!important;}</style></head>');

    var frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed; left:-10000px; top:0; width:' + CONTENT_W_PX + 'px; height:2000px; border:0; visibility:hidden;';
    document.body.appendChild(frame);
    try{
      await new Promise(function(res){ frame.onload = res; frame.srcdoc = html; });
      var doc = frame.contentDocument;
      await waitImages(doc);
      await new Promise(function(r){ setTimeout(r, 300); });
      var sheet = doc.querySelector('.sheet');
      var footer = doc.querySelector('.report-footer');
      if(!sheet) throw new Error('לא נמצא תוכן להפקה');
      // ההדר העליון של "גרסת צפייה" (אם קיים) — לא חלק מהדוח
      Array.prototype.forEach.call(doc.body.children, function(el){ if(el !== sheet && el !== footer && el.tagName === 'DIV') el.style.display = 'none'; });
      frame.style.height = (doc.documentElement.scrollHeight + 50) + 'px';
      await new Promise(function(r){ setTimeout(r, 100); });

      var top0 = sheet.getBoundingClientRect().top;
      var total = sheet.getBoundingClientRect().height;
      var pageH = Math.floor((297 - 2 * MARGIN_MM - FOOTER_MM) * PX_PER_MM);
      var rel = function(el){ var r = el.getBoundingClientRect(); return { t: r.top - top0, b: r.bottom - top0 }; };
      var forced = Array.prototype.map.call(sheet.querySelectorAll('.p-page-break'), function(el){ return rel(el).t; });
      Array.prototype.forEach.call(sheet.querySelectorAll('*'), function(el){
        var cs = doc.defaultView.getComputedStyle(el);
        if((cs.breakBefore === 'page' || cs.pageBreakBefore === 'always') && !el.classList.contains('p-page-break')) forced.push(rel(el).t);
      });
      forced = forced.filter(function(y){ return y > 5; }).sort(function(a,b){ return a-b; });
      var cands = [], avoid = [];
      Array.prototype.forEach.call(sheet.querySelectorAll('tr, p, li, h1, h2, h3, h4, img, table, .photo-box, .photo-grid, div'), function(el){
        var r = rel(el); if(r.b - r.t < 1) return;
        cands.push(r.b); cands.push(r.t);
        var cs = doc.defaultView.getComputedStyle(el);
        if((cs.breakInside && cs.breakInside.indexOf('avoid') === 0) || cs.pageBreakInside === 'avoid' || /^(TR|IMG|P|H[1-4]|LI)$/.test(el.tagName)){
          if(r.b - r.t < pageH * 0.95) avoid.push(r);
        }
      });
      var inAvoid = function(y){ for(var i = 0; i < avoid.length; i++){ if(y > avoid[i].t + 1 && y < avoid[i].b - 1) return true; } return false; };
      cands = cands.filter(function(y){ return !inAvoid(y); }).sort(function(a,b){ return a-b; });

      var cuts = [], y = 0, guard = 0;
      while(y < total - 2 && guard++ < 500){
        var limit = y + pageH, next = null;
        for(var i = 0; i < forced.length; i++){ if(forced[i] > y + 2 && forced[i] <= limit){ next = forced[i]; break; } }
        if(next === null){
          if(limit >= total) next = total;
          else {
            for(var j = cands.length - 1; j >= 0; j--){ if(cands[j] <= limit && cands[j] > y + pageH * 0.25){ next = cands[j]; break; } }
            if(next === null) next = limit;
          }
        }
        cuts.push([y, next]); y = next;
      }

      var jsPDF = window.jspdf.jsPDF;
      var pdf = new jsPDF('p', 'mm', 'a4');
      var scale = 2;
      var footerImg = null, footerHmm = 0;
      if(footer){
        try{
          var fc = await html2canvas(footer, { scale: scale, useCORS: true, backgroundColor: '#ffffff', logging: false });
          footerImg = fc.toDataURL('image/jpeg', 0.9);
          footerHmm = Math.min(FOOTER_MM - 5, fc.height / scale / PX_PER_MM);
        }catch(e){ console.warn('footer render', e); }
      }
      var numEl = doc.createElement('div');
      numEl.style.cssText = 'position:absolute; left:0; top:0; width:' + CONTENT_W_PX + 'px; text-align:center; font:10px Arial, sans-serif; color:#888; direction:rtl; background:#fff; padding:1px 0;';
      doc.body.appendChild(numEl);
      var sheetLeft = sheet.getBoundingClientRect().left;
      for(var k = 0; k < cuts.length; k++){
        setStatus('⏳ מכין PDF… עמוד ' + (k + 1) + ' מתוך ' + cuts.length);
        var h = Math.max(1, Math.ceil(cuts[k][1] - cuts[k][0]));
        var c = await html2canvas(sheet, { scale: scale, useCORS: true, backgroundColor: '#ffffff', logging: false,
          x: sheetLeft, y: top0 + cuts[k][0] + doc.defaultView.scrollY, width: CONTENT_W_PX, height: h,
          windowWidth: CONTENT_W_PX, windowHeight: doc.documentElement.scrollHeight });
        if(k > 0) pdf.addPage();
        pdf.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', MARGIN_MM, MARGIN_MM, CONTENT_W_MM, h / PX_PER_MM);
        if(footerImg) pdf.addImage(footerImg, 'JPEG', MARGIN_MM, 297 - MARGIN_MM - footerHmm - 4, CONTENT_W_MM, footerHmm);
        try{
          numEl.textContent = 'עמוד מס\' ' + (k + 1) + ' מתוך ' + cuts.length;
          var nc = await html2canvas(numEl, { scale: scale, backgroundColor: '#ffffff', logging: false });
          pdf.addImage(nc.toDataURL('image/jpeg', 0.9), 'JPEG', MARGIN_MM, 297 - MARGIN_MM - 3.5, CONTENT_W_MM, nc.height / scale / PX_PER_MM);
        }catch(e){}
      }
      var name = (buildReportFilename() || 'report').replace(/[\\\/:*?"<>|]/g, '') + '.pdf';
      return new File([pdf.output('blob')], name, { type: 'application/pdf' });
    } finally {
      if(frame.parentNode) frame.parentNode.removeChild(frame);
    }
  }
  window.buildSharePdfFile = buildPdfFile;

  var readyFile = null, readyKey = null;
  var BTN_LABEL = '📲 שלח PDF בוואטסאפ (עם כיתוב)';
  function reportKey(){ try{ return JSON.stringify([state.settings.cloudReportId, state.settings.cloudEditSeq, state.meta.reportNumber, Array.from(excludedSections || [])]); }catch(e){ return String(Date.now()); } }

  async function doShare(file){
    var caption = (typeof window.buildWhatsappCaption === 'function') ? window.buildWhatsappCaption() : '';
    if(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })){
      await navigator.share({ files: [file], text: caption, title: file.name });
      return true;
    }
    var url = URL.createObjectURL(file);
    var a = document.createElement('a'); a.href = url; a.download = file.name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
    showToast('המכשיר לא תומך בשיתוף ישיר — הקובץ ירד');
    return true;
  }

  async function sharePdf(){
    if(busy) return;
    busy = true;
    var btn = document.getElementById('previewSharePdfBtn');
    try{
      // PDF שכבר הוכן לדוח הזה (בלחיצה הקודמת) — שולחים מיד
      if(readyFile && readyKey === reportKey()){
        var f = readyFile;
        try{ await doShare(f); readyFile = null; }
        catch(e){ if(e && e.name === 'AbortError'){ readyFile = null; } else throw e; }
        return;
      }
      readyFile = null;
      if(btn) btn.disabled = true;
      setStatus('⏳ מכין PDF…');
      var file = await buildPdfFile();
      try{
        await doShare(file);
      }catch(e){
        if(e && e.name === 'NotAllowedError'){
          // הדפדפן דורש לחיצה "טרייה" לפני פתיחת השיתוף (ההכנה לקחה זמן) — לחיצה נוספת שולחת
          readyFile = file; readyKey = reportKey();
          if(btn){ btn.disabled = false; btn.textContent = '✅ ה-PDF מוכן — לחץ כאן לשליחה'; }
          showToast('✅ ה-PDF מוכן — לחץ שוב על הכפתור הירוק לשליחה');
          return;
        }
        throw e;
      }
    }catch(e){
      if(!(e && e.name === 'AbortError')){
        console.error('hotfix sharePdf', e);
        showToast('שגיאה בהכנת ה-PDF: ' + (e && e.message ? e.message : e));
      }
    }finally{
      busy = false;
      if(btn){ btn.disabled = false; if(!readyFile) btn.textContent = BTN_LABEL; }
    }
  }
  window.shareReportPdfWithCaption = sharePdf;

  function setup(){
    try{
      var footer = document.querySelector('#previewModal .preview-modal-footer');
      if(footer && !document.getElementById('previewSharePdfBtn')){
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'previewSharePdfBtn';
        b.style.cssText = 'flex:1 1 100%; min-width:160px; font-weight:700; background:#25D366; color:#fff; border-color:#1ea952;';
        b.textContent = '📲 שלח PDF בוואטסאפ (עם כיתוב)';
        b.addEventListener('click', sharePdf);
        footer.insertBefore(b, footer.firstChild);
      }
      // לפי בקשה: הירוק מחליף את "שתף כקובץ" ואת "ייצא כתמונה" — מוסתרים
      ['previewShareBtn', 'previewImageExportBtn'].forEach(function(id){ var el = document.getElementById(id); if(el) el.style.display = 'none'; });
    }catch(e){ console.error('hotfix sharePdf setup', e); }
  }
  if(document.readyState !== 'loading') setup(); else document.addEventListener('DOMContentLoaded', setup);
})();

/* תוספת 11.12.2026 — תצוגה בטלפון:
   1) תצוגה מקדימה של טיוטה (נפתחת בחלון נפרד) הוצגה ברוחב הטלפון ונראתה שבורה — עכשיו מוצגת כעמוד
      A4 מוקטן לרוחב המסך (כמו PDF).
   2) בחלון "תצוגה מקדימה ובחירת תוכן" בטלפון: הדוח מוקטן לרוחב המסך כעמוד שלם, ורשימת בחירת
      הסעיפים מקופלת (לחיצה על "בחירת סעיפים" פותחת/סוגרת) כדי שהדוח יקבל את רוב המסך. */
(function(){
  var PAGE_W = 860;
  if(typeof buildStandaloneDoc === 'function'){
    var origDoc = buildStandaloneDoc;
    buildStandaloneDoc = function(){
      var html = origDoc.apply(this, arguments);
      try{ html = String(html).replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=' + PAGE_W + '">'); }catch(e){}
      return html;
    };
  }

  function isNarrow(){ return window.matchMedia && window.matchMedia('(max-width: 719px)').matches; }

  function fitPreview(){
    try{
      var wrap = document.querySelector('#previewModal .preview-frame-wrap');
      var fr = document.getElementById('previewFrame');
      if(!wrap || !fr) return;
      var W = wrap.clientWidth, H = wrap.clientHeight;
      if(!W || W >= PAGE_W){ fr.style.width = ''; fr.style.height = ''; fr.style.transform = ''; return; }
      var s = W / PAGE_W;
      wrap.style.overflow = 'hidden'; wrap.style.position = 'relative';
      fr.style.width = PAGE_W + 'px';
      fr.style.height = Math.ceil(H / s) + 'px';
      fr.style.transformOrigin = 'top left';
      fr.style.position = 'absolute'; fr.style.top = '0'; fr.style.left = '0';
      fr.style.transform = 'scale(' + s + ')';
    }catch(e){ console.error('hotfix fitPreview', e); }
  }
  window.fitPreviewFrame = fitPreview;

  var collapsed = true;
  function applySidebar(){
    try{
      var sb = document.getElementById('previewSidebar');
      if(!sb) return;
      var tg = document.getElementById('previewSidebarToggle');
      if(!isNarrow()){
        if(tg) tg.style.display = 'none';
        Array.prototype.forEach.call(sb.children, function(c){ if(c !== tg) c.style.display = ''; });
        sb.style.maxHeight = ''; sb.style.padding = '';
        return;
      }
      if(!tg){
        tg = document.createElement('button');
        tg.type = 'button'; tg.id = 'previewSidebarToggle';
        tg.style.cssText = 'width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--line,#ccd); background:var(--panel,#fff); color:var(--text,#123); font-size:13px; font-weight:700; cursor:pointer; text-align:right;';
        tg.addEventListener('click', function(){ collapsed = !collapsed; applySidebar(); setTimeout(fitPreview, 30); });
        sb.insertBefore(tg, sb.firstChild);
      }
      tg.style.display = '';
      tg.textContent = collapsed ? '☰ בחירת סעיפים לדוח ▾' : '☰ בחירת סעיפים לדוח ▴ (סגור)';
      Array.prototype.forEach.call(sb.children, function(c){ if(c !== tg) c.style.display = collapsed ? 'none' : ''; });
      sb.style.maxHeight = collapsed ? 'none' : '45%';
      sb.style.padding = collapsed ? '6px 10px' : '';
    }catch(e){ console.error('hotfix sidebar', e); }
  }

  if(typeof renderPreviewSidebar === 'function'){
    var origSidebar = renderPreviewSidebar;
    renderPreviewSidebar = function(){
      var r = origSidebar.apply(this, arguments);
      applySidebar(); setTimeout(fitPreview, 30);
      return r;
    };
  }
  if(typeof openPreviewModal === 'function'){
    var origOpen = openPreviewModal;
    openPreviewModal = function(){
      collapsed = true;
      var r = origOpen.apply(this, arguments);
      applySidebar();
      setTimeout(fitPreview, 30); setTimeout(fitPreview, 400);
      return r;
    };
  }
  window.addEventListener('resize', function(){ applySidebar(); fitPreview(); });
})();
