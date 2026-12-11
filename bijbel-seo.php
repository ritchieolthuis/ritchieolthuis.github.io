<?php
/**
 * On-the-fly SEO renderer for the standalone Bible page.
 *
 * The app (index.html + bible.js) is a client-side SPA served from
 * /Bijbelonline/. This script gives search engines a static, text-rich HTML
 * page for every book, every chapter and every verse (or verse range) —
 * without shipping ~1256 pre-rendered files. .htaccess routes the pretty URLs
 * here; real browsers are redirected into the app, crawlers get the text.
 *
 * Routes handled (path is relative to /Bijbelonline/):
 *   /boeken/                 → index of all 66 books
 *   /genesis/                → book page: all chapters, linked
 *   /genesis/1/              → chapter page: full Statenvertaling text
 *   /genesis/1/4/            → single verse
 *   /genesis/1/1-4/          → verse range
 *
 * Data files (uploaded alongside this script):
 *   data/sv.json             (the Statenvertaling, same schema as the app)
 *   data/chapterTitles.json  (per-chapter section titles)
 *
 * Nothing about the interactive app changes.
 */

declare(strict_types=1);

const SITE = 'https://deonlinebijbel.nl';
const DATA_DIR = __DIR__ . '/data';

/* ── load data ─────────────────────────────────────────────────────────── */

$sv = json_decode(@file_get_contents(DATA_DIR . '/sv.json') ?: 'null', true);
$titles = json_decode(@file_get_contents(DATA_DIR . '/chapterTitles.json') ?: '{}', true) ?: [];

if (!is_array($sv)) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Bible data unavailable.";
    exit;
}

/* ── helpers ───────────────────────────────────────────────────────────── */

