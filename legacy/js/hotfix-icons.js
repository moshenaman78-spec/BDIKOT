/* תוספת 12.12.2026 — תמונה לכל תיקייה/סוג דוח במקום 📁 (לזיהוי מהיר בעין).
   נוגע רק בתצוגה: התווית 📁 בכפתורי התיקיות מוחלפת באייקון צבעוני. בלי שינוי בנתונים/דוחות. */
(function(){
  var S = 'fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    ev: { c:'#16a34a', svg:'<path ' + S + ' d="M2.8 16.5v-2.6l1.7-3.6c.3-.6.9-1 1.6-1h6.3c.6 0 1.1.3 1.4.8l1.9 3.3h.9c1 0 1.8.8 1.8 1.8v1.3"/><path ' + S + ' d="M2.8 16.5h1.6m4.4 0h4.6m4.4 0h.6"/><circle ' + S + ' cx="6.6" cy="16.6" r="1.7"/><circle ' + S + ' cx="15" cy="16.6" r="1.7"/><path fill="#fde047" stroke="#fde047" stroke-width=".6" stroke-linejoin="round" d="M10.6 2.2 7.9 6.6h2.3l-.9 3.4 3.2-4.7h-2.4z"/><path ' + S + ' d="M18.5 13.4V7.2a1.6 1.6 0 0 1 3.2 0v1.6"/><path ' + S + ' d="M20.6 8.8h2.2v1.4a1.1 1.1 0 0 1-2.2 0z"/>' },
    solar: { c:'#f59e0b', svg:'<circle fill="#fff" cx="18.5" cy="4.8" r="2.3"/><path ' + S + ' d="M4.5 10.5h12.5l2.5 7H2z"/><path ' + S + ' d="M10.7 10.5l-.5 7M3.3 14h15M7.6 10.5 6.2 17.5M13.9 10.5l1.2 7"/><path ' + S + ' d="M10.6 17.5v3.2M7.5 20.7h6.3"/>' },
    inverter: { c:'#0ea5e9', svg:'<rect ' + S + ' x="4" y="3" width="16" height="18" rx="2.2"/><path ' + S + ' d="M7.5 9h3.5M7.5 7.5h3.5"/><path ' + S + ' d="M12.5 15.5c.8-2.2 1.6-2.2 2.4 0s1.6 2.2 2.4 0"/><path ' + S + ' d="M7 17 17 6"/>' },
    ground: { c:'#a16207', svg:'<path ' + S + ' d="M12 2.5v9"/><path ' + S + ' d="M5 11.5h14M7.8 15h8.4M10.3 18.5h3.4"/><path ' + S + ' d="M3 21.5h18" stroke-dasharray="1.2 2"/>' },
    cable: { c:'#7c3aed', svg:'<path ' + S + ' d="M3 18c3 0 3.5-3 6-3s3 3 5.5 3 3-3 3-6V8"/><rect ' + S + ' x="14.5" y="3.5" width="6" height="4.5" rx="1"/><path ' + S + ' d="M16 3.5V1.5M19 3.5V1.5"/>' },
    hv: { c:'#dc2626', svg:'<path ' + S + ' d="M12 2 8 22M12 2l4 20M6.5 7h11M5 11.5h14M9.3 16h5.4M9 16l6 6M15 16l-6 6M8.7 11.5 15.3 16M15.3 11.5 8.7 16"/>' },
    transformer: { c:'#b91c1c', svg:'<path ' + S + ' d="M7 4c-2 0-2 3 0 3s2 3 0 3-2 3 0 3 2 3 0 3-2 3 0 3M17 4c2 0 2 3 0 3s-2 3 0 3 2 3 0 3-2 3 0 3 2 3 0 3"/><path ' + S + ' d="M11 3v18M13 3v18"/>' },
    fire: { c:'#ea580c', svg:'<path ' + S + ' d="M12 21.5c-4 0-6.5-2.6-6.5-6.2 0-3.4 2.5-5.3 3.5-8.3.6 1.8 1.6 2.8 2.6 3.3.3-3 1.5-5.4 3.9-7.8-.3 3.3.9 5.4 2.2 7.4.9 1.4 1.3 2.8 1.3 4.6 0 4-3 7-7 7z"/><path ' + S + ' d="M12 21.5c-1.7 0-2.8-1.2-2.8-2.8 0-1.8 1.5-2.6 2-4.2 1.3 1 3.6 2.4 3.6 4.4 0 1.5-1.2 2.6-2.8 2.6z"/>' },
    lightning: { c:'#4f46e5', svg:'<path ' + S + ' d="M7 15.5H6a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 16.3 6 4.8 4.8 0 0 1 18 15.4"/><path fill="#fde047" stroke="#fde047" stroke-width=".6" stroke-linejoin="round" d="M12.8 11 9.6 16.5h2.7l-1.1 5 4.1-6.4h-2.7l1.3-4.1z"/>' },
    medical: { c:'#0891b2', svg:'<rect ' + S + ' x="3" y="3" width="18" height="18" rx="4"/><path fill="#fff" d="M10.2 6.5h3.6v3.7h3.7v3.6h-3.7v3.7h-3.6v-3.7H6.5v-3.6h3.7z"/>' },
    generator: { c:'#65a30d', svg:'<rect ' + S + ' x="2.5" y="7" width="19" height="11" rx="2"/><path ' + S + ' d="M6 18v2.5M18 18v2.5M6.5 4.5h5v2.5"/><circle ' + S + ' cx="15.5" cy="12.5" r="3"/><path ' + S + ' d="M14 12.5c.5-1 1-1 1.5 0s1 1 1.5 0"/><path ' + S + ' d="M5.8 10.5h4M5.8 13h4M5.8 15.5h4"/>' },
    touch: { c:'#c2410c', svg:'<path ' + S + ' d="M12 3 2.5 20h19z"/><path fill="#fde047" stroke="#fde047" stroke-width=".5" stroke-linejoin="round" d="M12.6 8.5 9.8 13.5h2.3l-.8 4 3-4.8H12z"/>' },
    relay: { c:'#0f766e', svg:'<rect ' + S + ' x="3" y="5" width="18" height="14" rx="2"/><circle fill="#fff" cx="7" cy="9" r="1.2"/><circle fill="#fde047" cx="7" cy="12.5" r="1.2"/><path ' + S + ' d="M10.5 9h7M10.5 12.5h7M7 16h10.5"/>' },
    panel: { c:'#2563eb', svg:'<rect ' + S + ' x="4" y="2.5" width="16" height="19" rx="2"/><path ' + S + ' d="M4 8h16M7.2 11.5v4M10.4 11.5v4M13.6 11.5v4M16.8 11.5v4M7 18.5h10"/><path fill="#fde047" stroke="#fde047" stroke-width=".4" stroke-linejoin="round" d="M12.6 3.6 10.9 6.4h1.4l-.6 1.4 2-2.4h-1.4z"/>' },
    drafts: { c:'#475569', svg:'<path ' + S + ' d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path ' + S + ' d="M14 2.5V8h5.5M8 13h8M8 16.5h5"/>' },
    folder: { c:'#64748b', svg:'<path ' + S + ' d="M3 7.5a2 2 0 0 1 2-2h4l2 2.2h8a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' }
  };
  // סדר חשוב: מהספציפי לכללי
  var RULES = [
    [/טעינה|EV\b|EVCS/i, 'ev'],
    [/SMA|ממיר|תחזוקה וממירים/i, 'inverter'],
    [/סולאר|פוטו|PV|מחרוזות|סטרינג|DCCB/i, 'solar'],
    [/סלילים|ליפוף/i, 'transformer'],
    [/ברק/i, 'lightning'],
    [/מתח מגע/i, 'touch'],
    [/כיבוי|טופס 3|תאורת חירום/i, 'fire'],
    [/רפואי/i, 'medical'],
    [/גנרטור/i, 'generator'],
    [/ממסר/i, 'relay'],
    [/שנאי/i, 'transformer'],
    [/מתח גבוה/i, 'hv'],
    [/אדמה|הארקה|סגולית/i, 'ground'],
    [/כבל|גידים|בידוד/i, 'cable'],
    [/מיוחדות/i, 'touch'],
    [/לוח|מתקן חשמל|מתקני חשמל|כללי|גמיש/i, 'panel'],
    [/משולב|טיוטות/i, 'drafts']
  ];
  function pick(text){
    for(var i = 0; i < RULES.length; i++) if(RULES[i][0].test(text)) return RULES[i][1];
    return 'folder';
  }
  function iconHtml(key, size){
    var ic = ICONS[key] || ICONS.folder;
    return '<span class="rt-ic" style="width:' + size + 'px;height:' + size + 'px;background:' + ic.c + ';"><svg viewBox="0 0 24 24" width="' + Math.round(size * .74) + '" height="' + Math.round(size * .74) + '" aria-hidden="true">' + ic.svg + '</svg></span>';
  }

  var css = '.rt-ic{display:inline-flex;align-items:center;justify-content:center;border-radius:10px;flex:0 0 auto;box-shadow:0 1px 3px rgba(0,0,0,.18);vertical-align:middle}'
    + '.rt-ic-wrap{display:inline-flex;align-items:center;gap:10px;min-width:0}'
    + '.draft-folder-btn .rt-ic-wrap,.form-type-folder .rt-ic-wrap{font-weight:700}';
  var st = document.createElement('style'); st.id = 'rtIconsCss'; st.textContent = css; document.head.appendChild(st);

  var TARGETS = '.draft-folder-btn > span:first-child, .form-type-folder > span:first-child, .header-rt-folder, .header-rt-folder-title, .folder-project-title';
  function decorate(el){
    if(!el || el.getAttribute('data-rtic')) return;
    // מחפשים את צומת הטקסט שמתחיל ב-📁
    for(var n = el.firstChild; n; n = n.nextSibling){
      if(n.nodeType === 3 && n.nodeValue.indexOf('📁') !== -1){
        var text = n.nodeValue.replace('📁', '').trim();
        var size = el.classList.contains('header-rt-folder-title') ? 30 : 34;
        var key = el.classList.contains('folder-project-title') ? 'folder' : pick(text);
        var wrap = document.createElement('span'); wrap.className = 'rt-ic-wrap';
        wrap.innerHTML = iconHtml(key, size) + '<span></span>';
        wrap.lastChild.textContent = text;
        el.replaceChild(wrap, n);
        el.setAttribute('data-rtic', key);
        return;
      }
    }
  }
  function run(){ try { document.querySelectorAll(TARGETS).forEach(decorate); } catch(e){ console.error('hotfix-icons', e); } }
  var pending = false;
  var mo = new MutationObserver(function(){ if(pending) return; pending = true; requestAnimationFrame(function(){ pending = false; run(); }); });
  function start(){ run(); mo.observe(document.body, { childList:true, subtree:true }); }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.__rtIcon = { pick: pick, html: iconHtml }; // לבדיקה
})();
