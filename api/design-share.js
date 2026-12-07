// Deellinks van ontwerpen (?o=<titel>-<code>) krijgen een eigen voorbeeld in WhatsApp, Slack,
// Facebook, iMessage enzovoort: de afbeelding van het ontwerp zelf, niet het logo van de site.
//
// Apps die een linkvoorbeeld tonen lezen de pagina zonder JavaScript uit. Daarom geeft deze
// functie de gewone index.html terug met een andere titel, beschrijving en og:image.
//   /design-share?o=<titel>-<code>   de pagina (voor mensen en voor apps)
//   /design-share?img=<code>         de afbeelding van het ontwerp
//
// Alleen ontwerpen die gedeeld zijn (bekijken of bewerken met link) komen terug; bij "Alleen ik"
// geeft de database niets terug en blijft het gewone voorbeeld van de site staan.
// Herschreven uit design-share.php — zelfde logica, zelfde output.

const fs = require('fs');
const path = require('path');

const SB_URL = 'https://vodswfyhlwvhhkqewtap.supabase.co';
const SB_KEY = 'sb_publishable_TWZO4LBJZCVPuXG9pAknyA_7gxtFNfu'; // publieke sleutel, zoals in de app zelf

function shareCode(raw) {
  raw = String(raw || '');
  if (!/^[A-Za-z0-9-]{6,90}$/.test(raw)) return null;
  const parts = raw.split('-');
  const code = parts[parts.length - 1];
  return /^[A-Za-z0-9]{6,16}$/.test(code) ? code : null;
}