function e(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** url-safe slug for a book name: "1 Korintiërs" -> "1-korintiers" */
function slugify(string $name): string {
    $s = mb_strtolower($name, 'UTF-8');
    $s = strtr($s, [
        'à'=>'a','á'=>'a','â'=>'a','ä'=>'a','ã'=>'a','å'=>'a',
        'è'=>'e','é'=>'e','ê'=>'e','ë'=>'e',
        'ì'=>'i','í'=>'i','î'=>'i','ï'=>'i',
        'ò'=>'o','ó'=>'o','ô'=>'o','ö'=>'o','õ'=>'o',
        'ù'=>'u','ú'=>'u','û'=>'u','ü'=>'u',
        'ç'=>'c','ñ'=>'n',
    ]);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    return trim($s, '-');
}

/** true when the visitor is a crawler / link-preview bot (they get the text;
 *  everyone else is bounced into the app). */
function is_bot(): bool {
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    return $ua === '' || (bool) preg_match(
        '/bot|crawl|spider|slurp|bing|duckduck|baidu|yandex|facebookexternalhit|embedly|quora|pinterest|slack|telegram|whatsapp|discord|preview|lighthouse|headless|google|applebot|petalbot|semrush|ahrefs/i',
        $ua
    );
}

/** the ?v= translation on the incoming request, if it's one the app knows —
 *  carried through the bounce so a shared /1-korintiers/15/57/?v=sv link opens
 *  in the right edition instead of always falling back to the Statenvertaling. */
function req_version(): string {
    $v = $_GET['v'] ?? '';
    return in_array($v, ['sv', 'hsv', 'nbg51', 'kjv'], true) ? $v : '';
}

/** send a real browser to the app at the matching deep link and stop */
function bounce_to_app(string $ref): void {
    if (is_bot()) {
        return;
    }
    $v = req_version();
    $to = $ref === ''
        ? SITE . '/'
        : SITE . '/?ref=' . rawurlencode($ref) . ($v !== '' ? '&v=' . $v : '');
    header('Location: ' . $to, true, 302);
    // still emit the crawlable body below in case the redirect is ignored
}

/* index the books once: slug => [name, code, chapters, idx] */
$BOOKS = [];
$BY_SLUG = [];
foreach ($sv as $idx => $b) {
    $slug = slugify($b['name']);
    $rec = ['name' => $b['name'], 'code' => $b['code'], 'chapters' => $b['chapters'], 'idx' => $idx, 'slug' => $slug];
    $BOOKS[] = $rec;
    $BY_SLUG[$slug] = $rec;
}

$BY_CODE = [];
foreach ($BOOKS as $b) {
    $BY_CODE[$b['code']] = $b;
}

/* ── <head> boilerplate ────────────────────────────────────────────────── */

function page_head(array $o): string {
    $site = SITE;
    $title = e($o['title']);
    $desc = e($o['desc']);
    $canonical = e($o['canonical']);
    $prev = isset($o['prev']) && $o['prev'] ? "\n<link rel=\"prev\" href=\"" . e($o['prev']) . "\" />" : '';
    $next = isset($o['next']) && $o['next'] ? "\n<link rel=\"next\" href=\"" . e($o['next']) . "\" />" : '';
    $jsonld = json_encode($o['jsonld'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $robots = e($o['robots'] ?? 'index, follow, max-image-preview:large, max-snippet:-1');
    $lang = ($o['lang'] ?? 'nl') === 'en' ? 'en' : 'nl';
    $locale = $lang === 'en' ? 'en_US' : 'nl_NL';

    return <<<HTML
<!doctype html>
<html lang="{$lang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{$title}</title>
<meta name="description" content="{$desc}" />
<meta name="robots" content="{$robots}" />
<link rel="canonical" href="{$canonical}" />{$prev}{$next}
<meta property="og:type" content="article" />
<meta property="og:site_name" content="De Samenkomst" />
<meta property="og:title" content="{$title}" />
<meta property="og:description" content="{$desc}" />
<meta property="og:url" content="{$canonical}" />
<meta property="og:image" content="{$site}/og-cover.jpg?v=bijbel4" />
<meta property="og:locale" content="{$locale}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#29546C" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<link rel="icon" href="{$site}/icon.png" />
<script type="application/ld+json">{$jsonld}</script>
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
HTML;
}

function redirect_script(string $ref): string {
    $v = req_version();
    $to = $ref === ''
        ? SITE . '/'
        : SITE . '/?ref=' . $ref . ($v !== '' ? '&v=' . $v : '');
    $json = json_encode($to, JSON_UNESCAPED_SLASHES);
    return <<<HTML
<script>
(function(){
  try{
    if(!/bot|crawl|spider|slurp|bing|duckduck|baidu|yandex|facebookexternalhit|embedly|quora|pinterest|slack|telegram|whatsapp|discord|preview|lighthouse|headless/i.test(navigator.userAgent)){
      location.replace({$json});
    }
  }catch(e){}
})();
</script>
HTML;
}

function redirect_script_url(string $to): string {
    $json = json_encode($to, JSON_UNESCAPED_SLASHES);
    return <<<HTML
<script>
(function(){
  try{
    if(!/bot|crawl|spider|slurp|bing|duckduck|baidu|yandex|facebookexternalhit|embedly|quora|pinterest|slack|telegram|whatsapp|discord|preview|lighthouse|headless/i.test(navigator.userAgent)){
      location.replace({$json});
    }
  }catch(e){}
})();
</script>
HTML;
}

function out(string $html, string $robots = 'index, follow'): void {
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: ' . $robots);
    echo $html;
    exit;
}

/** A path .htaccess sent here that turns out not to be a book/chapter/verse.
 *  Rather than a hard 404 (which would break any future app-level route or a
 *  mistyped-but-harmless link), serve the SPA shell — the app then shows its
 *  own UI / not-found and the URL still works. Crawlers get a soft 404 signal
 *  via the app's own <title>, and these URLs aren't in the sitemap anyway. */
function serve_app_shell(): void {
    $shell = __DIR__ . '/index.html';
    if (is_file($shell)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($shell);
        exit;
    }
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo page_head([
        'title' => 'Pagina niet gevonden — De Bijbel Online',
        'desc'  => 'Deze pagina bestaat niet. Ga terug naar de Bijbel Online.',
        'canonical' => SITE . '/',
        'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => '404'],
    ]);
    echo '<div class="wrap"><h1>Pagina niet gevonden</h1><p><a href="' . SITE . '/">Terug naar de Bijbel Online &rarr;</a></p></div></body></html>';
    exit;
}

/** a genuine bad reference under a real book (e.g. /genesis/999/) — 404 */
function not_found(): void {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    echo page_head([
        'title' => 'Pagina niet gevonden — De Bijbel Online',
        'desc'  => 'Deze pagina bestaat niet. Ga terug naar de Bijbel Online.',
        'canonical' => SITE . '/',
        'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => '404'],
    ]);
    echo '<div class="wrap"><h1>Pagina niet gevonden</h1><p><a href="' . SITE . '/">Terug naar de Bijbel Online &rarr;</a></p></div></body></html>';
    exit;
}

/* ── artikelen (eigen pagina's, data uit Supabase) ─────────────────────── */

const SB_URL = 'https://vodswfyhlwvhhkqewtap.supabase.co';
const SB_KEY = 'sb_publishable_TWZO4LBJZCVPuXG9pAknyA_7gxtFNfu';

/** De map waar de app staat, afgeleid uit de omgeving (lokaal "/", live "/Bijbelonline/"). */
function app_root(): string {
    $d = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    return $d . '/';
}

/** null = Supabase niet bereikbaar; [] = geen rijen */
function sb_articles(string $query): ?array {
    $ch = curl_init(SB_URL . '/rest/v1/bible_articles?' . $query);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_HTTPHEADER => ['apikey: ' . SB_KEY, 'Authorization: Bearer ' . SB_KEY],
    ]);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    if ($res === false || $code !== 200) return null;
    $data = json_decode((string) $res, true);
    return is_array($data) ? $data : null;
}

/** tekst -> HTML.
 *  {{Genesis 1:27}} wordt een link naar het vers (de schrijver kiest dat zelf), {{youtube:<11 tekens>}} de ingebedde video zelf (geen knop),
 *  [[Gebed]] een link naar een onderwerp, een los boek (Daniël) een blauw onderstreepte naam zonder link.
 *  Een vers dat niet is gemarkeerd blijft gewone tekst. */
function article_html(string $text, array $BOOKS): string {
    $byName = [];
    foreach ($BOOKS as $b) $byName[$b['name']] = $b;
    $names = array_map(fn($n) => preg_quote($n, '/'), array_keys($byName));
    usort($names, fn($x, $y) => mb_strlen($y) <=> mb_strlen($x));
    $alt = implode('|', $names);

    $verseHref = function (array $book, int $ch, string $verse): ?string {
        if ($ch < 1 || $ch > count($book['chapters'])) return null;
        $href = app_root() . $book['slug'] . '/' . $ch . '/';
        return $verse !== '' ? $href . $verse . '/' : $href;
    };

    $escaped = e(trim($text));
    $linked = preg_replace_callback(
        '/\[\[([^\]]+)\]\]|\{\{([^}]+)\}\}|(?<![\p{L}\d])(' . $alt . ')(?:\s(\d+)(?::(\d+(?:-\d+)?))?)?(?![\p{L}\d])/u',
        function (array $m) use ($byName, $alt, $verseHref) {
            if (!empty($m[1])) {
                $name = html_entity_decode($m[1], ENT_QUOTES, 'UTF-8');
                $slug = slugify($name);
                $d = topic_shard(topic_key($slug));
                if (!empty($d[$slug]['i'])) {
                    $en = (string) ($d[$slug]['e'] ?? $d[$slug]['n'] ?? $name);
                    return '<a href="' . e(app_root() . 'onderwerpen/?onderwerp=' . rawurlencode($en)) . '">' . $m[1] . '</a>';
                }
                return $m[1];
            }
            if (isset($m[2]) && $m[2] !== '') {
                // {{forum:240}} = knop naar die discussie op het forum (alleen het nummer staat in de data)
                if (preg_match('/^forum:(\d{1,9})$/', $m[2], $f)) {
                    return '<a class="onk-forum" target="_blank" href="https://desamenkomst.nl/forum/?topic=' . $f[1] . '" rel="noopener">Lees de discussie op het forum &rarr;</a>';
                }
                // {{youtube-link:Wr4cOktBoxE}} = alleen een link naar de video (de schrijver koos "link" in plaats van ingebed)
                if (preg_match('/^youtube-link:([A-Za-z0-9_-]{11})$/', $m[2], $yl)) {
                    return '<a class="onk-forum" target="_blank" href="https://www.youtube.com/watch?v=' . $yl[1] . '" rel="noopener">Bekijk de video op YouTube &rarr;</a>';
                }
                // {{youtube:Wr4cOktBoxE}} = de video zelf, ingebed (alleen de 11 tekens van de video staan in de data)
                if (preg_match('/^youtube:([A-Za-z0-9_-]{11})$/', $m[2], $y)) {
                    return '<span class="onk-video" style="display:block;position:relative;width:100%;padding-bottom:56.25%;margin:.4rem 0 1.1rem;border-radius:12px;overflow:hidden;border:1px solid rgba(29,43,51,.1);background:#000">'
                        . '<iframe src="https://www.youtube.com/embed/' . $y[1] . '" title="Video" loading="lazy" allowfullscreen '
                        . 'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" '
                        . 'style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></span>';
                }
                if (preg_match('/^(' . $alt . ')\s(\d+)(?::(\d+(?:-\d+)?))?$/u', $m[2], $v) && isset($byName[$v[1]])) {
                    $href = $verseHref($byName[$v[1]], (int) $v[2], $v[3] ?? '');
                    if ($href !== null) {
                        return '<a href="' . e($href) . '">' . $m[2] . '</a>';
                    }
                }
                return $m[2];
            }
            // een los boek of naam: blauw onderstreept, niet klikbaar
            if (!isset($m[4]) || $m[4] === '') {
                return '<span class="onk-name">' . $m[3] . '</span>';
            }
            return $m[0]; // vers zonder markering: gewone tekst
        },
        $escaped
    );

    $paras = preg_split('/\n\s*\n/', $linked) ?: [];
    $out = '';
    foreach ($paras as $p) {
        if (trim($p) === '') continue;
        $out .= '<p>' . nl2br($p, false) . '</p>';
    }
    return $out;
}

function render_articles_index(array $BOOKS): void {
    if (!is_bot()) {
        header('Location: ' . app_root() . 'gemeenschap/#artikelen', true, 302);
        exit;
    }
    $rows = sb_articles('select=slug,title,created_at&status=eq.approved&body=not.like.' . rawurlencode('*{{forum:*') . '&order=created_at.desc');
    $canonical = SITE . '/artikelen/';
    $lis = '';
    if (is_array($rows)) {
        foreach ($rows as $r) {
            $lis .= '<li><a href="' . e(SITE . '/artikelen/' . $r['slug'] . '/') . '">' . e($r['title']) . '</a></li>';
        }
    }
    $empty = $rows !== null && count($rows) === 0 ? '<p class="sub">Nog geen artikelen.</p>' : '';
    $down = $rows === null ? '<p class="sub">Artikelen zijn tijdelijk niet beschikbaar.</p>' : '';
    $html = page_head([
        'title' => 'Artikelen — De Bijbel Online',
        'desc' => 'Artikelen over de Bijbel, met verwijzingen naar de Bijbeltekst.',
        'canonical' => $canonical,
        'jsonld' => ['@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'Artikelen', 'url' => $canonical],
    ])
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; Artikelen</nav>'
    . '<h1>Artikelen</h1>' . $empty . $down
    . '<ul class="cols" style="columns:1">' . $lis . '</ul>'
    . '</div>' . article_admin_script() . '</body></html>';
    out($html);
}

function render_article(string $slug, array $BOOKS): void {
    $rows = sb_articles('select=slug,title,body,created_at&status=eq.approved&slug=eq.' . rawurlencode($slug) . '&limit=1');
    if ($rows === null) {
        http_response_code(503);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'Artikelen zijn tijdelijk niet beschikbaar.';
        exit;
    }
    if (count($rows) === 0) {
        http_response_code(404);
        echo page_head([
            'title' => 'Artikel niet gevonden — De Bijbel Online',
            'desc' => 'Dit artikel bestaat niet.',
            'canonical' => SITE . '/artikelen/',
            'robots' => 'noindex, follow',
            'jsonld' => ['@context' => 'https://schema.org', '@type' => 'WebPage', 'name' => '404'],
        ]) . '<div class="wrap"><h1>Artikel niet gevonden</h1><p><a href="' . SITE . '/artikelen/">Naar alle artikelen &rarr;</a></p></div></body></html>';
        exit;
    }
    $a = $rows[0];
    // Oude nagemaakte forum-artikelen: geen tussenstap, direct naar de discussie op het forum.
    if (preg_match('/\{\{forum:(\d{1,9})\}\}/', (string) $a['body'], $fm)) {
        header('Location: https://desamenkomst.nl/forum/?topic=' . $fm[1], true, 301);
        exit;
    }
    if (($_GET['fragment'] ?? '') === '1') {
        header('Content-Type: text/html; charset=utf-8');
        echo article_html((string) $a['body'], $BOOKS);
        exit;
    }
    if (!is_bot()) {
        header('Location: ' . app_root() . 'gemeenschap/#artikel/' . rawurlencode($a['slug']), true, 302);
        exit;
    }
    $canonical = SITE . '/artikelen/' . $a['slug'] . '/';
    $plain = trim(preg_replace('/\s+/', ' ', strip_tags((string) $a['body'])));
    $desc = mb_strlen($plain) > 155 ? mb_substr($plain, 0, 152) . '...' : $plain;
    $html = page_head([
        'title' => $a['title'] . ' — De Bijbel Online',
        'desc' => $desc,
        'canonical' => $canonical,
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $a['title'],
            'url' => $canonical,
            'datePublished' => $a['created_at'],
            'publisher' => ['@type' => 'Organization', 'name' => 'De Samenkomst'],
        ],
    ])
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; <a href="' . SITE . '/artikelen/">Artikelen</a> &rsaquo; ' . e($a['title']) . '</nav>'
    . '<h1>' . e($a['title']) . '</h1>'
    . '<style>.article .onk-name{color:#29546C;text-decoration:underline dotted;text-underline-offset:3px}</style>'
    . '<div class="article">' . article_html((string) $a['body'], $BOOKS) . '</div>'
    . '</div>' . article_admin_script() . '</body></html>';
    out($html);
}

/** Pagina's zijn alleen lezen; beheren gebeurt op de Artikelen-pagina in de app. */
function article_admin_script(): string {
    return '';
}


/* ── vertalingen (HSV, NBG 1951, KJV, …): eigen hoofdstukpagina's per versie ──
 * Alles komt uit het register data/seo/versions.json (slug, key, naam, taal, bestand).
 * Een nieuwe versie toevoegen = een regel in het register + data/seo/<bestand>.json
 * (zelfde schema als sv.json). Geen versienamen in deze code.
 * Adressen: /<versie-slug>/<boek>/ en /<versie-slug>/<boek>/<hoofdstuk>/ ;
 * de primaire versie (Statenvertaling) houdt de adressen zonder voorvoegsel. */

function versions(): array {
    static $v = null;
    if ($v === null) {
        $v = [];
        $d = json_decode((string) @file_get_contents(DATA_DIR . '/seo/versions.json'), true);
        foreach (is_array($d) ? $d : [] as $r) {
            if (is_array($r) && isset($r['slug'], $r['key'])) {
                $v[(string) $r['slug']] = $r;
            }
        }
    }
    return $v;
}

function version_books(array $V): ?array {
    static $cache = [];
    $f = (string) ($V['file'] ?? '');
    if ($f === '' || !preg_match('/^[a-z0-9_-]+\.json$/', $f)) return null;
    if (!array_key_exists($f, $cache)) {
        $d = json_decode((string) @file_get_contents(DATA_DIR . '/seo/' . $f), true);
        $cache[$f] = is_array($d) ? $d : null;
    }
    return $cache[$f];
}

function version_book_name(array $V, array $book): string {
    return (string) (($V['bookNames'] ?? [])[$book['code']] ?? $book['name']);
}

function version_url(array $V, string $bslug = '', ?int $ch = null): string {
    $u = SITE . '/';
    if (empty($V['primary'])) $u .= $V['slug'] . '/';
    if ($bslug !== '') $u .= $bslug . '/';
    if ($ch !== null) $u .= $ch . '/';
    return $u;
}

/** "Lees ook in: …" met een gewone link naar dezelfde plek in de andere versies */
function version_switch_links(array $cur, string $bslug, ?int $ch): string {
    $out = [];
    foreach (versions() as $V) {
        if ($V['key'] === $cur['key']) continue;
        if (empty($V['primary']) && version_books($V) === null) continue;
        $out[] = '<a href="' . e(version_url($V, $bslug, $ch)) . '">' . e((string) ($V['short'] ?? $V['name'])) . '</a>';
    }
    if (!$out) return '';
    $en = ($cur['lang'] ?? 'nl') === 'en';
    return '<p style="font-family:system-ui,sans-serif;font-size:.9rem">' . ($en ? 'Also read in: ' : 'Lees ook in: ')
         . implode(' &middot; ', $out) . '</p>';
}

/** een gewone bezoeker (geen crawler) gaat meteen door naar de app; crawlers krijgen de tekst */
function bounce_to_url(string $to): void {
    if (is_bot()) {
        return;
    }
    header('Location: ' . $to, true, 302);
}

function render_version_book(array $V, array $book, array $BOOKS, array $titles): void {
    $vb = version_books($V);
    $vbook = $vb[$book['idx']] ?? null;
    if (!$vbook || ($vbook['code'] ?? '') !== $book['code']) serve_app_shell();
    $en = ($V['lang'] ?? 'nl') === 'en';
    $name = version_book_name($V, $book);
    $short = (string) ($V['short'] ?? '');
    $vname = (string) ($V['name'] ?? $short);
    $nCh = count($vbook['chapters']);
    $canonical = version_url($V, $book['slug']);
    $lis = '';
    $totV = 0;
    for ($i = 0; $i < $nCh; $i++) {
        $n = $i + 1;
        $t = $en ? '' : ($titles[$book['code']][$i] ?? '');
        $vv = $vbook['chapters'][$i]['v'] ?? [];
        $totV += count($vv);
        $words = $vv ? preg_split('/\s+/u', trim((string) $vv[0]), -1, PREG_SPLIT_NO_EMPTY) : [];
        $snip = $words ? implode(' ', array_slice($words, 0, 22)) . (count($words) > 22 ? ' …' : '') : '';
        $lis .= '<li><a href="' . e(version_url($V, $book['slug'], $n)) . '">' . e($name) . ' ' . $n . '</a>'
              . ($t !== '' ? ' &mdash; ' . e($t) : '')
              . ' <span class="vc">(' . count($vv) . ($en ? ' verses' : ' verzen') . ')</span>'
              . ($snip !== '' ? '<br><span class="snip">1. ' . e($snip) . '</span>' : '')
              . '</li>';
    }
    if ($en) {
        $title = $name . ' KJV — ' . $vname . ' online, all ' . $nCh . ' chapters';
        $desc = 'Read the book of ' . $name . ' in the ' . $vname . ' (' . $short . ') online, free. All ' . $nCh . ' chapters, chapter by chapter.';
        $intro = '<p>The book of ' . e($name) . ' has ' . $nCh . ' chapter' . ($nCh === 1 ? '' : 's') . ' and ' . $totV . ' verses in the ' . e($vname) . '. Below is the beginning of verse 1 for each chapter.</p>';
        $sub = e($vname) . ' &middot; ' . $nCh . ($nCh === 1 ? ' chapter' : ' chapters') . ' &middot; ' . $totV . ' verses';
        $home = 'The Bible Online';
        $cta = 'Open the interactive Bible &rarr;';
    } else {
        $title = $name . ' ' . $short . ' online lezen — ' . $vname . ', alle ' . $nCh . ' hoofdstukken';
        $desc = 'Lees het boek ' . $name . ' online in de ' . $vname . ' (' . $short . '). Alle ' . $nCh . ' hoofdstukken met verzen, van hoofdstuk 1 tot ' . $nCh . '.';
        $intro = '<p>Het boek ' . e($name) . ' bestaat uit ' . $nCh . ' hoofdstuk' . ($nCh === 1 ? '' : 'ken')
               . ' en ' . $totV . ' verzen in de ' . e($vname) . '. Hieronder staat per hoofdstuk het begin van vers 1.</p>';
        $sub = e($vname) . ' &middot; ' . $nCh . ($nCh === 1 ? ' hoofdstuk' : ' hoofdstukken') . ' &middot; ' . $totV . ' verzen';
        $home = 'De Bijbel Online';
        $cta = 'Open de interactieve Bijbel &rarr;';
    }
    $appUrl = SITE . '/?v=' . $V['key'];
    bounce_to_url($appUrl);
    $html = page_head([
        'title' => $title,
        'desc'  => $desc,
        'canonical' => $canonical,
        'lang' => $V['lang'] ?? 'nl',
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@type' => 'Book',
            'name' => $name . ' (' . $short . ')',
            'inLanguage' => $V['lang'] ?? 'nl',
            'url' => $canonical,
            'bookFormat' => 'https://schema.org/EBook',
            'isPartOf' => ['@type' => 'Book', 'name' => $vname, 'url' => SITE . '/' . $V['slug'] . '/'],
        ],
    ])
    . redirect_script_url($appUrl)
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">' . $home . '</a> &rsaquo; <a href="' . e(SITE . '/' . $V['slug'] . '/') . '">' . e($vname) . '</a> &rsaquo; ' . e($name) . '</nav>'
    . '<h1>' . e($name) . ' ' . e($short) . '</h1><p class="sub">' . $sub . '</p>'
    . $intro
    . version_switch_links($V, $book['slug'], null)
    . '<ul class="cols">' . $lis . '</ul>'
    . '<a class="cta" href="' . e($appUrl) . '">' . $cta . '</a>'
    . '</div></body></html>';
    out($html);
}

