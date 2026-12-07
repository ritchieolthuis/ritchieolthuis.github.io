// Stuurt een lege Web Push naar alle apparaten van één ontvanger.
// Wordt aangeroepen door de database (zie supabase-push-meldingen.sql) bij een nieuw privébericht.
// Leest abonnementen via de functies uit supabase-push-rpc.sql (geen secret key nodig).
// Vereiste omgevingsvariabelen (Vercel):
//   PUSH_SECRET               gedeeld geheim (ook in de SQL)
//   SUPABASE_URL              https://<project>.supabase.co
//   SUPABASE_PUBLISHABLE_KEY  publieke sleutel
//   VAPID_PUBLIC_KEY          publieke VAPID-sleutel (base64url)
//   VAPID_PRIVATE_JWK         VAPID-privésleutel als JSON (JWK)
const crypto = require('crypto');
const { encryptPayload } = require('./push-encrypt.js');

function b64u(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function vapidJwt(audience, privateJwk) {
  const header = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = b64u(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: 'https://deonlinebijbel.nl'
  }));
  const data = header + '.' + payload;
  const key = crypto.createPrivateKey({ key: privateJwk, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' });
  return data + '.' + b64u(sig);
}

async function rpc(naam, body) {
  const url = process.env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + naam;
  const sleutel = process.env.SUPABASE_PUBLISHABLE_KEY;
  return fetch(url, {
    method: 'POST',
    headers: { apikey: sleutel, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  if (!process.env.PUSH_SECRET || req.headers['x-push-secret'] !== process.env.PUSH_SECRET) {
    res.statusCode = 401; return res.end('geen toegang');
  }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const ontvanger = body && body.recipient_id;
  const melding = body && body.title ? { title: String(body.title).slice(0, 120), body: String(body.body || '').slice(0, 140), url: String(body.url || '/'), kind: String(body.kind || '') } : null;
  if (!/^[0-9a-f-]{36}$/i.test(ontvanger || '')) { res.statusCode = 400; return res.end('ongeldig'); }

  const r = await rpc('bible_push_endpoints', { uid: ontvanger, sec: process.env.PUSH_SECRET });
  if (!r.ok) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ fout: 'abonnementen niet gelezen', status: r.status }));
  }
  const rijen = await r.json();
  const privateJwk = JSON.parse(process.env.VAPID_PRIVATE_JWK);
  let verstuurd = 0, verwijderd = 0;

  for (const rij of rijen) {
    const origin = new URL(rij.endpoint).origin;
    const jwt = vapidJwt(origin, privateJwk);
    const kop = {
      TTL: '3600',
      Urgency: 'normal',
      Authorization: 'vapid t=' + jwt + ', k=' + process.env.VAPID_PUBLIC_KEY
    };
    let lichaam = null;
    if (melding && rij.p256dh && rij.auth) {
      lichaam = encryptPayload(JSON.stringify({ title: melding.title, body: melding.body, url: melding.url, kind: melding.kind }), rij.p256dh, rij.auth);
      kop['Content-Encoding'] = 'aes128gcm';
      kop['Content-Type'] = 'application/octet-stream';
    } else {
      kop['Content-Length'] = '0';
    }
    const p = await fetch(rij.endpoint, { method: 'POST', headers: kop, body: lichaam });
    if (p.status === 201 || p.status === 200) verstuurd++;
    if (p.status === 404 || p.status === 410) {
      await rpc('bible_push_forget', { ep: rij.endpoint, sec: process.env.PUSH_SECRET });
      verwijderd++;
    }
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ verstuurd, verwijderd }));
};
