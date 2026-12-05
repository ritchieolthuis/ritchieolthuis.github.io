/* Drie puntjes met vertaling en parallel (tot vier kolommen), voor de vraagpagina's EN de zoekpagina.
   Per kolom: keuzeknop, kruisje en plusje, zoals in de app. Menu-opmaak en iconen komen uit /vragen/menu.js. */
(function () {
  'use strict';
  var URLS = { sv: '/data/sv.json', hsv: '/data/seo/hsv.json', nbg51: '/data/seo/nbg51.json', kjv: '/data/kjv.json' };
  var data = {};
  function bron(v) {
    if (!data[v]) data[v] = fetch(URLS[v]).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var o = {}; d.forEach(function (b) { o[b.code] = b; }); return o;
    }).catch(function (x) { delete data[v]; throw x; });
    return data[v];
  }
  /* Andere versnummering (Daniël 6): neem de verschuiving waarbij de tekst het meest op de SV lijkt. */
  function woorden(t) { var o = {}, n = 0; (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).forEach(function (w) { if (w.length > 3 && !o[w]) { o[w] = 1; n++; } }); return { o: o, n: n }; }
  function tekst(d, basis, v, m) {
    var a = +m[3], z = +(m[4] || m[3]), vs = d[m[1]].chapters[m[2] - 1].v, sv = basis[m[1]].chapters[m[2] - 1].v, beste = 0;
    if (v === 'hsv' || v === 'nbg51') {
      var score = function (s) { var tot = 0; for (var i = a; i <= z; i++) { var x = woorden(sv[i - 1]), y = woorden(vs[i - 1 + s]), g = 0; for (var w in x.o) if (y.o[w]) g++; tot += g / (x.n + y.n - g || 1); } return tot / (z - a + 1); };
      var top = score(0);
      [1, -1, 2, -2].forEach(function (s) { if (a + s >= 1 && z + s <= vs.length && score(s) > top + (beste ? 0 : 0.08)) { beste = s; top = score(s); } });
    }
    return vs.slice(a - 1 + beste, z + beste).join(' ');
  }
  var KRUIS = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var CHEV = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
  var K = '#onkVraag .onk-antw .onk-antw-v .onk-kop';
  var CSS = K + '{display:flex;align-items:center;gap:6px;margin-bottom:6px;font-style:normal;min-width:0}' +
    K + ' b,' + K + ' s{display:inline-flex;align-items:center;justify-content:center;height:26px;margin:0;padding:0;box-sizing:border-box;border:1px solid rgba(29,43,51,.2);border-radius:8px;background:rgba(29,43,51,.06);font-family:Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}' +
    K + ' b{gap:4px;min-width:0;padding:0 8px;color:#7d8a92;font-size:.68rem;font-weight:600;line-height:1;letter-spacing:.025em;text-transform:uppercase}' +
    K + ' b em{font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    K + ' s{flex:none;width:26px;color:#1d2b33}' + K + ' s[data-weg]{width:20px;height:20px;border-radius:5px;color:#7d8a92;background:transparent}' +
    '.onk-kop svg{flex:none;width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
    '.onk-kies{position:fixed;z-index:10000;min-width:200px;max-width:calc(100vw - 16px);overflow:hidden;background:#f4f6f7;border:1px solid rgba(29,43,51,.13);border-radius:16px;box-shadow:0 20px 25px -5px rgba(0,0,0,.1),0 8px 10px -6px rgba(0,0,0,.1)}' +
    '.onk-kies button{display:block;width:100%;border:0;background:transparent;padding:8px 14px;text-align:left;color:#1d2b33;font:400 14px/20px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.onk-kies button:hover{background:rgba(0,0,0,.05)}.onk-kies button.on{color:#29546C;font-weight:600}' +
    '@media(min-width:700px){#onkVraag .onk-par .onk-antw-v{display:grid;grid-template-columns:repeat(var(--kol),minmax(0,1fr));column-gap:22px;align-content:start}#onkVraag .onk-par .onk-antw-v>b{grid-column:1/-1;justify-self:start}#onkVraag .onk-antw.onk-breed{max-width:1200px}}' +
    '@media(max-width:699px){#onkVraag .onk-par .onk-antw-v>span+span{margin-top:12px}}';

  /* o: knop, blok, en, ver() = eerste vertaling, kies(v) = eerste vertaling wisselen, basisZelf = zelf de eerste kolom vullen, klaar(namen) */
  window.__onkParallel = function (o) {
    var M = window.__onkMenu, knop = o.knop, blok = o.blok;
    if (!M) return;
    var en = o.en, tx = function (nl, e) { return en ? e : nl; };
    var st = document.createElement('style'); st.textContent = M.css + CSS; document.head.appendChild(st);
    var alle = M.VS.map(function (x) { return x[0].toLowerCase(); });
    function naam(v) { return M.VS[alle.indexOf(v)]; }
    var TITEL = [['Vertaling', 'Translation'], ['Tweede vertaling', 'Second translation'], ['Derde vertaling', 'Third translation'], ['Vierde vertaling', 'Fourth translation']];
    /* extra = de kolommen naast de eerste */
    var q = new URLSearchParams(location.search).get('p'), opslag = '';
    try { opslag = localStorage.getItem('onk-par') || ''; } catch (x) {}
    var extra = (q !== null ? q : opslag).split(',').filter(function (v, i, l) { return URLS[v] && l.indexOf(v) === i; }).slice(0, 3);
    function kolommen() { var b = o.ver(); return [b].concat(extra.filter(function (v) { return v !== b; })); }
    function vrij() { var k = kolommen(); return alle.filter(function (v) { return k.indexOf(v) < 0; }); }
    function bewaar() {
      try { localStorage.setItem('onk-par', extra.join(',')); } catch (x) {}
      var u = new URLSearchParams(location.search);
      if (u.has('p')) { u.delete('p'); history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); }
    }
    function voegToe() { var v = vrij()[0]; if (v) { extra = kolommen().slice(1).concat(v); bewaar(); toon(); } }
    function zetKolom(i, v) {
      var k = kolommen();
      var j = k.indexOf(v); if (j >= 0) k[j] = k[i]; k[i] = v; /* al in een andere kolom = wisselen */
      extra = k.slice(1); bewaar(); if (i === 0 || j === 0) o.kies(k[0]);
      toon();
    }
    function weg(i) { extra = kolommen().slice(1); extra.splice(i - 1, 1); bewaar(); toon(); }

    function kop(span, kol, i) {
      var h = document.createElement('i'); h.className = 'onk-kop'; h.setAttribute('data-i', i);
      h.innerHTML = '<b role="button" tabindex="0"><em>' + naam(kol[i])[1] + '</em>' + CHEV + '</b>' +
        (i ? '<s role="button" tabindex="0" data-weg aria-label="' + tx('Deze kolom verwijderen', 'Remove this column') + '">' + KRUIS + '</s>' : '') +
        (i === kol.length - 1 && kol.length < alle.length ? '<s role="button" tabindex="0" data-plus aria-label="' + tx('Vertaalkolom toevoegen', 'Add a translation column') + '">' + PLUS + '</s>' : '');
      span.insertBefore(h, span.firstChild);
    }
    var beurt = 0;
    function toon() {
      var kol = kolommen(), par = kol.length > 1, sig = kol.join(',');
      var antw = blok.querySelector('.onk-antw');
      if (antw) { antw.classList.toggle('onk-par', par); antw.classList.toggle('onk-breed', kol.length > 2); antw.style.setProperty('--kol', kol.length); }
      if (o.klaar) o.klaar(kol.map(function (v) { return naam(v)[1]; }));
      var kaarten = [].slice.call(blok.querySelectorAll('.onk-antw-v')).filter(function (k) {
        return k.getAttribute('data-sig') !== sig && (par || k.hasAttribute('data-sig') || (o.basisZelf && kol[0] !== o.start));
      });
      if (!kaarten.length) return;
      var mijn = ++beurt;
      Promise.all(['sv'].concat(kol).map(bron)).then(function (d) {
        if (mijn !== beurt) return;
        kaarten.forEach(function (k) {
          var m = /ref=([A-Z0-9]+)\.(\d+)\.(\d+)(?:-(\d+))?/.exec(k.getAttribute('href') || ''); if (!m) return;
          [].slice.call(k.querySelectorAll('.onk-kop,.onk-kol')).forEach(function (x) { x.parentNode.removeChild(x); });
          var eerste = k.querySelector('span'); if (!eerste) return;
          if (o.basisZelf) { eerste.textContent = tekst(d[1], d[0], kol[0], m); k.href = k.getAttribute('href').replace(/([?&]v=)[a-z0-9]+/, '$1' + kol[0]); }
          if (par) {
            kop(eerste, kol, 0);
            kol.slice(1).forEach(function (v, j) {
              var s = document.createElement('span'); s.className = 'onk-kol'; s.textContent = tekst(d[j + 2], d[0], v, m);
              k.appendChild(s); kop(s, kol, j + 1);
            });
          }
          k.setAttribute('data-sig', sig);
        });
      }).catch(function () {});
    }

    var menu = document.createElement('div'); menu.className = 'onk-mm'; menu.setAttribute('role', 'menu'); document.body.appendChild(menu);
    var zicht = -1;
    var lijst = document.createElement('div'); lijst.className = 'onk-kies'; lijst.hidden = true; document.body.appendChild(lijst);
    function kiesLijst(anker, i) {
      var kol = kolommen();
      lijst.innerHTML = alle.map(function (v) { return '<button type="button" data-v="' + v + '"' + (v === kol[i] ? ' class="on"' : '') + '>' + naam(v)[1] + '</button>'; }).join('');
      lijst.hidden = false;
      var r = anker.getBoundingClientRect();
      lijst.style.left = Math.max(8, Math.min(r.left, innerWidth - lijst.offsetWidth - 8)) + 'px';
      lijst.style.top = (r.bottom + 4 + lijst.offsetHeight < innerHeight ? r.bottom + 4 : Math.max(8, r.top - 4 - lijst.offsetHeight)) + 'px';
      lijst.onclick = function (e) { e.stopPropagation(); var b = e.target.closest('button'); if (!b) return; lijst.hidden = true; zetKolom(i, b.getAttribute('data-v')); };
    }
    addEventListener('scroll', function () { lijst.hidden = true; }, true);
    function rij(ic, titel, sub, act, aan, verder) { return '<button type="button" data-act="' + act + '"' + (aan ? ' class="on"' : '') + '><span class="onk-mm-ic">' + ic + '</span><span class="onk-mm-t">' + titel + '<small>' + sub + '</small></span>' + (verder ? M.I.go : aan ? M.I.chk : '') + '</button>'; }
    function teken() {
      var kol = kolommen(), par = kol.length > 1;
      if (zicht < 0) {
        var uit = rij(M.I.vt, tx(TITEL[0][0], TITEL[0][1]), naam(kol[0])[0], 'v0', false, true) + '<hr>' +
          rij(M.I.par, 'Parallel', tx('Vertalingen naast elkaar', 'Translations side by side'), 'par', par, false);
        kol.slice(1).forEach(function (v, j) { uit += rij(M.I.vt, tx(TITEL[j + 1][0], TITEL[j + 1][1]), naam(v)[0], 'v' + (j + 1), false, true); });
        if (par && kol.length < alle.length) uit += rij(PLUS, tx('Vertaling toevoegen', 'Add translation'), tx(TITEL[kol.length][0], TITEL[kol.length][1]), 'plus', false, false);
        menu.innerHTML = uit;
        return;
      }
      var kies = alle;
      menu.innerHTML = '<button type="button" data-act="terug" class="onk-mm-back"><span class="onk-mm-ic">' + M.I.back + '</span><span class="onk-mm-t">' + tx(TITEL[zicht][0], TITEL[zicht][1]) + '</span></button><hr>' +
        kies.map(function (v) { return '<button type="button" data-kies="' + v + '"' + (v === kol[zicht] ? ' class="on"' : '') + '><span class="onk-mm-t">' + naam(v)[1] + '<small>' + naam(v)[0] + '</small></span>' + M.I.chk + '</button>'; }).join('');
    }
    function zet(open, anker, welk) {
      lijst.hidden = true;
      menu.classList.toggle('open', open); knop.classList.toggle('on', open && !anker); if (!open) return;
      zicht = welk === undefined ? -1 : welk; teken();
      var r = (anker || knop).getBoundingClientRect();
      menu.style.width = Math.min(260, innerWidth - 16) + 'px';
      menu.style.left = anker ? Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px' : 'auto';
      menu.style.right = anker ? 'auto' : Math.max(8, innerWidth - r.right) + 'px';
      menu.style.maxHeight = (innerHeight - 16) + 'px'; menu.style.overflowY = 'auto';
      menu.style.top = (anker ? Math.max(8, Math.min(r.bottom + 6, innerHeight - menu.offsetHeight - 8)) : r.bottom + 8) + 'px';
    }
    knop.innerHTML = M.I.dots;
    knop.addEventListener('click', function (e) { e.stopPropagation(); zet(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest('button'); if (!b) return;
      var act = b.getAttribute('data-act'), k = b.getAttribute('data-kies');
      if (k) { var i = zicht; zet(false); zetKolom(i, k); return; }
      if (act === 'par') { extra = kolommen().length > 1 ? [] : [o.ver() === 'hsv' ? 'sv' : 'hsv']; bewaar(); toon(); }
      else if (act === 'plus') voegToe();
      else if (act === 'terug') zicht = -1;
      else zicht = +act.slice(1);
      teken();
    });
    /* klikken op de knoppen boven een kolom (die staan in de verskaart, dus de link mag niet openen) */
    document.addEventListener('click', function (e) {
      var k = e.target.closest && e.target.closest('.onk-kop'); if (!k || !blok.contains(k)) return;
      e.preventDefault(); e.stopPropagation();
      var i = +k.getAttribute('data-i'), t = e.target.closest('b,s'); if (!t) return;
      if (t.hasAttribute('data-plus')) { zet(false); voegToe(); }
      else if (t.hasAttribute('data-weg')) { zet(false); weg(i); }
      else { zet(false); kiesLijst(t, i); }
    }, true);
    document.addEventListener('click', function () { zet(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zet(false); });
    new MutationObserver(toon).observe(blok, { childList: true, subtree: true });
    toon();
  };
})();