function render_version_chapter(array $V, array $book, int $ch, array $BOOKS, array $titles): void {
    $vb = version_books($V);
    $vbook = $vb[$book['idx']] ?? null;
    if (!$vbook || ($vbook['code'] ?? '') !== $book['code']) serve_app_shell();
    $verses = $vbook['chapters'][$ch - 1]['v'] ?? [];
    if (!$verses) not_found();
    $en = ($V['lang'] ?? 'nl') === 'en';
    $slug = $book['slug'];
    $code = $book['code'];
    $name = version_book_name($V, $book);
    $short = (string) ($V['short'] ?? '');
    $vname = (string) ($V['name'] ?? $short);
    $nCh = count($vbook['chapters']);
    $t = $en ? '' : (string) ($titles[$code][$ch - 1] ?? '');
    $ref = $name . ' ' . $ch;
    $idx = $book['idx'];

    $canonical = version_url($V, $slug, $ch);
    $bookUrl = version_url($V, $slug);
    $prev = $ch > 1 ? version_url($V, $slug, $ch - 1)
        : ($idx > 0 ? version_url($V, $BOOKS[$idx - 1]['slug'], count($BOOKS[$idx - 1]['chapters'])) : null);
    $next = $ch < $nCh ? version_url($V, $slug, $ch + 1)
        : ($idx < count($BOOKS) - 1 ? version_url($V, $BOOKS[$idx + 1]['slug'], 1) : null);

    $bodyHtml = '';
    $plain = [];
    foreach ($verses as $i => $txt) {
        $txt = (string) $txt;
        if ($txt === '') continue;
        $n = $i + 1;
        $bodyHtml .= '<p class="verse" id="v' . $n . '"><span class="vn">' . $n . '</span>' . e($txt) . '</p>' . "\n";
        $plain[] = $txt;
    }
    $snippet = mb_substr(preg_replace('/\s+/', ' ', implode(' ', $plain)), 0, 160, 'UTF-8');

    if ($en) {
        $title = $ref . ' KJV — ' . $vname . ' online';
        $desc = 'Read ' . $ref . ' in the ' . $vname . ' (' . $short . ') online, free. ' . $snippet;
        $home = 'The Bible Online';
        $chapterWord = 'Chapter';
        $cta = 'Read ' . $ref . ' in the interactive Bible &rarr;';
        $prevL = '&larr; Previous';
        $nextL = 'Next &rarr;';
    } else {
        $title = $ref . ' ' . $short . ' online lezen — ' . ($t !== '' ? $t : $vname);
        $desc = $ref . ' online lezen in de ' . $vname . ' (' . $short . ')' . ($t !== '' ? ' — ' . $t : '') . '. ' . $snippet;
        $home = 'De Bijbel Online';
        $chapterWord = 'Hoofdstuk';
        $cta = 'Lees ' . $ref . ' in de interactieve Bijbel &rarr;';
        $prevL = '&larr; Vorige';
        $nextL = 'Volgende &rarr;';
    }
    $appUrl = SITE . '/?ref=' . $code . '.' . $ch . '&v=' . $V['key'];
    bounce_to_url($appUrl);

    $jsonld = [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@type' => 'Article',
                'headline' => $ref . ' (' . $short . ')' . ($t !== '' ? ' — ' . $t : ''),
                'articleSection' => $name,
                'inLanguage' => $V['lang'] ?? 'nl',
                'isPartOf' => ['@type' => 'Book', 'name' => $name, 'url' => $bookUrl],
                'mainEntityOfPage' => $canonical,
                'about' => ['@type' => 'Thing', 'name' => $ref],
                'publisher' => ['@type' => 'Organization', 'name' => 'De Samenkomst', 'url' => 'https://desamenkomst.nl/'],
            ],
            [
                '@type' => 'BreadcrumbList',
                'itemListElement' => [
                    ['@type' => 'ListItem', 'position' => 1, 'name' => $home, 'item' => SITE . '/'],
                    ['@type' => 'ListItem', 'position' => 2, 'name' => $vname, 'item' => SITE . '/' . $V['slug'] . '/'],
                    ['@type' => 'ListItem', 'position' => 3, 'name' => $name, 'item' => $bookUrl],
                    ['@type' => 'ListItem', 'position' => 4, 'name' => $chapterWord . ' ' . $ch, 'item' => $canonical],
                ],
            ],
        ],
    ];

    $prevA = $prev ? '<a href="' . e($prev) . '">' . $prevL . '</a>' : '<span></span>';
    $nextA = $next ? '<a href="' . e($next) . '">' . $nextL . '</a>' : '<span></span>';
    $crumbs = '<nav class="crumbs"><a href="' . SITE . '/">' . $home . '</a> &rsaquo; <a href="' . e(SITE . '/' . $V['slug'] . '/') . '">' . e($vname)
            . '</a> &rsaquo; <a href="' . e($bookUrl) . '">' . e($name) . '</a> &rsaquo; ' . $chapterWord . ' ' . $ch . '</nav>';

    $extra = version_switch_links($V, $slug, $ch);
    if (!$en) {
        $extra .= topics_block($code, $ch, null, null);
    }

    $html = page_head([
        'title' => $title,
        'desc' => $desc,
        'canonical' => $canonical,
        'lang' => $V['lang'] ?? 'nl',
        'jsonld' => $jsonld,
        'prev' => $prev,
        'next' => $next,
    ])
    . redirect_script_url($appUrl)
    . '<div class="wrap">'
    . $crumbs
    . '<h1>' . e($ref) . ' ' . e($short) . '</h1>'
    . '<p class="sub">' . e($vname) . ($t !== '' ? ' &middot; ' . e($t) : '') . '</p>'
    . $bodyHtml
    . $extra
    . '<a class="cta" href="' . e($appUrl) . '">' . $cta . '</a>'
    . '<nav class="pager">' . $prevA . $nextA . '</nav>'
    . '</div></body></html>';
    out($html);
}

