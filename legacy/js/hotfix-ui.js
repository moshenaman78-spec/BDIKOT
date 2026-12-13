/* hotfix-ui.js (2.2.554) — תיבות עם רקע כהה קבוע (#12161a) שלא מתאימות למצב הבהיר:
 * בדוח הגמיש "הטקסט המקורי" בחלון שיפור הניסוח הופיע בכתב כהה על רקע כהה ולא היה קריא.
 * הרקע עובר לצבע התיבות של ערכת הנושא (בהיר במצב בהיר, כהה במצב כהה) והטקסט לצבע הטקסט הרגיל. */
(function(){
  var css = '[style*="background:#12161a"]{background:var(--panel2)!important;}' +
            '[style*="background:#12161a"]:not([style*="color:"]){color:var(--text)!important;}';
  var s = document.createElement('style');
  s.id = 'shkUiFix';
  s.textContent = css;
  (document.head || document.documentElement).appendChild(s);
})();
