/* דוח כללי — רשימות בחירה כמו בסרטון (מתווספות לרשימות הקיימות; שום ערך קיים לא נמחק),
   וציוד נבדק: שם הציוד / סוג הציוד עם רשימת בחירה, ושדות שאין בסרטון בקיפול "שדות נוספים". */
(function(){
  // סדר האפשרויות כמו בסרטון: קודם הרשימה מהסרטון (בסדר שלה), אחריה אפשרויות קיימות נוספות, ו"אחר" בסוף.
  function norm(x){ return String(x).toLowerCase().replace(/\s+/g, ''); }
  function ordered(base, vlf){
    base = (base || []).map(String); var out = [], used = {};
    vlf.forEach(function(v){ if(v === 'אחר') return; var hit = null; base.forEach(function(b){ if(!hit && norm(b) === norm(v)) hit = b; }); var val = hit || v; if(!used[norm(val)]){ used[norm(val)] = 1; out.push(val); } });
    base.forEach(function(b){ if(b !== 'אחר' && !used[norm(b)]){ used[norm(b)] = 1; out.push(b); } });
    if(base.indexOf('אחר') > -1 || vlf.indexOf('אחר') > -1) out.push('אחר');
    return out;
  }
  function inPlace(arr, vlf){ try { if(Array.isArray(arr)){ var o = ordered(arr, vlf); arr.splice.apply(arr, [0, arr.length].concat(o)); } } catch(e){} }
  var CUR = ['10','16','20','25','32','40','50','63','80','100','125','160','200','250','315','400','630','800','1000','1250','1600','2000','2500','3200','4000'];
  var L = {
    supplySource: ['בלתי חיוני','בלתי חיוני מוזן ממונה חברת חשמל','בלתי חיוני מוזן משנאי','חיוני','סופר חיוני','גנרטור','לוח אל פסק','UPS','מערכת החלפה חברת חשמל גנרטור'],
    cableType: ['N2XY','NA2XY','NYY','NAYY','NHXHXFE','H07RN-F','N2XBY','RVK/Cu','אחר'],
    crossSection: ['3x2.5','3x4','3x6','3x10','3x16','5x2.5','5x4','5x6','5x10','5x16','5x25','5x35','4x2.5','4x4','4x6','4x10','4x16','4x25','4x35','4x50','4x70','4x95','4x120','4x150','4x185','4x240','4x300','3x25+16','3x35+16','3x50+25','3x70+35','3x95+50','3x120+70','3x150+70','3x185+95','3x240+120','3x300+150','3x(1x150)','3x(1x185)','3x(1x240)','3x(1x300)','4x(1x120)','4x(1x150)','4x(1x185)','4x(1x240)','4x(1x300)'],
    groundCrossSection: ['10','16','25','35','50','70','95','120','150','185','240','300','ללא מוליך הארקה'],
    groundConductorType: ['NA2XY','N2XY','CU/PVC','AL/PVC','Cu','RVK/Cu','אחר'],
    parallelCables: ['1','2','3','4','5','6','7','8','9','10','11'],
    parallelGroundConductors: ['1','2','3','4','5','6','7','8'],
    boardType: ['סוג 1','סוג 2'],
    boardStandard: ['בהתאם לתקן','מסומן בתו תקן','ללא תקן'],
    'changeoverSystem.type': ['ידנית 2P','ממונעת 3P','מגענים 3P','ידנית 3P','ממונעת 4P','ידנית 4P','מגענים 4P'],
    mainBreakerSize: CUR, connectionSize: CUR, 'powerSource.breakerSize': CUR
  };
  if(typeof selectWithCustom === 'function'){
    var osw = selectWithCustom;
    selectWithCustom = function(label, path, value, options){
      try {
        if(typeof path === 'string' && path.indexOf('generalElectricalInspectionReport.installations.') === 0){
          for(var k in L){ if(path.slice(-(k.length + 1)) === '.' + k){ var a = Array.prototype.slice.call(arguments); a[3] = ordered(options, L[k]); return osw.apply(this, a); } }
        }
      } catch(e){}
      return osw.apply(this, arguments);
    };
  }
  try { inPlace(INSTALLATION_STATUS_OPTIONS, ['קיים','לא קיים']); } catch(e){}
  try { inPlace(GENERAL_BREAKER_TYPE_OPTIONS, ['נתיך','מנתק בעומס','MCB Type B','MCB Type C','PKZM','MCCB','MCCB + RCD','ACB','RCD','מתנע טרמו-מגנטי','אחר']); } catch(e){}
  try { inPlace(BREAKER_MANUFACTURER_OPTIONS, ['ABB','AEG','ALLEN BRADLEY','CHINT','CULTER HUMMER','EATON','FAZ','F&G','GENERAL ELECTRIC','HAGER','HIMEL','LEGRAND','MERLIN GERIN','MOELLER','NISKO','RS','SACE','SCHNEIDER ELECTRIC','SIEMENS','SOCOMEC','SUSSOL','TECHNOELECTRIC','TELERGON','VEGA']); } catch(e){}

  if(typeof render !== 'function') return;
  var EQUIP = ['מערכת אל פסק','מנוע חשמלי','משאבה','מדחס','מאוורר','מזגן','שנאי','ממיר תדר','מערכת בקרה','תאורה','בריכה','ציוד מטלטל','גנרטור','עמדת טעינה','אחר'];
  function ensureList(id, items){
    if(document.getElementById(id)) return;
    var dl = document.createElement('datalist'); dl.id = id;
    dl.innerHTML = items.map(function(x){ return '<option value="' + escapeAttr(x) + '">'; }).join('');
    document.body.appendChild(dl);
  }
  function post(){
    try {
      if(getReportType() !== 'GENERAL') return;
      ensureList('g6-equip-names', EQUIP); ensureList('g6-equip-types', ['סוג 1','סוג 2']);
      document.querySelectorAll('input[data-textpath$=".name"][data-textpath*=".testedEquipment.items."]').forEach(function(inp){
        if(inp.getAttribute('data-g6')) return; inp.setAttribute('data-g6', '1');
        inp.setAttribute('list', 'g6-equip-names'); inp.placeholder = 'בחר שם ציוד';
        var base = inp.getAttribute('data-textpath').replace(/\.name$/, '');
        var t = document.querySelector('input[data-textpath="' + base + '.type"]'); if(t){ t.setAttribute('list', 'g6-equip-types'); t.placeholder = 'בחר סוג'; }
        var grid = inp.closest('.grid2'); if(!grid) return;
        var card = grid.parentNode;
        var more = document.createElement('details');
        more.style.cssText = 'margin:8px 0; border:1px dashed var(--line, #c9d3dd); border-radius:10px; padding:6px 10px;';
        more.innerHTML = '<summary style="cursor:pointer; font-size:12.5px; font-weight:700;">שדות נוספים לציוד (אופציונלי)</summary><div class="grid2"></div>';
        var mg = more.querySelector('.grid2'), any = false;
        ['manufacturer','yearOfManufacture','ratedVoltage','ratedCurrent','power','location'].forEach(function(k){
          var x = document.querySelector('[data-textpath="' + base + '.' + k + '"]'); var f = x && x.closest('.field');
          if(f){ if(x.value) any = true; mg.appendChild(f); }
        });
        ['description','notes'].forEach(function(k){
          var x = document.querySelector('[data-textpath="' + base + '.' + k + '"]'); var f = x && x.closest('.field');
          if(f){ if(x.value) any = true; more.appendChild(f); }
        });
        if(any) more.open = true;
        grid.parentNode.insertBefore(more, grid.nextSibling);
      });
    } catch(err){ console.error('gen6', err); }
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); post(); return r; };
  setTimeout(post, 0);
})();

