// Push-meldingen voor De Bijbel. Vraagt eerst om toestemming (niet eerder), en slaat het abonnement op
// van dit apparaat bij het ingelogde account. Zie supabase-push-meldingen.sql en api/push-notify.js.
(function () {
  var VAPID_PUBLIC = 'BNfjff5I4nzNvNdC3T9ANXnkthKKtW8WLUwvVvyqy1VJDNli8mhCe58KjhYHeEwllwwvioIXgoJRgrLFY_Ccnr8';
  var SLEUTEL = 'bijbel-push-keuze';

  function bytes(b64u) {
    var pad = '='.repeat((4 - (b64u.length % 4)) % 4);
    var raw = atob((b64u + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  // De vraag om meldingen alleen op de telefoon, als app op het beginscherm (iPhone/Android). Niet op de Mac.
  function telefoonApp() {
    var telefoon = /iPhone|iPod|Android/i.test(navigator.userAgent);
    var zelfstandig = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    return telefoon && zelfstandig;
  }

  var taalTimer = null;
  function taal() {
    var l = window.__onkLocale || localStorage.getItem('bible-locale');
    return String(l || 'nl').indexOf('en') === 0 ? 'en' : 'nl';
  }

  function kanPush() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  function wachtOpSessie(cb, tries) {
    var sb = window.__onkSb;
    if (sb && sb.auth) {
      sb.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        if (s && s.user) cb(sb, s.user); else if (tries < 60) setTimeout(function () { wachtOpSessie(cb, tries + 1); }, 1000);
      });
    } else if (tries < 60) {
      setTimeout(function () { wachtOpSessie(cb, tries + 1); }, 1000);
    }
  }

  function toestelId() {
    try {
      var k = 'onk-toestel-id', v = localStorage.getItem(k);
      if (!v) { v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem(k, v); }
      return v;
    } catch (e) { return ''; }
  }

  function abonneer(sb, user) {
    return navigator.serviceWorker.register('/sw.js').then(function () {
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (bestaand) {
        return bestaand || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(VAPID_PUBLIC) });
      });
    }).then(function (sub) {
      var j = sub.toJSON();
      // De taal die op de website gekozen is, bepaalt de taal van de melding (ook na wisselen).
      var bewaar = function (l) { return sb.from('bible_push_subscriptions').upsert(
        { endpoint: j.endpoint, user_id: user.id, sub: j, lang: l, device_id: toestelId() },
        { onConflict: 'endpoint' }
      ); };
      var laatst = taal();
      if (!taalTimer) taalTimer = setInterval(function () { var l = taal(); if (l !== laatst) { laatst = l; bewaar(l).then(function () {}); } }, 3000);
      return bewaar(laatst);
    });
  }

  // Alle soorten meldingen. Ja zet ze allemaal aan op dit toestel, Nee allemaal uit.
  var ALLE_SOORTEN = ['message', 'reply', 'encourage', 'friend_post', 'channel_post', 'plan', 'badge', 'live', 'verse'];
  function allesVoorToestel(aan) { var o = {}; ALLE_SOORTEN.forEach(function (k) { o[k] = aan; }); return o; }
  function bewaarToestelKeuze(sb, user, aan) {
    return sb.from('bible_device_prefs').upsert(
      { user_id: user.id, device_id: toestelId(), name: 'app', kinds: allesVoorToestel(aan), updated_at: new Date().toISOString() },
      { onConflict: 'user_id,device_id' }
    );
  }

  function banner(sb, user) {
    var en = taal() === 'en';
    var d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:9999;background:#fff;color:#1d2b33;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.2);padding:14px 16px;font:14px/1.4 system-ui,sans-serif;max-width:460px;margin:0 auto';
    d.innerHTML = '<div style="margin-bottom:10px"><b>' + (en ? 'Do you want to receive notifications?' : 'Wil je meldingen ontvangen?') + '</b><br>' +
      (en ? 'Yes turns all notifications on for this device. No turns them all off. You can change this later under Profile, Notifications.'
          : 'Ja zet alle meldingen aan op dit toestel. Nee zet ze allemaal uit. Dit kun je later veranderen bij Profiel, Meldingen.') + '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
      '<button type="button" data-n style="padding:8px 14px;border-radius:10px;border:1px solid #c7d0d6;background:#fff;color:#1d2b33">' + (en ? 'No' : 'Nee') + '</button>' +
      '<button type="button" data-j style="padding:8px 14px;border-radius:10px;border:0;background:#29546C;color:#fff">' + (en ? 'Yes' : 'Ja') + '</button></div>';
    document.body.appendChild(d);
    d.querySelector('[data-n]').onclick = function () {
      localStorage.setItem(SLEUTEL, 'nee');
      d.remove();
      bewaarToestelKeuze(sb, user, false).then(function () {}, function () {});
    };
    d.querySelector('[data-j]').onclick = function () {
      Notification.requestPermission().then(function (p) {
        localStorage.setItem(SLEUTEL, p === 'granted' ? 'ja' : 'nee');
        d.remove();
        if (p === 'granted') return bewaarToestelKeuze(sb, user, true).then(function () { return abonneer(sb, user); });
      }).catch(function () { d.remove(); });
    };
  }

  // Voor de schakelaar op de pagina Activiteit delen.
  window.bijbelPush = {
    status: function () {
      return new Promise(function (res) {
        if (!kanPush()) return res({ supported: false });
        var sb = window.__onkSb;
        var basis = { supported: true, permission: Notification.permission, subscribed: false, loggedIn: false };
        if (!sb || !sb.auth) return res(basis);
        sb.auth.getSession().then(function (r) {
          var s = r && r.data && r.data.session;
          basis.loggedIn = !!(s && s.user);
          if (!basis.loggedIn) return res(basis);
          return navigator.serviceWorker.getRegistration('/sw.js').then(function (reg) {
            if (!reg) return res(basis);
            return reg.pushManager.getSubscription().then(function (sub) { basis.subscribed = !!sub; res(basis); });
          });
        }).catch(function () { res(basis); });
      });
    },
    aan: function () {
      var sb = window.__onkSb;
      // Toestemming direct binnen de tik vragen (iOS staat geen wachttijd toe ervoor).
      var perm = Notification.requestPermission();
      return perm.then(function (p) {
        if (p !== 'granted') {
          localStorage.setItem(SLEUTEL, 'nee');
          throw new Error(p === 'denied' ? 'Meldingen zijn geblokkeerd voor deze site (instellingen van je telefoon)' : 'Toestemming niet gegeven');
        }
        localStorage.setItem(SLEUTEL, 'ja');
        return sb.auth.getSession().then(function (r) {
          var s = r && r.data && r.data.session;
          if (!s || !s.user) throw new Error('Log eerst in');
          return abonneer(sb, s.user);
        });
      });
    },
    uit: function () {
      var sb = window.__onkSb;
      return navigator.serviceWorker.getRegistration('/sw.js').then(function (reg) {
        if (!reg) return;
        return reg.pushManager.getSubscription().then(function (sub) {
          if (!sub) return;
          var ep = sub.endpoint;
          return sub.unsubscribe().then(function () {
            return sb.from('bible_push_subscriptions').delete().eq('endpoint', ep);
          });
        });
      }).then(function () { localStorage.setItem(SLEUTEL, 'nee'); });
    }
  };


  // Meldingen per soort staan nu in meldingen/meldingen.js (pagina Profiel > Meldingen).

  if (!kanPush()) return;
  wachtOpSessie(function (sb, user) {
    if (Notification.permission === 'granted') {
      abonneer(sb, user).catch(function () {});
    } else if (Notification.permission === 'default' && localStorage.getItem(SLEUTEL) !== 'nee' && telefoonApp()) {
      setTimeout(function () { banner(sb, user); }, 4000);
    }
  }, 0);
})();
