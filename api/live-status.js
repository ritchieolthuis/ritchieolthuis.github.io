// Live-status van De Samenkomst en Jesus Bootcamp, via de openbare YouTube-kanaalpagina's.
// Alleen lezen, 90 seconden gecachet. Geeft alleen kanalen die NU live zijn (leeg als er niets live is).
// Per live: key ('samenkomst' | 'jb'), videoId, titel, thumb (YouTube-miniatuur) en url (naar de live).
// Nooit e-mailadressen of andere persoonsgegevens.

const CHANNELS = [
  { key: 'samenkomst', handle: 'DeSamenkomstnl' },
  { key: 'jb', handle: 'jesusbootcamp' },
];

// Alleen echte live: geen vaste tijden en geen terugval-kaarten (besluit 2026-11-24, gebruiker: "alleen zodra beide echt live zijn").

// Toestemmingscookies: zonder deze stuurt YouTube de Cloudflare-servers eerst door een toestemmingspagina.
const YT_COOKIE = 'SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg; CONSENT=YES+cb.20210328-17-p0.en+FX+917';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36';

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

// Leest de live-status uit de HTML van https://www.youtube.com/@<handle>/live.
// Een kanaal dat live is heeft op die pagina "isLiveNow":true en een canonieke watch-link naar de video.
// Zonder live staat die vlag er niet. Geeft null als er niets live is.
function parseLive(html, fallbackUrl) {
  // Twee soorten pagina's (YouTube geeft ze afhankelijk van de bezoeker): de oude met "isLiveNow":true en een canonieke link,
  // en de nieuwe watch-pagina (o.a. voor Cloudflare) met "isLive":true, "liveIndicatorText" en een currentVideoEndpoint naar de video.
  const cve = html.indexOf('"currentVideoEndpoint"');
  const oud = /"isLiveNow"\s*:\s*true/.test(html);
  const nieuw = cve >= 0 && /"isLive"\s*:\s*true/.test(html) && /"liveIndicatorText"/.test(html);
  if (!oud && !nieuw) return null; // echt live of niet: alleen dit bepaalt of er iets getoond wordt
  let videoId = null;
  const canon = html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})"/);
  if (canon) videoId = canon[1];
  if (!videoId && cve >= 0) {
    const m = html.slice(cve, cve + 800).match(/"url":"\/watch\?v=([A-Za-z0-9_-]{11})/);
    if (m) videoId = m[1];
  }
  const t = html.match(/<meta property="og:title" content="([^"]*)"/);
  let title = t ? decodeEntities(t[1]).trim() : '';
  if (!title) {
    const o = html.match(/"playerOverlayVideoDetailsRenderer":\{"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/);
    if (o) { try { title = JSON.parse('"' + o[1] + '"').trim(); } catch (e) { title = ''; } }
  }
  if (!videoId) {
    // Live, maar de exacte video is niet te lezen: terugval naar het kanaal zelf.
    return { videoId: null, title, thumb: '', url: fallbackUrl || '' };
  }
  return {
    videoId,
    title,
    thumb: 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=' + videoId,
  };
}

async function checkChannel(ch) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch('https://www.youtube.com/@' + ch.handle + '/live', {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept-Language': 'nl-NL,nl;q=0.9', Cookie: YT_COOKIE },
    });
    if (!res.ok) {
      console.error('live-status: ' + ch.handle + ' gaf HTTP ' + res.status);
      return null;
    }
    const live = parseLive(await res.text(), 'https://www.youtube.com/@' + ch.handle);
    return live ? { key: ch.key, ...live } : null;
  } catch (err) {
    console.error('live-status: ' + ch.handle + ' mislukt: ' + (err && err.name));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// De live meeting (Google Meet) staat op de homepagina van De Samenkomst als <a class="meet-pill live" href="https://meet.google.com/...">.
// Zonder lopende meeting ontbreekt de klasse "live". De link wisselt per meeting, dus we lezen hem elke keer uit die pagina.
// Het bezoekadres is alleen een link naar een openbare meeting; er worden geen persoonsgegevens gelezen.
function parseMeet(html) {
  // Live = er staat een <a> met de klassen "meet-pill" en "live". De link wisselt per meeting en wordt elke keer uit de pagina gelezen.
  const tags = html.match(/<a\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const cls = (tag.match(/class="([^"]*)"/i) || [])[1] || '';
    if (!/\bmeet-pill\b/.test(cls) || !/\blive\b/.test(cls)) continue;
    const href = (tag.match(/href="([^"]*)"/i) || [])[1] || '';
    const url = /^https:\/\/meet\.google\.com\/[a-z0-9-]+/i.test(href) ? href.split('"')[0] : (/^https?:\/\//i.test(href) ? href : 'https://desamenkomst.nl/');
    return { key: 'samenkomst', kind: 'meet', url, title: 'De Samenkomst is live' };
  }
  return null;
}

async function checkMeet() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    // Cloudflare geeft 403 zonder browser-achtige kopregels; met deze regels komt de pagina gewoon door.
    const res = await fetch('https://desamenkomst.nl/', {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'nl-NL,nl;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'max-age=0',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'sec-ch-ua': '"Chromium";v="125", "Not.A/Brand";v="24"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"macOS"',
      },
    });
    if (!res.ok) {
      console.error('live-status: desamenkomst.nl gaf HTTP ' + res.status);
      return null;
    }
    return parseMeet(await res.text());
  } catch (err) {
    console.error('live-status: desamenkomst.nl mislukt: ' + (err && err.name));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30, stale-while-revalidate=30');
  const [meet, ...yt] = await Promise.all([checkMeet(), ...CHANNELS.map(checkChannel)]);
  // Een lopende meeting vervangt de YouTube-melding van De Samenkomst (één kaart per kanaal).
  const list = yt.filter(Boolean).filter((x) => !(meet && x.key === 'samenkomst'));
  if (meet) list.unshift(meet);
  res.end(JSON.stringify({ live: list }));
};

module.exports.parseLive = parseLive;
module.exports.parseMeet = parseMeet;
