/*
 * generator-pdf.js — הדפסה / PDF לדוח "בדיקת גנרטור".
 * באג שנמצא בבדיקה המקיפה: לדוח הגנרטור יש עורך מלא, אבל לא הייתה לו פונקציית הדפסה — ה-PDF נפל
 * לברירת המחדל והדפיס דוח "בדיקת התנגדות סגולית של הקרקע" (ריק) במקום נתוני הגנרטור.
 * כאן: PDF מלא לפי סדר העורך — פרטי בדיקה, כל גנרטור (פרטים, הארקות, מערכת החלפה, כבלים ומפסקים
 * כולל הגנות, לולאת תקלה, בידוד, רציפות, מתחים ותדר, תמונות), לוח מוזן, סנכרון, בדיקות ויזואליות,
 * הסתייגויות ומסקנות. עמוד השער, הצהרת החשמלאי, האישור ותמונות כלליות — כמו בכל הדוחות.
 * נטען אחרי app.js; לא משנה את app.js.
 */
(function () {
  'use strict';
  if (typeof buildReportBlocks !== 'function') return;
  var E = function (v) { return escapeHtml(String(v == null ? '' : v)); };
  var kv = function (rows, title) { rows = rows.filter(function (r) { return r[1] !== '' && r[1] != null; }); return rows.length ? printCompact2ColTable(rows.map(function (r) { return [r[0], String(r[1])]; }), title) : ''; };
  function st(v) {
    if (!v) return '';
    if (v === 'תקין') return '<span class="status-ok">✓ תקין</span>';
    if (v === 'לא תקין') return '<span class="status-bad">✕ לא תקין</span>';
    return '<span class="status-na">' + E(v) + '</span>';
  }
  function table(head, rows) {
    if (!rows.length) return '';
    return '<table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  }
  function prot(p) {
    if (!p) return '';
    var on = ['L', 'I', 'Io', 'Ii', 'S', 'Ir', 'Isd'].filter(function (k) { return p[k] && (p[k].enabled || p[k].value); });
    return on.map(function (k) { return k + (p[k].value ? ' = ' + p[k].value : ''); }).join(' · ');
  }
  function genBlocks(photoStart) {
    var gr = state.generatorReport || {}, out = [], photoNo = photoStart || 1;
    var head = kv([['סוג הבדיקה', gr.inspectionType], ['קיום היתר לגנרטור', gr.permit], ['מלווה הבדיקה', gr.accompaniedBy]], '');
    if (head) out.push({ level: 1, sectionKey: 'gen-details', title: 'פרטי בדיקה', html: '<h2>פרטי בדיקה</h2>' + head });

    (gr.generators || []).forEach(function (g, i) {
      var name = g.displayName || ('גנרטור ' + (i + 1));
      var key = 'gen-unit-' + i, h = '';
      h += kv([['יצרן הגנרטור', g.manufacturer], ['סוג/דגם הגנרטור', g.generatorType], ['מספר סידורי גנרטור', g.generatorSerial], ['יצרן מנוע', g.engineManufacturer],
        ['דגם מנוע', g.engineModel], ['מספר סידורי מנוע', g.engineSerial], ['דגם מחולל', g.alternatorModel], ['מספר סידורי מחולל', g.alternatorSerial],
        ['שנת ייצור', g.yearOfManufacture], ['הספק הגנרטור', g.power], ['יעוד הגנרטור', g.purpose]], 'פרטי הגנרטור');
      h += kv([['מיקום איפוס — גנרטור', g.resetLocation], ['מיקום איפוס — חח"י', g.iecResetLocation],
        ['חתך הארקת שיטה', g.systemGroundingSection], ['מיקום הארקת שיטה', g.systemGroundingLocation], ['מוליכי הארקת שיטה במקביל', g.systemGroundingParallel],
        ['חתך הארקת הגנה', g.protectionGroundingSection], ['מיקום הארקת הגנה', g.protectionGroundingLocation], ['מוליכי הארקת הגנה במקביל', g.protectionGroundingParallel],
        ['קטבים — מערכת החלפה', g.changeoverPoles], ['סוג מערכת ההחלפה', g.changeoverType], ['שיטת הגנה — חברת חשמל', g.iecProtection], ['שיטת הגנה — גנרטור', g.genProtection]], 'איפוס, הארקות ומערכת החלפה');
      var cb = g.cableAndBreakers || {};
      h += kv([['כבלים במקביל', cb.parallelCables], ['חתך כבל', cb.cableCrossSection], ['סוג כבל', cb.cableType],
        ['חתך מוליך הארקה', cb.groundingConductorSection], ['סוג מוליך הארקה', cb.groundingConductorType], ['מוליכי הארקה במקביל', cb.groundingParallel],
        ['מפסק ראשי — גודל', cb.mainBreakerSize], ['מפסק ראשי — סוג', cb.mainBreakerType], ['מפסק ראשי — שם', cb.mainBreakerName], ['מפסק ראשי — יצרן', cb.mainBreakerCompany], ['מפסק ראשי — הגנות', prot(cb.mainProtections)],
        ['מפסק הזנה — גודל', cb.feederBreakerSize], ['מפסק הזנה — סוג', cb.feederBreakerType], ['מפסק הזנה — שם', cb.feederBreakerName], ['מפסק הזנה — יצרן', cb.feederBreakerCompany], ['מפסק הזנה — הגנות', prot(cb.feederProtections)]], 'כבלים ומפסקים');
      var loop = (g.loopTests || []).filter(function (r) { return r.impedance || r.current || r.status || r.notes; })
        .map(function (r) { return [E(r.point), r.impedance ? '<span dir="ltr">' + E(r.impedance + ' ' + (r.impedanceUnit || '')) + '</span>' : '', r.current ? '<span dir="ltr">' + E(r.current + ' ' + (r.currentUnit || '')) + '</span>' : '', st(r.status), E(r.notes)]; });
      if (loop.length) h += '<h3>בדיקת לולאת תקלה</h3>' + table(['נקודה', 'עכבה', 'זרם קצר', 'תוצאה', 'הערות'], loop);
      var ins = (g.insulationTests || []).filter(function (r) { return r.value || r.status; })
        .map(function (r) { return [E(r.point), r.value ? '<span dir="ltr">' + E(r.value + ' ' + (r.unit || '')) + '</span>' : '', st(r.status)]; });
      if (ins.length) h += '<h3>בדיקת התנגדות בידוד</h3>' + table(['נקודה', 'התנגדות', 'תוצאה'], ins);
      var cont = (g.continuityTests || []).filter(function (r) { return r.value || r.status || r.notes; })
        .map(function (r) { return [E(r.point), r.value ? '<span dir="ltr">' + E(r.value + ' ' + (r.unit || '')) + '</span>' : '', st(r.status), E(r.notes)]; });
      if (cont.length) h += '<h3>בדיקת רציפות</h3>' + table(['נקודה', 'התנגדות', 'תוצאה', 'הערות'], cont);
      var vf = g.voltageFrequency || {};
      h += kv([['L1-N', vf.L1N], ['L2-N', vf.L2N], ['L3-N', vf.L3N], ['L1-PE', vf.L1PE], ['L2-PE', vf.L2PE], ['L3-PE', vf.L3PE],
        ['L1-L2', vf.L1L2], ['L2-L3', vf.L2L3], ['L1-L3', vf.L1L3], ['תדר (Hz)', vf.frequency], ['כיוון סיבוב', vf.rotationDirection]], 'מתחים ותדר');
      h += printSectionNotesBlock(g.sectionNotes);
      if (g.photos && g.photos.length) { h += '<h3>תמונות</h3>' + printPhotos(g.photos, photoNo); photoNo += g.photos.length; }
      if (h) out.push({ level: 1, sectionKey: key, title: name, html: '<h2>' + E(name) + '</h2>' + h });
    });

    var pf = gr.panelFedByGenerator || {};
    if (pf.enabled) {
      var ph = kv([['שם הלוח', pf.panelName], ['מספר עבודה', pf.workNumber], ['סוג לוח', pf.panelType], ['תקן הלוח', pf.panelStandard],
        ['גילוי', pf.discovery], ['ניתוק', pf.disconnection], ['כיבוי', pf.shutdown], ['שילוט', pf.signage]], '') + printSectionNotesBlock(pf.sectionNotes);
      if (ph) out.push({ level: 1, sectionKey: 'gen-panel', title: 'לוח חשמל מוזן מגנרטור', html: '<h2>לוח חשמל מוזן מגנרטור' + (pf.panelName ? ' — ' + E(pf.panelName) : '') + '</h2>' + ph });
    }
    var checks = function (list) { return (list || []).filter(function (r) { return r.status || r.notes; }).map(function (r, j) { return [String(j + 1), E(r.description), st(r.status), E(r.notes)]; }); };
    if (gr.syncEnabled) {
      var sc = checks(gr.syncChecks);
      if (sc.length || gr.syncChecksSectionNotes) out.push({ level: 1, sectionKey: 'gen-sync', title: 'בדיקות סנכרון', html: '<h2>בדיקות סנכרון</h2>' + table(['#', 'פירוט הבדיקה', 'תוצאה', 'הערות'], sc) + printSectionNotesBlock(gr.syncChecksSectionNotes) });
    }
    var vc = checks(gr.visualChecks);
    if (vc.length || gr.visualChecksSectionNotes) out.push({ level: 1, sectionKey: 'gen-visual', title: 'בדיקות ויזואליות וכלליות', html: '<h2>בדיקות ויזואליות וכלליות</h2>' + table(['#', 'פירוט הבדיקה', 'תוצאה', 'הערות'], vc) + printSectionNotesBlock(gr.visualChecksSectionNotes) });
    var notes = (gr.reservationNotes || []).filter(function (n) { return n && String(n).trim(); });
    if (notes.length) out.push({ level: 1, sectionKey: 'gen-reservations', title: 'הערות/הסתייגויות', html: '<h2>הערות/הסתייגויות</h2>' + notes.map(function (n, j) { return '<p style="font-size:12px; margin:4px 0;">' + (j + 1) + '. ' + E(n) + '</p>'; }).join('') });
    var opt = (typeof GENERATOR_CONCLUSION_OPTIONS !== 'undefined' ? GENERATOR_CONCLUSION_OPTIONS : []).filter(function (o) { return o.key === gr.conclusionKey; })[0];
    var conc = gr.conclusionKey === 'free' ? gr.conclusionFreeText : (opt ? opt.text : '');
    if (conc || gr.conclusionJustification) {
      var cls = gr.conclusionKey === 'approved' ? 'approval-ok' : (gr.conclusionKey === 'not_approved' ? 'approval-bad' : 'approval-warn');
      out.push({ level: 1, sectionKey: 'gen-conclusion', title: 'מסקנות', html: '<h2>מסקנות</h2>' + (conc ? '<div class="approval-banner ' + cls + '">' + E(conc) + '</div>' : '') +
        (gr.conclusionJustification ? '<p style="font-size:12px;"><b>נימוק:</b> ' + E(gr.conclusionJustification) + '</p>' : '') });
    }
    return out;
  }
  var orig = buildReportBlocks;
  buildReportBlocks = function () {
    var blocks = orig.apply(this, arguments);
    try {
      if (getReportType() !== 'GENERATOR' || !Array.isArray(blocks)) return blocks;
      var first = -1, kept = [];
      blocks.forEach(function (b) { if (b && /^soil-/.test(b.sectionKey || '')) { if (first < 0) first = kept.length; } else kept.push(b); });
      var gb = genBlocks(1);
      var at = first;
      if (at < 0) { at = kept.findIndex(function (b) { return b && /^(protection|approval|general-photos|ai-summary)/.test(b.sectionKey || ''); }); if (at < 0) at = kept.length; }
      kept.splice(at, 0, ...gb);
      return kept;
    } catch (e) { return blocks; }
  };
  try { window.__shkGeneratorPdf = true; } catch (e) { /* */ }
})();
