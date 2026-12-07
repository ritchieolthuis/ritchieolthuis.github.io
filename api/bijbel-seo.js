// On-the-fly SEO renderer for the standalone Bible page.
//
// The app (index.html + bible.js) is a client-side SPA served from the site root. This function
// gives search engines a static, text-rich HTML page for every book, every chapter and every
// verse (or verse range) — without shipping ~1256 pre-rendered files. vercel.json routes the
// pretty URLs here; real browsers are redirected into the app, crawlers get the text.
//
// Herschreven uit bijbel-seo.php — zelfde logica, zelfde routes, zelfde output.
//
// Routes handled (path is the full pathname):
//   /boeken/                 -> index of all 66 books
//   /genesis/                -> book page: all chapters, linked
//   /genesis/1/              -> chapter page: full Statenvertaling text
//   /genesis/1/4/            -> single verse
//   /genesis/1/1-4/          -> verse range
//   /artikelen/, /artikelen/<slug>/
//   /onderwerpen/<slug>/, /onderwerpen/letter-<x>/
//   /<versie-slug>/<boek>/, /<versie-slug>/<boek>/<hoofdstuk>/
//
// Data files (read on demand, not all at once):
//   data/sv.json             (the Statenvertaling, same schema as the app)
//   data/chapterTitles.json  (per-chapter section titles)
//   data/seo/versions.json + data/seo/<file>.json (HSV, NBG51, KJV, ...)
//   data/topics/seo/<letter>.json + ch-<CODE>.json

const fs = require('fs');
const path = require('path');

const SITE = 'https://deonlinebijbel.nl';
const DATA_DIR = path.join(process.cwd(), 'data');

/* ── load core data (small enough to read every cold start) ─────────────── */

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

let SV = null;
let TITLES = null;
let BOOKS = null;
let BY_SLUG = null;
let BY_CODE = null;

function loadCore() {
  if (SV) return;
  SV = readJson(path.join(DATA_DIR, 'sv.json'), null);
  TITLES = readJson(path.join(DATA_DIR, 'chapterTitles.json'), {});
  if (!Array.isArray(SV)) {
    SV = null;
    return;
  }
  BOOKS = [];
  BY_SLUG = {};
  SV.forEach((b, idx) => {
    const slug = slugify(b.name);
    const rec = { name: b.name, code: b.code, chapters: b.chapters, idx, slug };
    BOOKS.push(rec);
    BY_SLUG[slug] = rec;
  });
  BY_CODE = {};
  for (const b of BOOKS) BY_CODE[b.code] = b;
}

/* ── helpers ───────────────────────────────────────────────────────────── */

function e(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** url-safe slug for a book name: "1 Korintiërs" -> "1-korintiers" */
function slugify(name) {
  let s = String(name).toLowerCase();
  const map = {
    à: 'a', á: 'a', â: 'a', ä: 'a', ã: 'a', å: 'a',
    è: 'e', é: 'e', ê: 'e', ë: 'e',
    ì: 'i', í: 'i', î: 'i', ï: 'i',
    ò: 'o', ó: 'o', ô: 'o', ö: 'o', õ: 'o',
    ù: 'u', ú: 'u', û: 'u', ü: 'u',
    ç: 'c', ñ: 'n',
  };
  s = s.replace(/[àáâäãåèéêëìíîïòóôöõùúûüçñ]/g, (ch) => map[ch] || ch);
  s = s.replace(/[^a-z0-9]+/g, '-');
  return s.replace(/^-+|-+$/g, '');
}

/** true when the visitor is a crawler / link-preview bot (they get the text;
 *  everyone else is bounced into the app). */
function isBot(req) {
  const ua = (req.headers['user-agent'] || '');
  return ua === '' || /bot|crawl|spider|slurp|bing|duckduck|baidu|yandex|facebookexternalhit|embedly|quora|pinterest|slack|telegram|whatsapp|discord|preview|lighthouse|headless|google|applebot|petalbot|semrush|ahrefs/i.test(ua);
}

/** the ?v= translation on the incoming request, if it's one the app knows —
 *  carried through the bounce so a shared /1-korintiers/15/57/?v=sv link opens
 *  in the right edition instead of always falling back to the Statenvertaling. */
function reqVersion(query) {
  const v = query.v || '';
  return ['sv', 'hsv', 'nbg51', 'kjv'].includes(v) ? v : '';
}

class Responder {
  constructor(req, res) {
    this.req = req;
    this.res = res;
    this.query = req.query || {};
    this.sent = false;
  }

  /** send a real browser to the app at the matching deep link; crawlers keep going
   *  so the caller can still emit the crawlable body below. */
  bounceToApp(ref) {
    if (isBot(this.req)) return;
    const v = reqVersion(this.query);
    const to = ref === '' ? SITE + '/' : SITE + '/?ref=' + encodeURIComponent(ref) + (v !== '' ? '&v=' + v : '');
    this.res.statusCode = 302;
    this.res.setHeader('Location', to);
  }

  bounceToUrl(to) {
    if (isBot(this.req)) return;
    this.res.statusCode = 302;
    this.res.setHeader('Location', to);
  }

  out(html, robots) {
    if (this.sent) return;
    this.sent = true;
    this.res.setHeader('Content-Type', 'text/html; charset=utf-8');
    this.res.setHeader('X-Robots-Tag', robots || 'index, follow');
    this.res.end(html);
  }

  serveAppShell() {
    if (this.sent) return;
    this.sent = true;
    try {
      const shell = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
      this.res.setHeader('Content-Type', 'text/html; charset=utf-8');
      this.res.end(shell);
      return;
    } catch {
      // val terug op een eigen 404-pagina
    }
    this.res.statusCode = 404;
    this.res.setHeader('Content-Type', 'text/html; charset=utf-8');
    this.res.end(
      pageHead({
        title: 'Pagina niet gevonden — De Bijbel Online',
        desc: 'Deze pagina bestaat niet. Ga terug naar de Bijbel Online.',
        canonical: SITE + '/',
        jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: '404' },
      }) + '<div class="wrap"><h1>Pagina niet gevonden</h1><p><a href="' + SITE + '/">Terug naar de Bijbel Online &rarr;</a></p></div></body></html>'
    );
  }

  notFound() {
    if (this.sent) return;
    this.sent = true;
    this.res.statusCode = 404;
    this.res.setHeader('Content-Type', 'text/html; charset=utf-8');
    this.res.end(
      pageHead({
        title: 'Pagina niet gevonden — De Bijbel Online',
        desc: 'Deze pagina bestaat niet. Ga terug naar de Bijbel Online.',
        canonical: SITE + '/',
        jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: '404' },
      }) + '<div class="wrap"><h1>Pagina niet gevonden</h1><p><a href="' + SITE + '/">Terug naar de Bijbel Online &rarr;</a></p></div></body></html>'
    );
  }
}

