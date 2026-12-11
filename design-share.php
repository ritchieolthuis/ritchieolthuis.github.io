<?php
// nooit foutmeldingen in de uitvoer: dat zou de afbeelding of de pagina beschadigen
@ini_set('display_errors', '0');
error_reporting(0);
/* Deellinks van ontwerpen (?o=<titel>-<code>) krijgen een eigen voorbeeld in WhatsApp, Slack,
 * Facebook, iMessage enzovoort: de afbeelding van het ontwerp zelf, niet het logo van de site.
 *
 * Apps die een link voorbeeld tonen lezen de pagina zonder JavaScript uit. Daarom geeft dit
 * bestand de gewone index.html terug met een andere titel, beschrijving en og:image.
 *   /design-share.php?o=<titel>-<code>   de pagina (voor mensen en voor apps)
 *   /design-share.php?img=<code>         de afbeelding van het ontwerp
 *
 * Alleen ontwerpen die gedeeld zijn (bekijken of bewerken met link) komen terug; bij "Alleen ik"
 * geeft de database niets terug en blijft het gewone voorbeeld van de site staan.
 */
const SB_URL = 'https://vodswfyhlwvhhkqewtap.supabase.co';
const SB_KEY = 'sb_publishable_TWZO4LBJZCVPuXG9pAknyA_7gxtFNfu'; // publieke sleutel, zoals in de app zelf

function share_code($raw) {
    $raw = (string)$raw;
    if (!preg_match('/^[A-Za-z0-9-]{6,90}$/', $raw)) return null;
    $parts = explode('-', $raw);
    $code = end($parts);
    return preg_match('/^[A-Za-z0-9]{6,16}$/', $code) ? $code : null;
}

function fetch_shared($code) {
    if (!function_exists('curl_init')) return null;
    $ch = curl_init(SB_URL . '/rest/v1/rpc/onk_get_shared');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(['p_share' => $code]),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'apikey: ' . SB_KEY, 'Authorization: Bearer ' . SB_KEY],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 4,
        CURLOPT_CONNECTTIMEOUT => 3,
    ]);
    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($body === false || $status !== 200) return null;
    $o = json_decode($body, true);
    if (!is_array($o) || empty($o['data']) || empty($o['data']['items'])) return null;
    return $o;
}

// alleen het voorbeeld (afbeelding) van een 'alleen ik'-link; de ontwerpdata blijft dicht
function fetch_preview($code) {
    if (!function_exists('curl_init')) return null;
    $ch = curl_init(SB_URL . '/rest/v1/rpc/onk_get_preview');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode(['p_share' => $code]),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'apikey: ' . SB_KEY, 'Authorization: Bearer ' . SB_KEY],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 4,
        CURLOPT_CONNECTTIMEOUT => 3,
    ]);
    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    if ($body === false || $status !== 200) return null;
    $p = json_decode($body, true);
    return is_string($p) && $p !== '' ? $p : null;
}

function site_base() {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'desamenkomst.nl') . $dir . '/';
}

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

// ── de afbeelding ──
if (isset($_GET['img'])) {
    $code = share_code($_GET['img']);
    $o = $code ? fetch_shared($code) : null;
    $src = $o ? ($o['data']['preview'] ?? $o['data']['thumb'] ?? '') : (($code && ($p = fetch_preview($code))) ? $p : '');
    if ($src && preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $src, $m)) {
        $bin = base64_decode($m[2], true);
        if ($bin !== false && strlen($bin) > 200) {
            header('Content-Type: image/' . $m[1]);
            header('Cache-Control: public, max-age=600');
            header('Content-Length: ' . strlen($bin));
            echo $bin;
            exit;
        }
    }
    // terugval voor een bericht in de Gemeenschap: de opgeslagen afbeelding (alleen onze eigen opslag)
    $f = (string)($_GET['f'] ?? '');
    if (preg_match('#^https://vodswfyhlwvhhkqewtap\.supabase\.co/storage/v1/object/public/bible-backgrounds/[^\s"<>]+$#', $f)) { header('Location: ' . $f, true, 302); exit; }
    header('Location: ' . site_base() . 'og-cover.jpg?v=bijbel4', true, 302);
    exit;
}

// ── de pagina ──
$base = site_base();
$html = @file_get_contents(__DIR__ . '/index.html');
if ($html === false) { http_response_code(500); echo 'index.html ontbreekt'; exit; }