async function rpc(fn, body, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function fetchShared(code) {
  const o = await rpc('onk_get_shared', { p_share: code }, 4000);
  if (!o || typeof o !== 'object' || !o.data || !Array.isArray(o.data.items) || o.data.items.length === 0) return null;
  return o;
}

// alleen het voorbeeld (afbeelding) van een 'alleen ik'-link; de ontwerpdata blijft dicht
async function fetchPreview(code) {
  const p = await rpc('onk_get_preview', { p_share: code }, 4000);
  return typeof p === 'string' && p !== '' ? p : null;
}

function siteBase(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'deonlinebijbel.nl';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  // de app staat op de root van deonlinebijbel.nl
  return proto + '://' + host + '/';
}

function h(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function replaceOnce(html, re, replacement) {
  let done = false;
  return html.replace(re, (...args) => {
    if (done) return args[0];
    done = true;
    if (typeof replacement === 'function') return replacement(...args);
    // groups ($1, $2, ...) worden bij een functie-callback niet automatisch
    // ingevuld door .replace(); hier zelf substitueren.
    return replacement.replace(/\$(\d+)/g, (_, n) => args[Number(n)] ?? '');
  });
}

module.exports = async (req, res) => {
  const query = req.query || {};

  // ── de afbeelding ──
  if (query.img !== undefined) {
    const code = shareCode(query.img);
    const o = code ? await fetchShared(code) : null;
    const src = o ? (o.data.preview || o.data.thumb || '') : (code && (await fetchPreview(code))) || '';
    const m = typeof src === 'string' && src.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const bin = Buffer.from(m[2], 'base64');
      if (bin.length > 200) {
        res.setHeader('Content-Type', 'image/' + m[1]);
        res.setHeader('Cache-Control', 'public, max-age=600');
        res.end(bin);
        return;
      }
    }
    const f = String(query.f || '');
    res.statusCode = 302;
    res.setHeader('Location', /^https:\/\/vodswfyhlwvhhkqewtap\.supabase\.co\/storage\/v1\/object\/public\/bible-backgrounds\/[^\s"<>]+$/.test(f) ? f : siteBase(req) + 'og-cover.jpg?v=bijbel4');
    res.end();
    return;
  }

  // ── de pagina ──
  const base = siteBase(req);
  let html;
  try {
    html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  } catch {
    res.statusCode = 500;
    res.end('index.html ontbreekt');
    return;
  }

  const code = shareCode(query.o);
  let o = code ? await fetchShared(code) : null;
  if (!o && code) {
    const prev = await fetchPreview(code);
    if (prev) o = { data: { title: '', items: [], preview: prev } };
  }

  if (o) {
    const d = o.data;
    const title = (String(d.title || '').trim()) || 'Bijbelvers-ontwerp';
    const refs = [];
    for (const it of d.items || []) {
      if (it && it.label) refs.push(String(it.label).replace(/\s*\([^)]*\)\s*$/, ''));
    }
    const uniqRefs = [...new Set(refs)];
    const desc =
      (uniqRefs.length ? uniqRefs.slice(0, 4).join(', ') + (uniqRefs.length > 4 ? ' en meer' : '') + ' · ' : '') +
      'Bijbelvers-ontwerp op De Bijbel Online, De Samenkomst';
    const pageTitle = title + ' · De Bijbel Online';
    const url = base + '?o=' + encodeURIComponent(String(query.o || ''));
    const image = base + 'design-share?img=' + encodeURIComponent(code);

    const rep = [
      [/<title>.*?<\/title>/s, `<title>${h(pageTitle)}</title>`],
      [/(<meta\s+name="description"\s+content=")[^"]*(")/s, `$1${h(desc)}$2`],
      [/(<link\s+rel="canonical"\s+href=")[^"]*(")/s, `$1${h(url)}$2`],
      [/(<meta\s+property="og:title"\s+content=")[^"]*(")/s, `$1${h(pageTitle)}$2`],
      [/(<meta\s+property="og:url"\s+content=")[^"]*(")/s, `$1${h(url)}$2`],
      [/(<meta\s+property="og:description"\s+content=")[^"]*(")/s, `$1${h(desc)}$2`],
      [/(<meta\s+property="og:image"\s+content=")[^"]*(")/s, `$1${h(image)}$2`],
      [/(<meta\s+property="og:type"\s+content=")[^"]*(")/s, `$1article$2`],
      [/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/s, `$1${h(pageTitle)}$2`],
      [/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/s, `$1${h(desc)}$2`],
      [/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/s, `$1${h(image)}$2`],
    ];
    for (const [re, withStr] of rep) html = replaceOnce(html, re, withStr);

    // afmeting, type en omschrijving van de afbeelding: WhatsApp, Telegram, Facebook, iMessage,
    // Slack, Discord, LinkedIn en X gebruiken deze om het voorbeeld meteen groot te tonen
    let extra =
      `<meta property="og:image:secure_url" content="${h(image.replace(/^http:/, 'https:'))}" />\n` +
      `    <meta property="og:image:type" content="image/jpeg" />\n`;
    const src = d.preview || d.thumb || '';
    const mm = typeof src === 'string' && src.match(/^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/);
    if (mm) {
      try {
        const sizeOf = require('./_lib/image-size');
        const bin = Buffer.from(mm[1], 'base64');
        const sz = sizeOf(bin);
        if (sz) {
          extra += `    <meta property="og:image:width" content="${sz.width}" />\n`;
          extra += `    <meta property="og:image:height" content="${sz.height}" />\n`;
        }
      } catch {
        // geen afmeting beschikbaar: geen probleem, og:image:width/height zijn optioneel
      }
    }
    extra += `    <meta property="og:image:alt" content="${h(title + ' · ' + (uniqRefs.length ? uniqRefs.slice(0, 4).join(', ') : 'bijbelvers'))}" />\n`;
    html = replaceOnce(html, /(<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>)/, (m0) => m0 + '\n    ' + extra);

    // staat er geen robots-regel voor deze deellinks, dan niet indexeren (het zijn privé-links)
    html = replaceOnce(html, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex, nofollow" />');

    res.setHeader('Cache-Control', 'public, max-age=300');
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
};