/* "בחר סוג בדיקה להוספה" — שמות וסדר בדיוק כמו בסרטון (הערכים עצמם לא משתנים) */
(function(){
  if(typeof render !== 'function') return;
  var ORDER = ['מפסק מגן','ממסר זליגה','התנגדות בידוד','לולאת תקלה','רציפות','כיוון סיבוב','הארקה','הימצאות תכניות','ניתוק חירום','שלטי יציאה ותאורת חירום','מערכת החלפה','מקבילות פאזות','מתח','מתח מגע','התנגדות למסה הכללית של האדמה','התאמת חתך מוליכים','שילוט','ניקיון','חיבורים','מבנה לוח ודלתות','כבל מתח גבוה','לוח מתח גבוה','שנאי מתח גבוה','גנרטור מתח גבוה','הגנות מתח גבוה','טיפול מתח גבוה','אתר רפואי קבוצה 1','אתר רפואי קבוצה 2','סעיף מותאם'];
  var RENAME = { 'ממסר זליגה / מפסק משולב פחת':'ממסר זליגה', 'מקביליות פאזות':'מקבילות פאזות', '__more__':'סעיף מותאם' };
  function fix(){
    try {
      document.querySelectorAll('select.gen-addtest-end').forEach(function(sel){
        if(sel.getAttribute('data-g6o')) return; sel.setAttribute('data-g6o', '1');
        var opts = Array.prototype.slice.call(sel.options), first = opts.shift();
        opts = opts.filter(function(o){ if(o.value === 'שקע מותאם'){ o.remove(); return false; } return true; });
        opts.forEach(function(o){ var n = RENAME[o.value] || RENAME[o.textContent.trim()]; if(n) o.textContent = n; });
        opts.sort(function(a, b){
          var ia = ORDER.indexOf(a.textContent.trim()), ib = ORDER.indexOf(b.textContent.trim());
          return (ia < 0 ? 900 : ia) - (ib < 0 ? 900 : ib);
        });
        opts.forEach(function(o){ sel.appendChild(o); });
        sel.insertBefore(first, sel.firstChild); sel.value = '';
      });
    } catch(e){}
  }
  var orig = render;
  render = function(){ var r = orig.apply(this, arguments); fix(); return r; };
  setTimeout(fix, 0);
})();
