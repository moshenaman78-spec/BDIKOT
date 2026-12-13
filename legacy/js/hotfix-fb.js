/* תוספת 11.12.2026 — סנכרון Fireberry:
   1) בחלון "סיום ושליחה (Fireberry)" תיבת "סנכרן ל-Fireberry" הייתה כבויה כברירת מחדל, ואז "שלח וסנכרן"
      רק פתח הדפסה ולא שלח כלום ל-Fireberry. עכשיו היא מסומנת אוטומטית כשפותחים את החלון.
   2) ה-PDF שנשלח לכרטיס הלקוח נבנה עכשיו כמו ב"שלח PDF בוואטסאפ" (עמודי A4 מסודרים) במקום תמונה
      אחת ארוכה שנחתכה לעמודים — גם יציב יותר בדוחות ארוכים עם תמונות. */
(function(){
  if(typeof openFireberryFinalizeModal === 'function'){
    var origOpenFb = openFireberryFinalizeModal;
    openFireberryFinalizeModal = function(){
      try{ fireberrySyncEnabled = true; fireberrySyncResult = null; }catch(e){}
      return origOpenFb.apply(this, arguments);
    };
  }
  if(typeof buildReportPdfBase64 === 'function'){
    var origPdfB64 = buildReportPdfBase64;
    buildReportPdfBase64 = async function(){
      if(typeof window.buildSharePdfFile !== 'function') return origPdfB64.apply(this, arguments);
      var file = await window.buildSharePdfFile();
      var bytes = new Uint8Array(await file.arrayBuffer());
      var bin = '';
      for(var i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      return btoa(bin);
    };
  }
})();
