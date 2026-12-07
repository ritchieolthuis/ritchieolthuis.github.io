// Doorgeefluik naar de API van het forum van De Samenkomst, voor de verborgen beheerpagina /beheer-forum/.
// De sleutel komt per verzoek mee in de header X-Forum-Key (van de browser van de beheerder) en wordt
// alleen doorgestuurd als Authorization: Bearer. Er wordt NIETS opgeslagen: geen bestand, geen database,
// geen log met de sleutel. Alleen GET, en alleen paden onder /api/ van het forum (geen open proxy).

const FORUM_BASE = 'https://desamenkomst.nl/forum/';
const PAD_OK = /^api\/[a-z0-9_-]+\.php$/i;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'alleen GET' }));
    return;
  }

  const url = new URL(req.url, 'https://deonlinebijbel.nl');
  const pad = url.searchParams.get('path') || '';
  if (!PAD_OK.test(pad)) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'ongeldig pad' }));
    return;
  }

  const sleutel = String(req.headers['x-forum-key'] || '').trim();
  if (sleutel === '' || sleutel.length > 500) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'geen sleutel' }));
    return;
  }

  const headers = {
    Accept: 'application/json',
    Authorization: 'Bearer ' + sleutel,
    'User-Agent': 'Mozilla/5.0 (compatible; DeOnlineBijbel; +https://deonlinebijbel.nl/)',
  };

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const upstream = await fetch(FORUM_BASE + pad, { headers, signal: ctrl.signal, redirect: 'follow' });
    const tekst = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ status: upstream.status, body: tekst.slice(0, 200000) }));
  } catch (err) {
    console.error('forum-proxy: ' + (err && err.name) + ' ' + (err && err.message));
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'forum niet bereikbaar' }));
  } finally {
    clearTimeout(t);
  }
};
