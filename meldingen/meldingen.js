/* Meldingen: de pagina onder Profiel (tab "Meldingen") en de voorkeuren per soort.
   Bron van waarheid voor de voorkeuren: bible_push_prefs.kinds (per account, RLS op eigen rij).
   Ontbrekende soort = aan. De server (bible_push_fire) leest dezelfde voorkeuren voor de telefoon-melding.
   De bel (ONK-BEL in bible.js) en de pop-up voor livestreams lezen window.__onkMeldKinds.
   Laadregel staat in bible.js (blok ONK-MELD). Niet live gezet zonder verhoging van de tag. */
(function () {
  if (window.__onkMeldMod) return;
  window.__onkMeldMod = 1;

  // Alle soorten meldingen die de app kan tonen. push = gaat ook naar de telefoon (zie bible_push_fire).
  var SOORTEN = [
    { k: 'message', push: true, nl: 'Berichten', en: 'Messages',
      dNl: 'Iemand stuurt je een bericht', dEn: 'Someone sends you a message' },
    { k: 'reply', push: false, nl: 'Reacties', en: 'Replies',
      dNl: 'Iemand reageert op wat jij schreef', dEn: 'Someone replies to what you wrote' },
    { k: 'encourage', push: true, nl: 'Aanmoedigingen', en: 'Encouragements',
      dNl: 'Iemand moedigt je aan', dEn: 'Someone encourages you' },
    { k: 'friend_post', push: true, nl: 'Vrienden', en: 'Friends',
      dNl: 'Iemand die je volgt plaatst iets', dEn: 'Someone you follow posts something' },
    { k: 'channel_post', push: true, nl: 'Groepen', en: 'Groups',
      dNl: 'Nieuwe berichten in groepen die je volgt', dEn: 'New posts in groups you follow' },
    { k: 'plan', push: false, nl: 'Leesplannen', en: 'Reading plans',
      dNl: 'Uitnodigingen en berichten in je leesgroep', dEn: 'Invitations and messages in your reading group' },
    { k: 'badge', push: true, nl: 'Badges', en: 'Badges',
      dNl: 'Lezer van de maand en andere badges', dEn: 'Reader of the month and other badges' },
    { k: 'live', push: false, nl: 'Live', en: 'Live',
      dNl: 'De Samenkomst is live', dEn: 'De Samenkomst is live' },
    { k: 'verse', push: false, nl: 'Vers van de dag', en: 'Verse of the day',
      dNl: 'Het vers van vandaag', dEn: "Today's verse" }
  ];

  var SB_WACHT = 60;
  var kinds = null;        // null = nog niet geladen
  var dev = null;          // status van dit toestel (bijbelPush.status)
  var bezig = false;
  var fout = '';

  function en() {
    try {
      var l = window.__onkLocale || localStorage.getItem('bible-locale');
      return String(l || '').indexOf('en') === 0;
    } catch (e) { return false; }
  }
  function T(nl, e) { return en() ? e : nl; }

  function sb() { return window.__onkSb && window.__onkSb.auth ? window.__onkSb : null; }

  function sessieUser() {
    var c = sb();
    if (!c) return Promise.resolve(null);
    return c.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      return s && s.user ? s.user : null;
    }).catch(function () { return null; });
  }

  function huidige() { return kinds || {}; }

  // Toestel-id: per browser of app op het beginscherm, vast in localStorage.
  function toestelId() {
    try {
      var k = 'onk-toestel-id', v = localStorage.getItem(k);
      if (!v) {
        v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2));
        localStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return ''; }
  }
  function toestelNaam() { var t = toestel(); return t.naam + ', ' + (t.zelf ? T('app', 'app') : t.browser); }
  function kopie(o) { var c = {}; if (o) Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }

  // Account-keuze (bible_push_prefs) en toestel-keuze (bible_device_prefs). Het toestel wint.
  var accountKeuzes = {}, toestelKeuzes = null, toestelSleutel = '';
  function samenvoegen() {
    var o = kopie(accountKeuzes);
    if (toestelKeuzes) Object.keys(toestelKeuzes).forEach(function (k) { o[k] = toestelKeuzes[k]; });
    return o;
  }
  function publiceer() {
    kinds = samenvoegen();
    window.__onkMeldKinds = kinds;
    window.dispatchEvent(new Event('onk-meld-prefs'));
    vernieuwPagina();
  }

  function laadVoorkeuren(tries) {
    var c = sb();
    if (!c) { if (tries < SB_WACHT) setTimeout(function () { laadVoorkeuren(tries + 1); }, 1000); return; }
    sessieUser().then(function (u) {
      if (!u) { if (tries < SB_WACHT) setTimeout(function () { laadVoorkeuren(tries + 1); }, 1000); return; }
      toestelSleutel = toestelId();
      return Promise.all([
        c.from('bible_push_prefs').select('kinds').eq('user_id', u.id).maybeSingle(),
        c.from('bible_device_prefs').select('kinds').eq('user_id', u.id).eq('device_id', toestelSleutel).maybeSingle()
      ]).then(function (rs) {
        accountKeuzes = (rs[0] && rs[0].data && rs[0].data.kinds) || {};
        toestelKeuzes = (rs[1] && rs[1].data && rs[1].data.kinds) || null;
        publiceer();
      });
    }).catch(function () {});
  }

  // Opslaan: de volledige keuze van dit toestel in één rij. Bij een fout gaat de keuze terug.
  function bewaar(nieuw, vorig) {
    return sessieUser().then(function (u) {
      if (!u) throw new Error('login');
      return sb().from('bible_device_prefs').upsert(
        { user_id: u.id, device_id: toestelSleutel || toestelId(), name: toestelNaam(), kinds: nieuw, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,device_id' }
      );
    }).then(function (res) {
      if (res && res.error) throw res.error;
    }).catch(function () {
      toestelKeuzes = vorig;
      fout = T('Opslaan lukt nu niet. Probeer het opnieuw.', 'Saving does not work right now. Try again.');
      publiceer();
    });
  }

  function zet(k, aan) {
    var vorig = toestelKeuzes ? kopie(toestelKeuzes) : null;
    var nieuw = samenvoegen();
    nieuw[k] = aan;
    toestelKeuzes = kopie(nieuw);
    fout = '';
    publiceer();
    bewaar(nieuw, vorig);
  }

  function zetAlles(aan) {
    var vorig = toestelKeuzes ? kopie(toestelKeuzes) : null;
    var nieuw = {};
    SOORTEN.forEach(function (x) { nieuw[x.k] = aan; });
    toestelKeuzes = kopie(nieuw);
    fout = '';
    publiceer();
    bewaar(nieuw, vorig);
  }

  // push.js staat alleen op de startpagina. Op andere pagina's laden we hem zelf, één keer.
  function zorgPush() {
    if (window.bijbelPush) return Promise.resolve();
    if (!document.querySelector('script[src*="push.js"]')) {
      var s = document.createElement('script');
      s.src = '/push.js?v=4';
      document.head.appendChild(s);
    }
    return new Promise(function (res) {
      var tries = 0;
      (function wacht() {
        if (window.bijbelPush || tries > 40) return res();
        tries++; setTimeout(wacht, 100);
      })();
    });
  }

  function leesDev() {
    return zorgPush().then(function () {
      return window.bijbelPush ? window.bijbelPush.status() : { supported: false };
    }).then(function (st) { dev = st; vernieuwPagina(); }).catch(function () {
      dev = { supported: false }; vernieuwPagina();
    });
  }

  // ---------- Tekenen ----------
  var stijl = false;
  function zetStijl() {
    if (stijl) return; stijl = true;
    var s = document.createElement('style');
    s.id = 'onk-meld-css';
    s.textContent =
      '.onk-nm{font-family:Inter,system-ui,sans-serif;color:#1d2b33;padding:8px 0 130px}' +
      '.onk-nm h1{font-family:"DM Sans",Inter,system-ui,sans-serif;font-weight:600;font-size:24px;margin:0 0 4px;color:#1d2b33}' +
      '.onk-nm .lead{font-size:14px;color:#6b7a83;margin:0 0 20px;line-height:1.5}' +
      '.onk-nm .kaart{background:#fff;border:1px solid rgba(29,43,51,.1);border-radius:16px;padding:16px 18px 6px;margin:0 0 16px}' +
      '.onk-nm .lab{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7d8c95;margin:0 0 8px}' +
      '.onk-nm .rij{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid rgba(29,43,51,.08)}' +
      '.onk-nm .rij:first-of-type{border-top:0}' +
      '.onk-nm .t{font-size:14px;font-weight:600}' +
      '.onk-nm .d{font-size:12.5px;color:#7d8c95;margin-top:2px;line-height:1.4}' +
      '.onk-nm .tag{display:inline-block;font-size:11px;font-weight:600;color:#29546C;background:#eaeef0;border-radius:999px;padding:2px 8px;margin-top:6px}' +
      '.onk-nm .knop{flex:none;border-radius:10px;border:1px solid #29546C;background:#29546C;color:#fff;font:600 13px/1 Inter,system-ui,sans-serif;padding:10px 14px;cursor:pointer}' +
      '.onk-nm .knop.zacht{background:#fff;color:#29546C}' +
      '.onk-nm .knop:disabled{opacity:.5;cursor:default}' +
      '.onk-nm .sw{flex:none;width:46px;height:26px;border-radius:999px;border:1px solid rgba(29,43,51,.3);background:rgba(29,43,51,.15);position:relative;cursor:pointer;padding:0}' +
      '.onk-nm .sw[aria-checked="true"]{background:#29546C;border-color:#29546C}' +
      '.onk-nm .sw i{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:left .15s}' +
      '.onk-nm .sw[aria-checked="true"] i{left:23px}' +
      '.onk-nm .fout{font-size:13px;color:#b4412f;margin:0 0 12px}' +
      '.onk-nm .groep{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7d8c95;margin:14px 0 2px}' +
      '.onk-nm .plek{color:#29546C;font-weight:600;margin-top:4px}' +
      '.onk-nm .alles{display:flex;gap:8px;justify-content:flex-end;padding:10px 0 12px;border-bottom:1px solid rgba(29,43,51,.08)}';
    document.head.appendChild(s);
  }

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Welk toestel en welke browser: bepaalt of er op dit toestel een melding kan komen.
  // Het toestel bepaalt de app-kant (zie window.__onkToestel in bible.js). Hier alleen de vertaling.
  function toestel() {
    var t = window.__onkToestel ? window.__onkToestel() : { ios: false, mac: false, android: false, safari: false, zelf: false, naam: 'computer', browser: 'other', mogelijk: 'nee-kan' };
    var bm = t.browser === 'appbrowser' ? T('app-browser', 'in-app browser') : t.browser === 'other' ? T('browser', 'browser') : t.browser;
    return { ios: t.ios, mac: t.mac, android: t.android, safari: t.safari, zelf: t.zelf, naam: t.naam, browser: bm, mogelijk: t.mogelijk };
  }

  // Wat de gebruiker moet doen als meldingen geblokkeerd zijn, per toestel.
  function blokkeerdTekst(t) {
    if (t.ios) return T('Instellingen > Meldingen > De Bijbel Online. Zet Sta meldingen toe aan.', 'Settings > Notifications > De Bijbel Online. Turn on Allow Notifications.');
    if (t.mac && t.safari) return T('Safari > Instellingen > Websites > Meldingen. Kies deze site en zet op Toestaan.', 'Safari > Settings > Websites > Notifications. Choose this site and set it to Allow.');
    if (t.android) return T('Instellingen van je browser > Site-instellingen > Meldingen. Zet De Bijbel Online op Toestaan.', 'Your browser settings > Site settings > Notifications. Set De Bijbel Online to Allow.');
    return T('Klik op het slotje of de instellingen naast het adres. Zet Meldingen op Toestaan.', 'Click the lock or settings icon next to the address. Set Notifications to Allow.');
  }

  // Kan een soort op dit toestel als telefoon- of computermelding binnenkomen? (de voorkeur geldt altijd)
  function nuPush(t) {
    if (t.mogelijk !== 'ja' || !dev) return false;
    return dev.permission === 'granted' && !!dev.subscribed;
  }

  function apparaatHtml() {
    var t = toestel();
    var h = '<div class="kaart"><div class="lab">' + T('Dit toestel', 'This device') + '</div>';
    h += '<div class="rij"><div><div class="t">' + esc(t.naam + ', ' + (t.zelf ? T('app op beginscherm', 'home screen app') : t.browser)) + '</div></div></div>';
    if (!dev) {
      h += '<div class="rij"><div class="d">' + T('Even geduld…', 'One moment…') + '</div></div>';
    } else if (t.mogelijk === 'nee-kan') {
      h += '<div class="rij"><div><div class="t">' + T('Hier kunnen geen meldingen komen', 'No notifications can arrive here') + '</div>' +
        '<div class="d">' + T('Deze browser of dit toestel kan geen meldingen tonen.') + '</div></div></div>';
    } else if (t.mogelijk === 'nee-app') {
      h += '<div class="rij"><div><div class="t">' + T('Open De Bijbel Online in Safari of Chrome', 'Open De Bijbel Online in Safari or Chrome') + '</div>' +
        '<div class="d">' + T('In deze browser kunnen geen meldingen aan.') + '</div></div></div>';
    } else if (t.mogelijk === 'nee-beginscherm') {
      h += '<div class="rij"><div><div class="t">' + T('Zet eerst de app op je beginscherm', 'First put the app on your home screen') + '</div>' +
        '<div class="d">' + T('Op iPhone en iPad komen meldingen alleen in de app op je beginscherm. Tik in Safari op Deel en daarna op Zet op beginscherm. Open de app vanaf je beginscherm en zet meldingen daar aan.',
          'On iPhone and iPad, notifications only arrive in the app on your home screen. In Safari tap Share and then Add to Home Screen. Open the app from your home screen and turn notifications on there.') + '</div></div></div>';
    } else if (dev.permission === 'denied') {
      h += '<div class="rij"><div><div class="t">' + T('Meldingen zijn geblokkeerd op dit toestel', 'Notifications are blocked on this device') + '</div>' +
        '<div class="d">' + esc(blokkeerdTekst(t)) + '</div></div></div>';
    } else if (dev.permission === 'granted' && dev.subscribed) {
      h += '<div class="rij"><div><div class="t">' + T('Aan op dit toestel', 'On on this device') + '</div>' +
        '<div class="d">' + T('Je krijgt meldingen op dit toestel voor de soorten die hieronder aan staan.', 'You get notifications on this device for the types switched on below.') + '</div></div>' +
        '<button type="button" class="knop zacht" data-act="devoff">' + T('Zet uit', 'Turn off') + '</button></div>';
    } else {
      h += '<div class="rij"><div><div class="t">' + T('Uit op dit toestel', 'Off on this device') + '</div>' +
        '<div class="d">' + T('Zet meldingen aan om ze op dit toestel te krijgen.', 'Turn notifications on to get them on this device.') + '</div></div>' +
        '<button type="button" class="knop" data-act="devon">' + T('Zet aan', 'Turn on') + '</button></div>';
    }
    return h + '</div>';
  }

  function soortenHtml() {
    var k = huidige();
    var t = toestel();
    var h = '<div class="kaart"><div class="lab">' + T('Soorten meldingen', 'Notification types') + '</div>';
    h += '<div class="alles"><button type="button" class="knop zacht" data-act="alles-aan">' + T('Alles aan', 'All on') + '</button>' +
      '<button type="button" class="knop zacht" data-act="alles-uit">' + T('Alles uit', 'All off') + '</button></div>';
    function regel(s) {
      var aan = k[s.k] !== false;
      return '<div class="rij"><div><div class="t">' + esc(T(s.nl, s.en)) + '</div>' +
        '<div class="d">' + esc(T(s.dNl, s.dEn)) + '</div></div>' +
        '<button type="button" role="switch" aria-checked="' + aan + '" aria-label="' + esc(T(s.nl, s.en)) + '" class="sw" data-k="' + s.k + '"><i></i></button></div>';
    }
    SOORTEN.forEach(function (x) { h += regel(x); });
    return h + '</div>';
  }

  function html() {
    var h = '<div class="onk-nm">';
    h += '<h1>' + T('Meldingen', 'Notifications') + '</h1>';
    h += '<p class="lead">' + T('Kies welke meldingen je wilt. Nieuwe berichten blijven altijd in je berichteninbox.', 'Choose which notifications you want. New messages always stay in your message inbox.') + '</p>';
    if (fout) h += '<p class="fout">' + esc(fout) + '</p>';
    h += apparaatHtml();
    h += soortenHtml();
    h += '</div>';
    return h;
  }

  var mount = null;
  function vernieuwPagina() {
    if (!mount || !document.body.contains(mount)) return;
    mount.innerHTML = html();
  }

  function klik(e) {
    var sw = e.target.closest && e.target.closest('[data-k]');
    if (sw) { var k = sw.getAttribute('data-k'); zet(k, sw.getAttribute('aria-checked') !== 'true'); return; }
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act');
    if (act === 'alles-aan') return zetAlles(true);
    if (act === 'alles-uit') return zetAlles(false);
    if (act === 'devon' || act === 'devoff') {
      if (bezig) return;
      bezig = true; fout = '';
      vernieuwPagina();
      var doe = act === 'devon'
        ? zorgPush().then(function () { return window.bijbelPush.aan(); })
        : zorgPush().then(function () { return window.bijbelPush.uit(); });
      doe.then(function () { bezig = false; return leesDev(); }).catch(function (err) {
        bezig = false;
        fout = (err && err.message) || T('Dat lukt nu niet.', 'That does not work right now.');
        leesDev();
      });
    }
  }

  function zoekMount() {
    var m = document.querySelector('.onk-notif-mount');
    if (!m) return;
    if (m === mount && m.getAttribute('data-klaar')) return;
    mount = m;
    m.setAttribute('data-klaar', '1');
    if (!m.__onkKlik) { m.__onkKlik = 1; m.addEventListener('click', klik); }
    zetStijl();
    m.innerHTML = html();
    leesDev();
  }

  // De pagina verschijnt wanneer het tabblad Meldingen open is (React maakt het mount-element).
  if (window.MutationObserver) {
    new MutationObserver(zoekMount).observe(document.body, { childList: true, subtree: true });
  }
  zoekMount();
  laadVoorkeuren(0);

  // Voor de bel en de pop-up: is een soort aan? Ontbrekend = aan.
  window.__onkMeldAan = function (soort) {
    if (!soort) return true;
    var k = window.__onkMeldKinds;
    return !k || k[soort] !== false;
  };
})();