/* ── route ─────────────────────────────────────────────────────────────── */

$path = $_GET['seo_path'] ?? ($_SERVER['PATH_INFO'] ?? '');
$path = trim((string) $path, '/');
$parts = $path === '' ? [] : explode('/', $path);
$parts = array_values(array_filter(array_map('rawurldecode', $parts), fn($p) => $p !== ''));

/* /artikelen/ + /artikelen/<slug>/ — eigen pagina's uit Supabase */
if (count($parts) >= 1 && mb_strtolower($parts[0]) === 'artikelen') {
    if (count($parts) === 1) {
        render_articles_index($BOOKS);
    }
    if (count($parts) === 2) {
        render_article(mb_strtolower($parts[1]), $BOOKS);
    }
}

/* /boeken/ — all books */
if (count($parts) === 1 && mb_strtolower($parts[0]) === 'boeken') {
    render_books_index($BOOKS);
}

/* /onderwerpen/ + /onderwerpen/<slug>/ + /onderwerpen/letter-<x>/ */
if (count($parts) === 2 && mb_strtolower($parts[0]) === 'onderwerpen') {
    $tslug = mb_strtolower($parts[1]);
    if (preg_match('/^letter-([a-z])$/', $tslug, $lm)) {
        render_topic_letter($lm[1]);
    }
    render_topic($tslug);
}

