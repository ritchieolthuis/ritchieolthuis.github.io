<?php
// Lijst met forumdiscussies van De Samenkomst voor de pagina Artikelen. Alleen lezen, 10 minuten gecachet.
// Geeft per discussie: id, titel, naam van de schrijver (leeg bij anoniem), url. Nooit e-mailadressen.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');

const FORUM_BASE = 'https://desamenkomst.nl/forum/';
$cache = sys_get_temp_dir() . '/onk-forum-topics.json';

if (is_file($cache) && time() - filemtime($cache) < 600) {
    readfile($cache);
    exit;
}

$ch = curl_init(FORUM_BASE . 'api/topics.php');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_FOLLOWLOCATION => true]);
$res = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$data = $res !== false && $code === 200 ? json_decode((string) $res, true) : null;

if (!is_array($data) || empty($data['topics'])) {
    if (is_file($cache)) { readfile($cache); exit; }
    http_response_code(502);
    echo '[]';
    exit;
}

// Categorieën (openbaar): voor "is dit een artikel?" kijken we naar het kanaal en de hoofdcategorie erboven.
// Geen artikelen: gesprekken/interviews van Marjan, recepten, open vragen en gebedsverzoeken.
// Nieuwe subcategorieën vallen automatisch onder hun hoofdcategorie.
const NIET_ARTIKEL = ['h-t-gesprek-met-marjan', 'recepten', 'open-vragen', 'gebedsverzoek', 'jesus-bootcamp'];
$slugOf = [];
$parentOf = [];
$cch = curl_init(FORUM_BASE . 'api/categories.php');
curl_setopt_array($cch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_FOLLOWLOCATION => true]);
$cres = curl_exec($cch);
$cdata = $cres !== false ? json_decode((string) $cres, true) : null;
if (is_array($cdata) && !empty($cdata['categories'])) {
    foreach ($cdata['categories'] as $c) {
        $slugOf[(string) $c['id']] = (string) ($c['slug'] ?? '');
        $parentOf[(string) $c['id']] = !empty($c['parent_id']) ? (string) $c['parent_id'] : '';
    }
}
$rootSlug = function (string $id) use ($slugOf, $parentOf): string {
    for ($i = 0; $i < 6 && $id !== ''; $i++) {
        $p = $parentOf[$id] ?? '';
        if ($p === '') return $slugOf[$id] ?? '';
        $id = $p;
    }
    return $slugOf[$id] ?? '';
};

$out = [];
$skippedLive = 0;
foreach ($data['topics'] as $t) {
    $title = trim((string) ($t['title'] ?? ''));
    $id = (int) ($t['id'] ?? 0);
    if ($title === '' || $id < 1) continue;
    $by = empty($t['anonymous']) ? trim((string) ($t['author_name'] ?? '')) : '';
    if (strpos($by, '@') !== false) $by = '';

    // Aankondiging = livestream. Geen artikel: linkt direct naar de YouTube-video (niet naar het forum).
    if (preg_match('/live\s*-?stream|^\s*\x{1F534}/iu', $title)) {
        $src = (string) ($t['video']['src'] ?? '') . ' ' . (string) ($t['bodyHtml'] ?? '');
        $yt = null;
        if (preg_match('~(?:youtube(?:-nocookie)?\.com/(?:embed/|watch\?v=|live/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})~', $src, $m)) {
            $yt = $m[1];
        }
        if ($yt === null) { $skippedLive++; continue; } // nog niet geüpload: pas tonen zodra de video erin staat
        $out[] = ['id' => $id, 'kind' => 'live', 'title' => $title, 'by' => '',
                  'url' => 'https://www.youtube.com/watch?v=' . $yt];
        continue;
    }

    // Een titel die met een symbool/emoji begint (📖 Nieuwe Bijbelonline..., 🔥 De 3D-Bijbel staat nu online) is een
    // aankondiging, geen artikel. Livestreams hierboven hebben hun eigen soort.
    if (preg_match('/^\s*[\p{So}\p{Sk}\x{2600}-\x{27BF}\x{1F300}-\x{1FAFF}]/u', $title)) {
        $out[] = ['id' => $id, 'kind' => 'announcement', 'title' => $title, 'by' => '', 'url' => FORUM_BASE . '?topic=' . $id];
        continue;
    }

    // Geen artikel (bijv. een gesprek van Marjan of een recept): niet tonen.
    $cat = (string) ($t['cat'] ?? '');
    if (in_array($slugOf[$cat] ?? '', NIET_ARTIKEL, true) || in_array($rootSlug($cat), NIET_ARTIKEL, true)) continue;

    $out[] = ['id' => $id, 'kind' => 'forum', 'title' => $title, 'by' => $by, 'url' => FORUM_BASE . '?topic=' . $id];
}
usort($out, fn($a, $b) => $b['id'] <=> $a['id']);
$json = json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
@file_put_contents($cache, $json);
echo $json;