/* ── <head> boilerplate ────────────────────────────────────────────────── */

function pageHead(o) {
  const site = SITE;
  const title = e(o.title);
  const desc = e(o.desc);
  const canonical = e(o.canonical);
  const prev = o.prev ? `\n<link rel="prev" href="${e(o.prev)}" />` : '';
  const next = o.next ? `\n<link rel="next" href="${e(o.next)}" />` : '';
  const jsonld = JSON.stringify(o.jsonld);
  const robots = e(o.robots || 'index, follow, max-image-preview:large, max-snippet:-1');
  const lang = o.lang === 'en' ? 'en' : 'nl';
  const locale = lang === 'en' ? 'en_US' : 'nl_NL';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<meta name="description" content="${desc}" />
<meta name="robots" content="${robots}" />
<link rel="canonical" href="${canonical}" />${prev}${next}
<meta property="og:type" content="article" />
<meta property="og:site_name" content="De Samenkomst" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${site}/og-cover.jpg?v=bijbel4" />
<meta property="og:locale" content="${locale}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#29546C" />
<link rel="icon" href="${site}/icon.png" />
<script type="application/ld+json">${jsonld}</script>
<style>
  :root{color-scheme:light}
  body{font-family:Georgia,"Times New Roman",serif;line-height:1.75;color:#28323a;background:#f4f6f7;margin:0}
  .wrap{max-width:44rem;margin:0 auto;padding:2rem 1.25rem 4rem}
  a{color:#29546C}
  h1{font-size:1.9rem;line-height:1.2;margin:.2rem 0 .1rem}
  .sub{font-family:system-ui,sans-serif;font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:#7c8a94;margin:0 0 1.5rem}
  .verse{margin:.15rem 0}
  .verse.hl{background:#fef9c3;border-radius:.25rem;padding:.05rem .2rem}
  .vn{font-family:system-ui,sans-serif;font-size:.68rem;font-weight:700;color:#29546C;vertical-align:super;margin-right:.2em}
  .heading{font-family:system-ui,sans-serif;font-weight:700;font-size:1.02rem;margin:1.4rem 0 .3rem;color:#29546C}
  nav.crumbs{font-family:system-ui,sans-serif;font-size:.85rem;margin-bottom:1.5rem}
  nav.pager{display:flex;justify-content:space-between;font-family:system-ui,sans-serif;font-size:.9rem;margin-top:2.5rem;border-top:1px solid #dfe4e7;padding-top:1rem}
  .cta{display:inline-block;margin-top:1.5rem;background:#29546C;color:#fff;text-decoration:none;padding:.7rem 1.2rem;border-radius:.6rem;font-family:system-ui,sans-serif;font-weight:600}
  ul.cols{font-family:system-ui,sans-serif;list-style:none;padding:0;columns:2;column-gap:2rem}
  ul.cols li{margin:.2rem 0}
</style>
</head>
<body>
`;
}

function redirectScript(ref, query) {
  const v = reqVersion(query);
  const to = ref === '' ? SITE + '/' : SITE + '/?ref=' + ref + (v !== '' ? '&v=' + v : '');
  return redirectScriptUrl(to);
}

function redirectScriptUrl(to) {
  const json = JSON.stringify(to);
  return `<script>
(function(){
  try{
    if(!/bot|crawl|spider|slurp|bing|duckduck|baidu|yandex|facebookexternalhit|embedly|quora|pinterest|slack|telegram|whatsapp|discord|preview|lighthouse|headless/i.test(navigator.userAgent)){
      location.replace(${json});
    }
  }catch(e){}
})();
</script>`;
}

/* ── route ─────────────────────────────────────────────────────────────── */

const articlesMod = require('./_lib/seo-articles');
const versionsMod = require('./_lib/seo-versions');
const topicsMod = require('./_lib/seo-topics');
const chaptersMod = require('./_lib/seo-chapters');

module.exports = async (req, res) => {
  loadCore();
  if (!SV) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Bible data unavailable.');
    return;
  }

  const query = req.query || {};
  const responder = new Responder(req, res);

  // ctx wordt doorgegeven aan alle renderers; bundelt alle gedeelde helpers
  const ctx = {
    SITE,
    DATA_DIR,
    query,
    req,
    e,
    slugify,
    isBot,
    readJson,
    pageHead,
    redirectScript,
    redirectScriptUrl,
    BY_CODE,
    topicShard: (key) => topicsMod.topicShard(key, DATA_DIR, readJson),
    topicKey: topicsMod.topicKey,
    topicsBlock: (code, ch, vs, ve) => topicsMod.topicsBlock(code, ch, vs, ve, ctx),
  };

  // het pad komt uit de Vercel-rewrite (seo_path query-param) — zie vercel.json
  let rawPath = query.seo_path || '';
  if (Array.isArray(rawPath)) rawPath = rawPath[0] || '';
  let p = String(rawPath).replace(/^\/+|\/+$/g, '');
  let parts = p === '' ? [] : p.split('/');
  parts = parts.map((x) => { try { return decodeURIComponent(x); } catch { return x; } }).filter((x) => x !== '');

  // Engelse boeknamen (zoals in de KJV-links) gaan met 308 naar het Nederlandse adres; de overige query blijft behouden
  const EN_TO_NL = {"numbers": "numeri", "deuteronomy": "deuteronomium", "joshua": "jozua", "judges": "rechters", "1-kings": "1-koningen", "2-kings": "2-koningen", "1-chronicles": "1-kronieken", "2-chronicles": "2-kronieken", "nehemiah": "nehemia", "psalms": "psalmen", "proverbs": "spreuken", "ecclesiastes": "prediker", "song-of-solomon": "hooglied", "isaiah": "jesaja", "jeremiah": "jeremia", "lamentations": "klaagliederen", "ezekiel": "ezechiel", "obadiah": "obadja", "jonah": "jona", "micah": "micha", "habakkuk": "habakuk", "zephaniah": "zefanja", "zechariah": "zacharia", "malachi": "maleachi", "matthew": "mattheus", "mark": "marcus", "luke": "lucas", "john": "johannes", "acts": "handelingen", "romans": "romeinen", "1-corinthians": "1-korintiers", "2-corinthians": "2-korintiers", "galatians": "galaten", "ephesians": "efeziers", "philippians": "filippenzen", "colossians": "kolossenzen", "1-thessalonians": "1-tessalonicenzen", "2-thessalonians": "2-tessalonicenzen", "1-timothy": "1-timotheus", "2-timothy": "2-timotheus", "philemon": "filemon", "hebrews": "hebreeen", "james": "jakobus", "1-peter": "1-petrus", "2-peter": "2-petrus", "1-john": "1-johannes", "2-john": "2-johannes", "3-john": "3-johannes", "jude": "judas", "revelation": "openbaring"};
  if (parts.length >= 1 && EN_TO_NL[parts[0].toLowerCase()]) {
    const rest = parts.slice(1).map((x) => encodeURIComponent(x)).join('/');
    const extra = Object.entries(query)
      .filter(([k]) => k !== 'seo_path')
      .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(Array.isArray(v) ? v[0] : v)))
      .join('&');
    res.statusCode = 308;
    res.setHeader('Location', '/' + EN_TO_NL[parts[0].toLowerCase()] + '/' + (rest ? rest + '/' : '') + (extra ? '?' + extra : ''));
    res.end();
    return;
  }

  try {
    // /artikelen/ + /artikelen/<slug>/ — eigen pagina's uit Supabase
    if (parts.length >= 1 && parts[0].toLowerCase() === 'artikelen') {
      if (parts.length === 1) {
        await articlesMod.renderArticlesIndex(responder, BOOKS, ctx);
        return;
      }
      if (parts.length === 2) {
        await articlesMod.renderArticle(responder, parts[1].toLowerCase(), BOOKS, ctx);
        return;
      }
    }

    // /boeken/ — all books
    if (parts.length === 1 && parts[0].toLowerCase() === 'boeken') {
      chaptersMod.renderBooksIndex(responder, BOOKS, ctx);
      return;
    }

    // /onderwerpen/ + /onderwerpen/<slug>/ + /onderwerpen/letter-<x>/
    if (parts.length === 2 && parts[0].toLowerCase() === 'onderwerpen') {
      const tslug = parts[1].toLowerCase();
      const lm = tslug.match(/^letter-([a-z])$/);
      if (lm) {
        topicsMod.renderTopicLetter(responder, lm[1], ctx);
        return;
      }
      topicsMod.renderTopic(responder, tslug, ctx);
      return;
    }

    // /<versie>/<boek>/ en /<versie>/<boek>/<hoofdstuk>/ — eigen pagina's per vertaling
    if (parts.length >= 2) {
      const vregistry = versionsMod.versions(DATA_DIR, readJson);
      const vslug = parts[0].toLowerCase();
      if (vregistry[vslug]) {
        const V = vregistry[vslug];
        const vb = slugify(parts[1]);
        // primaire versie (/statenvertaling/…): ook een vers-bereik (4 delen) is geldig
        if (!BY_SLUG[vb] || parts.length > (V.primary ? 4 : 3)) {
          responder.serveAppShell();
          return;
        }
        if (V.primary) {
          // de primaire versie heeft geen voorvoegsel: één adres per tekst
          // een vers-bereik is dynamisch: dan zonder slash aan het eind
          const tail = parts.length === 4 ? '' : '/';
          const to = SITE + '/' + [vb, ...parts.slice(2)].map((x) => encodeURIComponent(String(x))).join('/') + tail;
          res.statusCode = 301;
          res.setHeader('Location', to);
          res.end();
          return;
        }
        const vbook = BY_SLUG[vb];
        if (parts.length === 2) {
          versionsMod.renderVersionBook(responder, V, vbook, BOOKS, TITLES, ctx);
          return;
        }
        const vch = parseInt(parts[2], 10);
        if (!/^\d+$/.test(String(parts[2])) || isNaN(vch) || vch < 1 || vch > vbook.chapters.length) {
          responder.notFound();
          return;
        }
        versionsMod.renderVersionChapter(responder, V, vbook, vch, BOOKS, TITLES, ctx);
        return;
      }
    }

    // everything else needs a known book slug as the first segment
    if (parts.length >= 1) {
      const bslug = slugify(parts[0]);
      if (!BY_SLUG[bslug]) {
        // not a book — hand back to the SPA (could be an app route / typo)
        responder.serveAppShell();
        return;
      }
      const book = BY_SLUG[bslug];

      if (parts.length === 1) {
        chaptersMod.renderBook(responder, book, BOOKS, TITLES, ctx);
        return;
      }

      const chStr = parts[1] || '';
      const ch = /^\d+$/.test(chStr) ? parseInt(chStr, 10) : NaN;
      if (isNaN(ch) || ch < 1 || ch > book.chapters.length) {
        responder.notFound();
        return;
      }

      if (parts.length === 2) {
        chaptersMod.renderChapter(responder, book, ch, BOOKS, TITLES, null, null, ctx);
        return;
      }

      const vm = parts.length === 3 ? parts[2].match(/^(\d+)(?:-(\d+))?$/) : null;
      if (vm) {
        const vStart = parseInt(vm[1], 10);
        let vEnd = vm[2] !== undefined ? parseInt(vm[2], 10) : vStart;
        const total = (book.chapters[ch - 1] && book.chapters[ch - 1].v) ? book.chapters[ch - 1].v.length : 0;
        if (vStart < 1 || vStart > total) {
          responder.notFound();
          return;
        }
        vEnd = Math.max(vStart, Math.min(vEnd, total));
        chaptersMod.renderChapter(responder, book, ch, BOOKS, TITLES, vStart, vEnd, ctx);
        return;
      }
    }

    responder.serveAppShell();
  } catch (err) {
    if (!responder.sent) {
      // onverwachte fout: nooit een kapotte pagina tonen, geef de SPA terug zodat de site
      // in elk geval blijft werken (zelfde vangnet als serve_app_shell elders)
      responder.serveAppShell();
    }
  }
};