/* /<versie>/<boek>/ en /<versie>/<boek>/<hoofdstuk>/ — eigen pagina's per vertaling (register: data/seo/versions.json) */
if (count($parts) >= 2) {
    $vregistry = versions();
    $vslug = mb_strtolower($parts[0]);
    if (isset($vregistry[$vslug])) {
        $V = $vregistry[$vslug];
        $vb = slugify($parts[1]);
        if (!isset($BY_SLUG[$vb]) || count($parts) > 3) {
            serve_app_shell();
        }
        if (!empty($V['primary'])) {
            // de primaire versie heeft geen voorvoegsel: één adres per tekst
            $to = SITE . '/' . $vb . '/' . (isset($parts[2]) ? rawurlencode((string) $parts[2]) . '/' : '');
            header('Location: ' . $to, true, 301);
            exit;
        }
        $vbook = $BY_SLUG[$vb];
        if (count($parts) === 2) {
            render_version_book($V, $vbook, $BOOKS, $titles);
        }
        $vch = filter_var($parts[2], FILTER_VALIDATE_INT);
        if ($vch === false || $vch < 1 || $vch > count($vbook['chapters'])) {
            not_found();
        }
        render_version_chapter($V, $vbook, $vch, $BOOKS, $titles);
    }
}

/* everything else needs a known book slug as the first segment */
if (count($parts) >= 1) {
    $bslug = slugify($parts[0]);
    if (!isset($BY_SLUG[$bslug])) {
        // not a book — hand back to the SPA (could be an app route / typo)
        serve_app_shell();
    }
    $book = $BY_SLUG[$bslug];

    if (count($parts) === 1) {
        render_book($book, $BOOKS, $titles);
    }

    $ch = filter_var($parts[1] ?? '', FILTER_VALIDATE_INT);
    if ($ch === false || $ch < 1 || $ch > count($book['chapters'])) {
        not_found();
    }

    if (count($parts) === 2) {
        render_chapter($book, $ch, $BOOKS, $titles, null, null);
    }

    if (count($parts) === 3 && preg_match('/^(\d+)(?:-(\d+))?$/', $parts[2], $m)) {
        $vs = (int) $m[1];
        $ve = isset($m[2]) ? (int) $m[2] : $vs;
        $total = count($book['chapters'][$ch - 1]['v']);
        if ($vs < 1 || $vs > $total) {
            not_found();
        }
        $ve = max($vs, min($ve, $total));
        render_chapter($book, $ch, $BOOKS, $titles, $vs, $ve);
    }
}

serve_app_shell();

/* ── renderers ─────────────────────────────────────────────────────────── */

function render_books_index(array $BOOKS): void {
    $canonical = SITE . '/boeken/';
    $lis = '';
    foreach ($BOOKS as $b) {
        $lis .= '<li><a href="' . SITE . '/' . $b['slug'] . '/">' . e($b['name']) . '</a> <span style="color:#7c8a94">(' . count($b['chapters']) . ')</span></li>';
    }
    $html = page_head([
        'title' => 'Alle 66 bijbelboeken online lezen — Statenvertaling',
        'desc'  => 'Blader door alle 66 bijbelboeken van de Statenvertaling: van Genesis tot Openbaring. Lees elk hoofdstuk en elk vers online.',
        'canonical' => $canonical,
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => 'Alle bijbelboeken',
            'url' => $canonical,
            'isPartOf' => ['@type' => 'WebSite', 'name' => 'De Bijbel Online', 'url' => SITE . '/'],
        ],
    ])
    . redirect_script('')
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; Alle boeken</nav>'
    . '<h1>Alle bijbelboeken</h1><p class="sub">Statenvertaling &middot; 66 boeken</p>'
    . '<ul class="cols">' . $lis . '</ul>'
    . '<a class="cta" href="' . SITE . '/">Open de interactieve Bijbel &rarr;</a>'
    . '</div></body></html>';
    out($html);
}

