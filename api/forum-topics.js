// Lijst met forumdiscussies van De Samenkomst voor de pagina Artikelen. Alleen lezen, 10 minuten
// gecachet (Vercel's edge/CDN-cache via de Cache-Control header; geen bestandscache nodig zoals de
// oude PHP-versie, want elke functie-aanroep start koud). Geeft per discussie: id, titel, naam van
// de schrijver (leeg bij anoniem), url. Nooit e-mailadressen.
// Herschreven uit forum-topics.php — zelfde logica, zelfde output-schema.

const FORUM_BASE = 'https://desamenkomst.nl/forum/';

// Categorieën (openbaar): voor "is dit een artikel?" kijken we naar het kanaal en de
// hoofdcategorie erboven. Geen artikelen: gesprekken/interviews van Marjan, recepten, open vragen
// en gebedsverzoeken. Nieuwe subcategorieën vallen automatisch onder hun hoofdcategorie.
const NIET_ARTIKEL = ['h-t-gesprek-met-marjan', 'recepten', 'open-vragen', 'gebedsverzoek', 'jesus-bootcamp'];

// Een eigen User-Agent: het forum staat achter Cloudflare, dat anonieme of standaard-clients soms
// een HTML-controlepagina i.p.v. JSON geeft. Fouten worden gelogd, zodat de oorzaak in de Vercel-logs staat.
const UPSTREAM_HEADERS = { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; DeOnlineBijbel; +https://deonlinebijbel.nl/)' };

async function fetchJson(url, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: UPSTREAM_HEADERS });
    const ctype = res.headers.get('content-type') || '';
    if (!res.ok) {
      console.error('forum-topics: ' + url + ' gaf HTTP ' + res.status + ' (' + ctype + ')');
      return null;
    }
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      console.error('forum-topics: geen JSON van ' + url + ' (' + ctype + '): ' + text.slice(0, 120).replace(/\s+/g, ' '));
      return null;
    }
  } catch (err) {
    console.error('forum-topics: ' + url + ' mislukt: ' + (err && err.name) + ' ' + (err && err.message));
    return null;
  } finally {
    clearTimeout(t);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=120');

  const data = await fetchJson(FORUM_BASE + 'api/topics.php', 10000);
  if (!data || !Array.isArray(data.topics) || data.topics.length === 0) {
    res.statusCode = 502;
    res.end('[]');
    return;
  }

  const cdata = await fetchJson(FORUM_BASE + 'api/categories.php', 10000);
  const slugOf = {};
  const parentOf = {};
  if (cdata && Array.isArray(cdata.categories)) {
    for (const c of cdata.categories) {
      slugOf[String(c.id)] = String(c.slug || '');
      parentOf[String(c.id)] = c.parent_id ? String(c.parent_id) : '';
    }
  }
  const rootSlug = (id) => {
    for (let i = 0; i < 6 && id !== ''; i++) {
      const p = parentOf[id] || '';
      if (p === '') return slugOf[id] || '';
      id = p;
    }
    return slugOf[id] || '';
  };

  const out = [];
  for (const t of data.topics) {
    const title = String(t.title || '').trim();
    const id = parseInt(t.id, 10) || 0;
    if (title === '' || id < 1) continue;
    let by = !t.anonymous ? String(t.author_name || '').trim() : '';
    if (by.includes('@')) by = '';

    // Aankondiging = livestream. Geen artikel: linkt direct naar de YouTube-video (niet naar het forum).
    if (/live\s*-?stream|^\s*\u{1F534}/iu.test(title)) {
      const src = String((t.video && t.video.src) || '') + ' ' + String(t.bodyHtml || '');
      const m = src.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
      if (!m) continue; // nog niet geüpload: pas tonen zodra de video erin staat
      out.push({ id, kind: 'live', title, by: '', url: 'https://www.youtube.com/watch?v=' + m[1] });
      continue;
    }

    // Een titel die met een symbool/emoji begint is een aankondiging, geen artikel.
    if (/^\s*[\u{2600}-\u{27BF}\u{1F300}-\u{1FAFF}]/u.test(title)) {
      out.push({ id, kind: 'announcement', title, by: '', url: FORUM_BASE + '?topic=' + id });
      continue;
    }

    // Geen artikel (bijv. een gesprek van Marjan of een recept): niet tonen.
    const cat = String(t.cat || '');
    if (NIET_ARTIKEL.includes(slugOf[cat] || '') || NIET_ARTIKEL.includes(rootSlug(cat))) continue;

    out.push({ id, kind: 'forum', title, by, url: FORUM_BASE + '?topic=' + id });
  }
  out.sort((a, b) => b.id - a.id);
  res.end(JSON.stringify(out));
};
