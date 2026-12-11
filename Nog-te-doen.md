# Nog te doen (2026-12-11)

Voor een nieuwe sessie (kies een goedkoop model, begin pas na de reset van de limiet).

1. Spotify en SoundCloud: nummers ophalen. De show/podcast-koppeling werkt al live. Voor nummers: eerst een kleine proef met de insluitpagina's (`open.spotify.com/embed/{artist|album|playlist}/<id>`) en `soundcloud.com/<user>/tracks`. Geen betaalde API's, geen gekopieerde client-id's. Testen op een tijdelijk privé kanaal en daarna verwijderen.
2. Safari op iPhone: de balken boven en onder kleuren paars tijdens het laadscherm, en de kop heeft twee tinten. In de app (beginscherm) is het goed. Bovenkant moet blauw `#29546C`, onderkant neutraal (niet blauw). Kijk eerst naar `onk-lds-pre-st` in `index.html` (kleurt `html` met de periodekleur) en de overlay in `laadscherm/onk-laadscherm.js`; de `theme-color` staat al op `#29546C`. Safari 26 kleurt de balken vermoedelijk met de kleur van vaste elementen aan de randen. Niet te testen zonder echte Safari: laat de gebruiker één screenshot sturen.
3. Safari toont soms de oude versie: Cloudflare houdt js/css 4 uur vast. Elke nieuwe `?v=`-tag (ook van `laadscherm/onk-laadscherm.js`) dwingt vers laden.
4. Videos in berichten: lokaal klaar (max 560 px, gecentreerd). Nog niet live.
5. Live zetten: de gebruiker deployt zelf of vraagt het expliciet. Een deploy neemt ook de ledenkaartjes en het zoekveld mee uit een andere sessie.
6. Facebook en Instagram inloggen: wacht op de Meta-app en de sleutels van de gebruiker.