function render_book(array $book, array $BOOKS, array $titles): void {
    $slug = $book['slug'];
    $name = $book['name'];
    $code = $book['code'];
    $nCh = count($book['chapters']);
    $canonical = SITE . '/' . $slug . '/';

    // per hoofdstuk: het begin van vers 1 (letterlijke tekst, afgekort) en het aantal verzen
    $lis = '';
    $totV = 0;
    for ($i = 0; $i < $nCh; $i++) {
        $n = $i + 1;
        $t = $titles[$code][$i] ?? '';
        $vv = $book['chapters'][$i]['v'] ?? [];
        $totV += count($vv);
        $words = $vv ? preg_split('/\s+/u', trim((string)$vv[0]), -1, PREG_SPLIT_NO_EMPTY) : [];
        $snip = $words ? implode(' ', array_slice($words, 0, 22)) . (count($words) > 22 ? ' …' : '') : '';
        $lis .= '<li><a href="' . SITE . '/' . $slug . '/' . $n . '/">' . e($name) . ' ' . $n . '</a>'
              . ($t !== '' ? ' &mdash; ' . e($t) : '')
              . ' <span class="vc">(' . count($vv) . ' verzen)</span>'
              . ($snip !== '' ? '<br><span class="snip">1. ' . e($snip) . '</span>' : '')
              . '</li>';
    }
    $intro = '<p>Het boek ' . e($name) . ' bestaat uit ' . $nCh . ' hoofdstuk' . ($nCh === 1 ? '' : 'ken')
           . ' en ' . $totV . ' verzen in de Statenvertaling. Hieronder staat per hoofdstuk het begin van vers 1.</p>';

    $html = page_head([
        'title' => $name . ' online lezen (Statenvertaling) — alle ' . $nCh . ' hoofdstukken',
        'desc'  => 'Lees het boek ' . $name . ' online in de Statenvertaling. Alle ' . $nCh . ' hoofdstukken met verzen, van hoofdstuk 1 tot ' . $nCh . '.',
        'canonical' => $canonical,
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@type' => 'Book',
            'name' => $name,
            'inLanguage' => 'nl',
            'url' => $canonical,
            'bookFormat' => 'https://schema.org/EBook',
            'isPartOf' => ['@type' => 'Book', 'name' => 'De Bijbel (Statenvertaling)', 'url' => SITE . '/'],
            'hasPart' => array_map(fn($i) => [
                '@type' => 'Chapter',
                'name' => $name . ' ' . ($i + 1),
                'url' => SITE . '/' . $slug . '/' . ($i + 1) . '/',
            ], range(0, $nCh - 1)),
        ],
    ])
    . redirect_script('')
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; <a href="' . SITE . '/boeken/">Boeken</a> &rsaquo; ' . e($name) . '</nav>'
    . '<h1>' . e($name) . '</h1><p class="sub">Statenvertaling &middot; ' . $nCh . ($nCh === 1 ? ' hoofdstuk' : ' hoofdstukken') . ' &middot; ' . $totV . ' verzen</p>'
    . $intro
    . version_switch_links(versions()['statenvertaling'] ?? ['key' => 'sv', 'lang' => 'nl'], $slug, null)
    . '<ul class="cols">' . $lis . '</ul>'
    . '<a class="cta" href="' . SITE . '/">Open de interactieve Bijbel &rarr;</a>'
    . '</div></body></html>';
    out($html);
}

function render_chapter(array $book, int $ch, array $BOOKS, array $titles, ?int $vs, ?int $ve): void {
    $slug = $book['slug'];
    $name = $book['name'];
    $code = $book['code'];
    $idx = $book['idx'];
    $i = $ch - 1;
    $chap = $book['chapters'][$i];
    $verses = $chap['v'];
    $headings = $chap['h'] ?? [];
    $nCh = count($book['chapters']);
    $nV = count($verses);
    $t = $titles[$code][$i] ?? '';

    $isRange = $vs !== null;
    $rangeLabel = '';
    if ($isRange) {
        $rangeLabel = $vs === $ve ? ":$vs" : ":$vs-$ve";
    }

    // canonical + prev/next
    if ($isRange) {
        $canonical = SITE . '/' . $slug . '/' . $ch . '/' . ($vs === $ve ? $vs : "$vs-$ve") . '/';
        $prev = $vs > 1 ? SITE . '/' . $slug . '/' . $ch . '/' . ($vs - 1) . '/' : SITE . '/' . $slug . '/' . $ch . '/';
        $next = $ve < $nV ? SITE . '/' . $slug . '/' . $ch . '/' . ($ve + 1) . '/' : null;
    } else {
        $canonical = SITE . '/' . $slug . '/' . $ch . '/';
        $prev = $ch > 1
            ? SITE . '/' . $slug . '/' . ($ch - 1) . '/'
            : ($idx > 0 ? SITE . '/' . $BOOKS[$idx - 1]['slug'] . '/' . count($BOOKS[$idx - 1]['chapters']) . '/' : null);
        $next = $ch < $nCh
            ? SITE . '/' . $slug . '/' . ($ch + 1) . '/'
            : ($idx < count($BOOKS) - 1 ? SITE . '/' . $BOOKS[$idx + 1]['slug'] . '/1/' : null);
    }

    // which verses to print
    $from = $isRange ? $vs : 1;
    $to = $isRange ? $ve : $nV;

    // body text + snippet
    $bodyHtml = '';
    $plain = [];
    for ($n = $from; $n <= $to; $n++) {
        $txt = $verses[$n - 1] ?? '';
        if ($txt === '') continue;
        if (isset($headings[(string) $n]) && !$isRange) {
            $bodyHtml .= '<p class="heading">' . e($headings[(string) $n]) . '</p>';
        }
        $hl = $isRange ? ' hl' : '';
        $bodyHtml .= '<p class="verse' . $hl . '" id="v' . $n . '"><span class="vn">' . $n . '</span>' . e($txt) . '</p>' . "\n";
        $plain[] = $txt;
    }
    $snippet = mb_substr(preg_replace('/\s+/', ' ', implode(' ', $plain)), 0, 160, 'UTF-8');

    // titles
    if ($isRange) {
        $ref = $name . ' ' . $ch . $rangeLabel;
        $title = $ref . ' — Statenvertaling online' . ($t !== '' ? ' (' . $t . ')' : '');
        $desc = $ref . ' lezen in de Statenvertaling. ' . $snippet;
        $h1 = $ref;
    } else {
        $ref = $name . ' ' . $ch;
        $title = $ref . ($t !== '' ? ' — ' . $t : '') . ' (Statenvertaling online lezen)';
        $desc = $ref . ' online lezen in de Statenvertaling' . ($t !== '' ? ' — ' . $t : '') . '. ' . $snippet;
        $h1 = $ref;
    }

    $bookCanonical = SITE . '/' . $slug . '/';
    $appRef = $code . '.' . $ch . ($isRange ? '.' . ($vs === $ve ? $vs : "$vs-$ve") : '');

    // JSON-LD: Article + BreadcrumbList, and (for a chapter) each verse
    $breadcrumb = [
        '@type' => 'BreadcrumbList',
        'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'De Bijbel Online', 'item' => SITE . '/'],
            ['@type' => 'ListItem', 'position' => 2, 'name' => 'Boeken', 'item' => SITE . '/boeken/'],
            ['@type' => 'ListItem', 'position' => 3, 'name' => $name, 'item' => $bookCanonical],
            ['@type' => 'ListItem', 'position' => 4, 'name' => 'Hoofdstuk ' . $ch, 'item' => SITE . '/' . $slug . '/' . $ch . '/'],
        ],
    ];
    if ($isRange) {
        $breadcrumb['itemListElement'][] = ['@type' => 'ListItem', 'position' => 5, 'name' => $h1, 'item' => $canonical];
    }

    $article = [
        '@type' => 'Article',
        'headline' => $h1 . ($t !== '' && !$isRange ? ' — ' . $t : ''),
        'articleSection' => $name,
        'inLanguage' => 'nl',
        'isPartOf' => ['@type' => 'Book', 'name' => $name, 'url' => $bookCanonical],
        'mainEntityOfPage' => $canonical,
        'about' => ['@type' => 'Thing', 'name' => $ref],
        'publisher' => ['@type' => 'Organization', 'name' => 'De Samenkomst', 'url' => 'https://desamenkomst.nl/'],
    ];

    $jsonld = [
        '@context' => 'https://schema.org',
        '@graph' => [$article, $breadcrumb],
    ];

    bounce_to_app($appRef);

    $prevA = $prev ? '<a href="' . e($prev) . '">&larr; Vorige</a>' : '<span></span>';
    $nextA = $next ? '<a href="' . e($next) . '">Volgende &rarr;</a>' : '<span></span>';

    $crumbs = '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; <a href="' . SITE . '/boeken/">Boeken</a> &rsaquo; <a href="' . e($bookCanonical) . '">' . e($name) . '</a> &rsaquo; ';
    $crumbs .= $isRange
        ? '<a href="' . SITE . '/' . $slug . '/' . $ch . '/">Hoofdstuk ' . $ch . '</a> &rsaquo; ' . e($h1)
        : 'Hoofdstuk ' . $ch;
    $crumbs .= '</nav>';

    // a range page links back to the full chapter; a chapter page links to
    // a few common verse-range entry points so they get discovered/crawled.
    $extraLinks = '';
    if ($isRange) {
        $extraLinks = '<p style="font-family:system-ui,sans-serif;font-size:.9rem"><a href="' . SITE . '/' . $slug . '/' . $ch . '/">Lees heel ' . e($name) . ' ' . $ch . ' &rarr;</a></p>';
    }

    $extraLinks .= topics_block($code, $ch, $isRange ? $vs : null, $isRange ? $ve : null);

    $html = page_head([
        'title' => $title,
        'desc' => $desc,
        'canonical' => $canonical,
        'jsonld' => $jsonld,
        'prev' => $prev,
        'next' => $next,
    ])
    . redirect_script($appRef)
    . '<div class="wrap">'
    . $crumbs
    . '<h1>' . e($h1) . '</h1>'
    . '<p class="sub">Statenvertaling' . ($t !== '' ? ' &middot; ' . e($t) : '') . '</p>'
    . $bodyHtml
    . $extraLinks
    . '<a class="cta" href="' . e($canonical) . '">Lees ' . e($h1) . ' in de interactieve Bijbel &rarr;</a>'
    . '<nav class="pager">' . $prevA . $nextA . '</nav>'
    . '</div></body></html>';
    out($html);
}


