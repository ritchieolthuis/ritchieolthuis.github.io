// Versleutelt een Web Push-bericht (aes128gcm, RFC 8291 + RFC 8188).
// Gebruikt door api/push-notify.js. Geen extra pakketten nodig.
const crypto = require('crypto');

function fromB64u(s) {
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function hkdf(salt, ikm, info, len) {
  return Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, len));
}

// p256dh en auth komen uit het abonnement van het apparaat (base64url).
// Geeft een Buffer terug die als lichaam (application/octet-stream) wordt verstuurd.
function encryptPayload(plaintextText, p256dh, authSecret) {
  const uaPublic = fromB64u(p256dh);
  const authKey = fromB64u(authSecret);
  if (uaPublic.length !== 65 || authKey.length !== 16) throw new Error('ongeldige abonnementssleutels');

  const as = crypto.createECDH('prime256v1');
  as.generateKeys();
  const asPublic = as.getPublicKey();                       // 65 bytes
  const ecdhSecret = as.computeSecret(uaPublic);            // 32 bytes

  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = hkdf(authKey, ecdhSecret, keyInfo, 32);

  const salt = crypto.randomBytes(16);
  const cek = hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);

  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const data = Buffer.concat([Buffer.from(plaintextText, 'utf8'), Buffer.from([0x02])]); // 0x02 = laatste record
  const enc = Buffer.concat([cipher.update(data), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, enc]);
}

module.exports = { encryptPayload };