$code = share_code($_GET['o'] ?? '');
$o = $code ? fetch_shared($code) : null;
if (!$o && $code && ($prev = fetch_preview($code))) { $o = ['data' => ['title' => '', 'items' => [], 'preview' => $prev]]; }
if ($o) {
    $d = $o['data'];
    $title = trim((string)($d['title'] ?? '')) ?: 'Bijbelvers-ontwerp';
    $refs = [];
    foreach ($d['items'] as $it) { if (!empty($it['label'])) $refs[] = preg_replace('/\s*\([^)]*\)\s*$/', '', $it['label']); }
    $refs = array_values(array_unique($refs));
    $desc = ($refs ? implode(', ', array_slice($refs, 0, 4)) . (count($refs) > 4 ? ' en meer' : '') . ' · ' : '') . 'Bijbelvers-ontwerp op De Bijbel Online, De Samenkomst';
    $pageTitle = $title . ' · De Bijbel Online';
    $url = $base . '?o=' . rawurlencode((string)($_GET['o'] ?? ''));
    $image = $base . 'design-share.php?img=' . rawurlencode($code);

    $rep = [
        '#<title>.*?</title>#s'                                   => '<title>' . h($pageTitle) . '</title>',
        '#(<meta\s+name="description"\s+content=")[^"]*(")#s'     => '${1}' . h($desc) . '${2}',
        '#(<link\s+rel="canonical"\s+href=")[^"]*(")#s'           => '${1}' . h($url) . '${2}',
        '#(<meta\s+property="og:title"\s+content=")[^"]*(")#s'    => '${1}' . h($pageTitle) . '${2}',
        '#(<meta\s+property="og:url"\s+content=")[^"]*(")#s'      => '${1}' . h($url) . '${2}',
        '#(<meta\s+property="og:description"\s+content=")[^"]*(")#s' => '${1}' . h($desc) . '${2}',
        '#(<meta\s+property="og:image"\s+content=")[^"]*(")#s'    => '${1}' . h($image) . '${2}',
        '#(<meta\s+property="og:type"\s+content=")[^"]*(")#s'     => '${1}article${2}',
        '#(<meta\s+name="twitter:title"\s+content=")[^"]*(")#s'   => '${1}' . h($pageTitle) . '${2}',
        '#(<meta\s+name="twitter:description"\s+content=")[^"]*(")#s' => '${1}' . h($desc) . '${2}',
        '#(<meta\s+name="twitter:image"\s+content=")[^"]*(")#s'   => '${1}' . h($image) . '${2}',
    ];
    foreach ($rep as $re => $with) { $html = preg_replace($re, $with, $html, 1); }
    // afmeting, type en omschrijving van de afbeelding: WhatsApp, Telegram, Facebook, iMessage,
    // Slack, Discord, LinkedIn en X gebruiken deze om het voorbeeld meteen groot te tonen
    $extra = '<meta property="og:image:secure_url" content="' . h(preg_replace('#^http:#', 'https:', $image)) . '" />' . "\n"
           . '    <meta property="og:image:type" content="image/jpeg" />' . "\n";
    $src = $d['preview'] ?? $d['thumb'] ?? '';
    if ($src && preg_match('#^data:image/[a-z]+;base64,([A-Za-z0-9+/=]+)$#', $src, $mm)) {
        $bin = base64_decode($mm[1], true);
        $sz = $bin !== false ? @getimagesizefromstring($bin) : false;
        if ($sz) {
            $extra .= '    <meta property="og:image:width" content="' . (int)$sz[0] . '" />' . "\n"
                    . '    <meta property="og:image:height" content="' . (int)$sz[1] . '" />' . "\n";
        }
    }
    $extra .= '    <meta property="og:image:alt" content="' . h($title . ' · ' . ($refs ? implode(', ', array_slice($refs, 0, 4)) : 'bijbelvers')) . '" />' . "\n";
    $html = preg_replace('#(<meta\s+property="og:image"\s+content="[^"]*"\s*/?>)#', '$1' . "\n    " . str_replace('$', '\\$', $extra), $html, 1);
    // staat er geen robots-regel voor deze deellinks, dan niet indexeren (het zijn privé-links)
    $html = preg_replace('#<meta\s+name="robots"\s+content="[^"]*"\s*/?>#', '<meta name="robots" content="noindex, nofollow" />', $html, 1);
    header('Cache-Control: public, max-age=300');
} else {
    header('Cache-Control: no-cache');
}
header('Content-Type: text/html; charset=utf-8');
echo $html;
