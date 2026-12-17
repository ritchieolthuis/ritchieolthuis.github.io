/* Inlog-pop-up voor losse pagina's (Notities, Gemeenschap).
   Uitgelogd: het inlogvenster van de app komt als pop-up over de pagina.
   Na inloggen herlaadt de pagina zelf. Sluiten laat de pagina staan. */
(function () {
  try {
    if (window.top !== window) return;
    var ses = null;
    try { ses = JSON.parse(localStorage.getItem('bible-auth-v1')); } catch (e) {}
    if (ses && ses.access_token) return;
    if (document.getElementById('onk-io')) return;
    var w = document.createElement('div');
    w.id = 'onk-io';
    w.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(20,30,38,.45)';
    var f = document.createElement('iframe');
    f.src = '/?login=1&inlog-overlay=1';
    f.title = 'Inloggen';
    f.style.cssText = 'border:0;width:100%;height:100%;display:block;background:transparent';
    w.appendChild(f);
    document.body.appendChild(w);
    window.addEventListener('message', function (e) {
      if (e.origin === location.origin && e.data && e.data.onkInlogSluit) w.remove();
    });
    window.addEventListener('storage', function (e) {
      if (e.key === 'bible-auth-v1' && e.newValue) location.reload();
    });
  } catch (e) {}
})();
