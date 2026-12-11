# Hoe start ik "de Bijbel" op localhost

Dit is **geen** broncode-project (geen package.json, geen npm). Deze map ZELF is de
kant-en-klare build die normaal naar `desamenkomst.nl/Bijbelonline/` wordt geüpload.
Niks hoeft eerst gebouwd of gekopieerd te worden.

## Start-commando (kopieer-plak, werkt direct)

```bash
pkill -f "php -S 127.0.0.1:5050" 2>/dev/null; sleep 0.3
cd "/Users/ritchie/Library/Mobile Documents/com~apple~CloudDocs/Desktop/De Samenkomst/de Bijbel" && nohup php -S 127.0.0.1:5050 > /tmp/bijbel-php.log 2>&1 & disown
sleep 1; curl -sI http://127.0.0.1:5050/ | head -1
```

Open daarna: **http://127.0.0.1:5050/**

Moet PHP zijn (niet een gewone static server) — `bijbel-seo.php` + de `.htaccess`-routing
regelen de boek/hoofdstuk-URL's.

## Niet verwarren met

Dit is niet dezelfde app als de **3D Bijbel** (interactieve 3D-structuren, losse React/Vite
repo `the3d-bible` op GitHub). Twee aparte projecten, twee aparte deploys.

## Live deploy

Handmatige folder-upload via de PHP-uploader op desamenkomst.nl (wist en vervangt de
doelmap) — niet via git push. Zie de user's eigen notities/memory voor details als je die
stap echt moet zetten.