/* ── onderwerpen (Bijbelse thema's) ────────────────────────────────────── */

/* Data staat in data/topics/seo/ (gemaakt door build-topic-seo.py):
 *   <a-z|0>.json   {slug: {n: naam, e: Engelse naam, r: [[code,hfst,vs,ve]], p: ouder, k: [kinderen], i: indexeerbaar}}
 *   ch-<CODE>.json {"<hoofdstuk>": [[slug, naam, vs, ve], ...]}
 * Een onderwerp met minder dan 3 teksten dat onder een ouder valt krijgt
 * noindex (staat wel op de ouderpagina), zodat de index niet vol dunne pagina's staat. */

function topic_shard(string $key): array {
    static $cache = [];
    if (!isset($cache[$key])) {
        $f = DATA_DIR . '/topics/seo/' . $key . '.json';
        $cache[$key] = is_file($f) ? (json_decode((string) file_get_contents($f), true) ?: []) : [];
    }
    return $cache[$key];
}

function topic_key(string $slug): string {
    $c = $slug[0] ?? '0';
    return ($c >= 'a' && $c <= 'z') ? $c : '0';
}

function topic_url(string $slug): string {
    return SITE . '/onderwerpen/' . $slug . '/';
}

function count_label(int $n): string {
    return $n === 1 ? '1 Bijbeltekst' : $n . ' Bijbelteksten';
}

/** "Genesis 3:15" of "Genesis 3:15-17" voor een verwijzing [code, hfst, vs, ve] */
function topic_ref_label(array $ref): string {
    global $BY_CODE;
    $b = $BY_CODE[$ref[0]] ?? null;
    if (!$b) return '';
    return $b['name'] . ' ' . $ref[1] . ':' . ($ref[2] === $ref[3] ? $ref[2] : $ref[2] . '-' . $ref[3]);
}

function topic_ref_url(array $ref): string {
    global $BY_CODE;
    $b = $BY_CODE[$ref[0]];
    return SITE . '/' . $b['slug'] . '/' . $ref[1] . '/' . ($ref[2] === $ref[3] ? $ref[2] : $ref[2] . '-' . $ref[3]) . '/';
}

/** de echte tekst van een verwijzing, zoals in de Statenvertaling */
function topic_ref_text(array $ref): string {
    global $BY_CODE;
    $b = $BY_CODE[$ref[0]] ?? null;
    $verses = $b['chapters'][$ref[1] - 1]['v'] ?? [];
    $out = '';
    for ($n = $ref[2]; $n <= $ref[3]; $n++) {
        $t = $verses[$n - 1] ?? '';
        if ($t === '') continue;
        $out .= '<span class="vn">' . $n . '</span>' . e($t) . ' ';
    }
    return trim($out);
}

/** onderwerpen die bij dit hoofdstuk (of dit vers / deze verzen) horen */
function topics_block(string $code, int $ch, ?int $vs, ?int $ve): string {
    $f = DATA_DIR . '/topics/seo/ch-' . $code . '.json';
    if (!is_file($f)) return '';
    $all = json_decode((string) file_get_contents($f), true)[(string) $ch] ?? [];
    if (!$all) return '';
    $pick = [];
    if ($vs !== null) {
        foreach ($all as $t) {
            if ($t[2] <= $ve && $t[3] >= $vs) $pick[] = $t;
        }
    }
    $title = 'Bijbelse onderwerpen bij dit vers';
    if (!$pick) {
        $pick = $all;
        $title = 'Bijbelse onderwerpen bij dit hoofdstuk';
    }
    $pick = array_slice($pick, 0, 12);
    $lis = '';
    foreach ($pick as $t) {
        $lis .= '<li><a href="' . e(topic_url($t[0])) . '">' . e($t[1]) . '</a></li>';
    }
    return '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">' . $title . '</h2>'
         . '<ul class="cols">' . $lis . '</ul>';
}

