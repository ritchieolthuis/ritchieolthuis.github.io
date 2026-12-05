/* Losse vraagpagina's: eerste vertaling kiezen; het menu en parallel lezen zitten in /vragen/parallel.js. */
(function () {
  'use strict';
  var knop = document.getElementById('dots');
  if (!knop || !window.__onkParallel) return;
  var en = document.documentElement.lang === 'en', eigen = en ? 'kjv' : 'sv';
  function lees(k) { try { return localStorage.getItem(k) || ''; } catch (x) { return ''; } }
  var ver = [new URLSearchParams(location.search).get('v'), lees('onk-vraag-ver-' + eigen), en ? '' : lees('bible-default-version'), eigen]
    .filter(function (v) { return /^(sv|hsv|nbg51|kjv)$/.test(v || ''); })[0];
  window.__onkParallel({
    knop: knop, blok: document.getElementById('onkVraag'), en: en, start: eigen, basisZelf: true,
    ver: function () { return ver; },
    kies: function (v) { ver = v; try { localStorage.setItem('onk-vraag-ver-' + eigen, v); } catch (x) {} },
    klaar: function (namen) {
      var n = document.querySelector('.vnaam'); if (!n) return;
      var tot = namen.slice(0, -1).join(', ');
      var zin = tot ? tot + (en ? ' and the ' : ' en de ') + namen[namen.length - 1] : namen[0];
      if (n.textContent !== zin) n.textContent = zin; /* altijd zetten = eindeloze lus via de MutationObserver */
    }
  });
})();