function render_topic(string $slug): void {
    global $BY_CODE;
    $d = topic_shard(topic_key($slug));
    $t = $d[$slug] ?? null;
    if (!$t) {
        // geen bekend onderwerp: de app mag het afhandelen
        serve_app_shell();
    }
    $name = $t['n'];
    $refs = $t['r'];
    $n = count($refs);
    $canonical = topic_url($slug);
    $head = $t['p'] ? (string) ($d[$t['p']]['n'] ?? '') : '';
    $letter = topic_key($slug);

    // titel: "Bijbelteksten over Vergeving" of "Vergeving: Van zonden — Bijbelteksten over Vergeving"
    $title = $head !== ''
        ? $name . ' — Bijbelteksten over ' . $head
        : 'Bijbelteksten over ' . $name;
    $first = $refs[0] ?? null;
    $snip = '';
    if ($first) {
        $snip = mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags(topic_ref_text($first)))), 0, 120, 'UTF-8');
        $snip = preg_replace('/^\d+\s*/', '', $snip);
    }
    $desc = count_label($n) . ' over ' . $name . ' in de Statenvertaling'
        . ($first ? ', onder andere ' . topic_ref_label($first) : '') . '.'
        . ($snip !== '' ? ' "' . $snip . '…"' : '');

    // verzen met tekst (maximaal 40), de rest als lijst met links
    $MAX = 40;
    $body = '';
    foreach (array_slice($refs, 0, $MAX) as $r) {
        if (!isset($BY_CODE[$r[0]])) continue;
        $body .= '<p class="verse"><a href="' . e(topic_ref_url($r)) . '"><strong>' . e(topic_ref_label($r)) . '</strong></a> '
               . topic_ref_text($r) . '</p>' . "\n";
    }
    $more = '';
    if ($n > $MAX) {
        $lis = '';
        foreach (array_slice($refs, $MAX) as $r) {
            if (!isset($BY_CODE[$r[0]])) continue;
            $lis .= '<li><a href="' . e(topic_ref_url($r)) . '">' . e(topic_ref_label($r)) . '</a></li>';
        }
        $more = '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Meer teksten bij ' . e($name) . '</h2><ul class="cols">' . $lis . '</ul>';
    }

    // onderwerpen eronder en ernaast
    $rel = '';
    $kids = array_filter($t['k'] ?? [], fn($k) => isset($d[$k]));
    if ($kids) {
        $lis = '';
        foreach (array_slice($kids, 0, 60) as $k) {
            $lis .= '<li><a href="' . e(topic_url($k)) . '">' . e($d[$k]['n']) . '</a> <span style="color:#7c8a94">(' . count($d[$k]['r']) . ')</span></li>';
        }
        $rel .= '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Onderwerpen onder ' . e($name) . '</h2><ul class="cols">' . $lis . '</ul>';
    }
    if ($t['p'] && isset($d[$t['p']])) {
        $sib = array_values(array_filter($d[$t['p']]['k'] ?? [], fn($k) => $k !== $slug && isset($d[$k])));
        $lis = '<li><a href="' . e(topic_url($t['p'])) . '"><strong>' . e($d[$t['p']]['n']) . '</strong></a></li>';
        foreach (array_slice($sib, 0, 24) as $k) {
            $lis .= '<li><a href="' . e(topic_url($k)) . '">' . e($d[$k]['n']) . '</a></li>';
        }
        $rel .= '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Verwante onderwerpen</h2><ul class="cols">' . $lis . '</ul>';
    }

    $crumbs = '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; <a href="' . SITE . '/onderwerpen/">Onderwerpen</a>'
        . ' &rsaquo; <a href="' . SITE . '/onderwerpen/letter-' . e($letter) . '/">' . strtoupper($letter === '0' ? '0-9' : $letter) . '</a>'
        . ($t['p'] && isset($d[$t['p']]) ? ' &rsaquo; <a href="' . e(topic_url($t['p'])) . '">' . e($d[$t['p']]['n']) . '</a>' : '')
        . ' &rsaquo; ' . e($name) . '</nav>';

    $crumbLd = [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'De Bijbel Online', 'item' => SITE . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => 'Onderwerpen', 'item' => SITE . '/onderwerpen/'],
    ];
    if ($t['p'] && isset($d[$t['p']])) {
        $crumbLd[] = ['@type' => 'ListItem', 'position' => 3, 'name' => $d[$t['p']]['n'], 'item' => topic_url($t['p'])];
    }
    $crumbLd[] = ['@type' => 'ListItem', 'position' => count($crumbLd) + 1, 'name' => $name, 'item' => $canonical];

    $indexable = !empty($t['i']);
    $robots = $indexable ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow';

    // mensen gaan door naar het onderwerp in de app (de app zoekt op de Engelse naam)
    $appUrl = SITE . '/onderwerpen/?onderwerp=' . rawurlencode($t['e']);
    if (!is_bot()) {
        header('Location: ' . $appUrl, true, 302);
    }

    $html = page_head([
        'title' => $title . ' | De Bijbel Online',
        'desc' => $desc,
        'canonical' => $canonical,
        'robots' => $robots,
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'Article',
                    'headline' => $title,
                    'inLanguage' => 'nl',
                    'about' => ['@type' => 'Thing', 'name' => $name],
                    'mainEntityOfPage' => $canonical,
                    'publisher' => ['@type' => 'Organization', 'name' => 'De Samenkomst', 'url' => 'https://desamenkomst.nl/'],
                ],
                ['@type' => 'BreadcrumbList', 'itemListElement' => $crumbLd],
            ],
        ],
    ])
    . redirect_script_url($appUrl)
    . '<div class="wrap">'
    . $crumbs
    . '<h1>' . e($name) . '</h1>'
    . '<p class="sub">Bijbels onderwerp &middot; ' . count_label($n) . ' &middot; Statenvertaling</p>'
    . $body . $more . $rel
    . '<a class="cta" href="' . e($appUrl) . '">Open dit onderwerp in de interactieve Bijbel &rarr;</a>'
    . '</div></body></html>';
    out($html, $robots);
}

function render_topic_letter(string $letter): void {
    $d = topic_shard($letter);
    if (!$d) {
        serve_app_shell();
    }
    $canonical = SITE . '/onderwerpen/letter-' . $letter . '/';
    $lis = '';
    $c = 0;
    foreach ($d as $slug => $t) {
        if (empty($t['i'])) continue;
        $c++;
        $lis .= '<li><a href="' . e(topic_url($slug)) . '">' . e($t['n']) . '</a> <span style="color:#7c8a94">(' . count($t['r']) . ')</span></li>';
    }
    $all = '';
    foreach (range('a', 'z') as $l) {
        if (is_file(DATA_DIR . '/topics/seo/' . $l . '.json')) {
            $all .= '<a href="' . SITE . '/onderwerpen/letter-' . $l . '/">' . strtoupper($l) . '</a> ';
        }
    }
    $L = strtoupper($letter);
    $appUrl = SITE . '/onderwerpen/';
    if (!is_bot()) {
        header('Location: ' . $appUrl, true, 302);
    }
    $html = page_head([
        'title' => 'Bijbelse onderwerpen met ' . $L . ' — Bijbelteksten per thema | De Bijbel Online',
        'desc' => $c . ' Bijbelse onderwerpen die beginnen met de ' . $L . ', elk met de bijbehorende Bijbelteksten uit de Statenvertaling.',
        'canonical' => $canonical,
        'jsonld' => [
            '@context' => 'https://schema.org',
            '@type' => 'CollectionPage',
            'name' => 'Bijbelse onderwerpen met ' . $L,
            'url' => $canonical,
            'isPartOf' => ['@type' => 'WebSite', 'name' => 'De Bijbel Online', 'url' => SITE . '/'],
        ],
    ])
    . redirect_script_url($appUrl)
    . '<div class="wrap">'
    . '<nav class="crumbs"><a href="' . SITE . '/">De Bijbel Online</a> &rsaquo; <a href="' . SITE . '/onderwerpen/">Onderwerpen</a> &rsaquo; ' . $L . '</nav>'
    . '<h1>Bijbelse onderwerpen met ' . $L . '</h1><p class="sub">' . $c . ' onderwerpen</p>'
    . '<p style="font-family:system-ui,sans-serif">' . $all . '</p>'
    . '<ul class="cols">' . $lis . '</ul>'
    . '<a class="cta" href="' . e($appUrl) . '">Open de interactieve Bijbel &rarr;</a>'
    . '</div></body></html>';
    out($html);
}
