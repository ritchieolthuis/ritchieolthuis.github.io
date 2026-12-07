// Onderwerpen (Bijbelse thema's). Data in data/topics/seo/ (gemaakt door build-topic-seo.py):
//   <a-z|0>.json   {slug: {n: naam, e: Engelse naam, r: [[code,hfst,vs,ve]], p: ouder, k: [kinderen], i: indexeerbaar}}
//   ch-<CODE>.json {"<hoofdstuk>": [[slug, naam, vs, ve], ...]}
// Een onderwerp met minder dan 3 teksten dat onder een ouder valt krijgt noindex (staat wel op de
// ouderpagina), zodat de index niet vol dunne pagina's staat.
// Herschreven uit bijbel-seo.php (topic_shard t/m render_topic_letter).

const fs = require('fs');
const path = require('path');

const _shardCache = {};
function topicShard(key, DATA_DIR, readJson) {
  if (!(key in _shardCache)) {
    const f = path.join(DATA_DIR, 'topics', 'seo', key + '.json');
    _shardCache[key] = readJson(f, {});
  }
  return _shardCache[key];
}

function topicKey(slug) {
  const c = slug[0] || '0';
  return c >= 'a' && c <= 'z' ? c : '0';
}

function topicUrl(SITE, slug) {
  // dynamisch adres: geen slash aan het eind (op Vercel 404 met slash)
  return SITE + '/onderwerpen/' + slug;
}

function countLabel(n) {
  return n === 1 ? '1 Bijbeltekst' : n + ' Bijbelteksten';
}

/** "Genesis 3:15" of "Genesis 3:15-17" voor een verwijzing [code, hfst, vs, ve] */
function topicRefLabel(ref, BY_CODE) {
  const b = BY_CODE[ref[0]];
  if (!b) return '';
  return b.name + ' ' + ref[1] + ':' + (ref[2] === ref[3] ? ref[2] : ref[2] + '-' + ref[3]);
}

function topicRefUrl(SITE, ref, BY_CODE) {
  const b = BY_CODE[ref[0]];
  return SITE + '/' + b.slug + '/' + ref[1] + '/' + (ref[2] === ref[3] ? ref[2] : ref[2] + '-' + ref[3]);
}

/** de echte tekst van een verwijzing, zoals in de Statenvertaling */
function topicRefText(ref, BY_CODE, e) {
  const b = BY_CODE[ref[0]];
  const verses = (b && b.chapters[ref[1] - 1] && b.chapters[ref[1] - 1].v) || [];
  let out = '';
  for (let n = ref[2]; n <= ref[3]; n++) {
    const t = verses[n - 1] || '';
    if (t === '') continue;
    out += '<span class="vn">' + n + '</span>' + e(t) + ' ';
  }
  return out.trim();
}

/** onderwerpen die bij dit hoofdstuk (of dit vers / deze verzen) horen */
function topicsBlock(code, ch, vs, ve, ctx) {
  const f = path.join(ctx.DATA_DIR, 'topics', 'seo', 'ch-' + code + '.json');
  const data = ctx.readJson(f, null);
  if (!data) return '';
  const all = data[String(ch)] || [];
  if (!all.length) return '';
  let pick = [];
  if (vs !== null) {
    pick = all.filter((t) => t[2] <= ve && t[3] >= vs);
  }
  let title = 'Bijbelse onderwerpen bij dit vers';
  if (!pick.length) {
    pick = all;
    title = 'Bijbelse onderwerpen bij dit hoofdstuk';
  }
  pick = pick.slice(0, 12);
  let lis = '';
  for (const t of pick) {
    lis += '<li><a href="' + ctx.e(topicUrl(ctx.SITE, t[0])) + '">' + ctx.e(t[1]) + '</a></li>';
  }
  return '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">' + title + '</h2><ul class="cols">' + lis + '</ul>';
}

function renderTopic(responder, slug, ctx) {
  const d = topicShard(topicKey(slug), ctx.DATA_DIR, ctx.readJson);
  const t = d[slug];
  if (!t) return responder.serveAppShell();
  const name = t.n;
  const refs = t.r;
  const n = refs.length;
  const canonical = topicUrl(ctx.SITE, slug);
  const head = t.p ? String((d[t.p] && d[t.p].n) || '') : '';
  const letter = topicKey(slug);

  const title = head !== '' ? name + ' — Bijbelteksten over ' + head : 'Bijbelteksten over ' + name;
  const first = refs[0] || null;
  let snip = '';
  if (first) {
    snip = topicRefText(first, ctx.BY_CODE, ctx.e).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
    snip = snip.replace(/^\d+\s*/, '');
  }
  const desc =
    countLabel(n) + ' over ' + name + ' in de Statenvertaling' +
    (first ? ', onder andere ' + topicRefLabel(first, ctx.BY_CODE) : '') + '.' +
    (snip !== '' ? ' "' + snip + '…"' : '');

  const MAX = 40;
  let body = '';
  for (const r of refs.slice(0, MAX)) {
    if (!ctx.BY_CODE[r[0]]) continue;
    body += '<p class="verse"><a href="' + ctx.e(topicRefUrl(ctx.SITE, r, ctx.BY_CODE)) + '"><strong>' + ctx.e(topicRefLabel(r, ctx.BY_CODE)) + '</strong></a> ' + topicRefText(r, ctx.BY_CODE, ctx.e) + '</p>\n';
  }
  let more = '';
  if (n > MAX) {
    let lis = '';
    for (const r of refs.slice(MAX)) {
      if (!ctx.BY_CODE[r[0]]) continue;
      lis += '<li><a href="' + ctx.e(topicRefUrl(ctx.SITE, r, ctx.BY_CODE)) + '">' + ctx.e(topicRefLabel(r, ctx.BY_CODE)) + '</a></li>';
    }
    more = '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Meer teksten bij ' + ctx.e(name) + '</h2><ul class="cols">' + lis + '</ul>';
  }

  let rel = '';
  const kids = (t.k || []).filter((k) => d[k]);
  if (kids.length) {
    let lis = '';
    for (const k of kids.slice(0, 60)) {
      lis += '<li><a href="' + ctx.e(topicUrl(ctx.SITE, k)) + '">' + ctx.e(d[k].n) + '</a> <span style="color:#7c8a94">(' + d[k].r.length + ')</span></li>';
    }
    rel += '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Onderwerpen onder ' + ctx.e(name) + '</h2><ul class="cols">' + lis + '</ul>';
  }
  if (t.p && d[t.p]) {
    const sib = (d[t.p].k || []).filter((k) => k !== slug && d[k]);
    let lis = '<li><a href="' + ctx.e(topicUrl(ctx.SITE, t.p)) + '"><strong>' + ctx.e(d[t.p].n) + '</strong></a></li>';
    for (const k of sib.slice(0, 24)) {
      lis += '<li><a href="' + ctx.e(topicUrl(ctx.SITE, k)) + '">' + ctx.e(d[k].n) + '</a></li>';
    }
    rel += '<h2 style="font-family:system-ui,sans-serif;font-size:1rem;margin:2rem 0 .4rem;color:#29546C">Verwante onderwerpen</h2><ul class="cols">' + lis + '</ul>';
  }

  const crumbs =
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; <a href="' + ctx.SITE + '/onderwerpen/">Onderwerpen</a>' +
    ' &rsaquo; <a href="' + ctx.SITE + '/onderwerpen/letter-' + ctx.e(letter) + '">' + (letter === '0' ? '0-9' : letter.toUpperCase()) + '</a>' +
    (t.p && d[t.p] ? ' &rsaquo; <a href="' + ctx.e(topicUrl(ctx.SITE, t.p)) + '">' + ctx.e(d[t.p].n) + '</a>' : '') +
    ' &rsaquo; ' + ctx.e(name) + '</nav>';

  const crumbLd = [
    { '@type': 'ListItem', position: 1, name: 'De Bijbel Online', item: ctx.SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Onderwerpen', item: ctx.SITE + '/onderwerpen/' },
  ];
  if (t.p && d[t.p]) {
    crumbLd.push({ '@type': 'ListItem', position: 3, name: d[t.p].n, item: topicUrl(ctx.SITE, t.p) });
  }
  crumbLd.push({ '@type': 'ListItem', position: crumbLd.length + 1, name, item: canonical });

  const indexable = !!t.i;
  const robots = indexable ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow';

  const appUrl = ctx.SITE + '/onderwerpen/?onderwerp=' + encodeURIComponent(t.e);
  responder.bounceToUrl(appUrl);

  const html =
    ctx.pageHead({
      title: title + ' | De Bijbel Online',
      desc,
      canonical,
      robots,
      jsonld: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: title,
            inLanguage: 'nl',
            about: { '@type': 'Thing', name },
            mainEntityOfPage: canonical,
            publisher: { '@type': 'Organization', name: 'De Samenkomst', url: 'https://desamenkomst.nl/' },
          },
          { '@type': 'BreadcrumbList', itemListElement: crumbLd },
        ],
      },
    }) +
    ctx.redirectScriptUrl(appUrl) +
    '<div class="wrap">' +
    crumbs +
    '<h1>' + ctx.e(name) + '</h1>' +
    '<p class="sub">Bijbels onderwerp &middot; ' + countLabel(n) + ' &middot; Statenvertaling</p>' +
    body + more + rel +
    '<a class="cta" href="' + ctx.e(appUrl) + '">Open dit onderwerp in de interactieve Bijbel &rarr;</a>' +
    '</div></body></html>';
  responder.out(html, robots);
}

function renderTopicLetter(responder, letter, ctx) {
  const d = topicShard(letter, ctx.DATA_DIR, ctx.readJson);
  if (!Object.keys(d).length) return responder.serveAppShell();
  const canonical = ctx.SITE + '/onderwerpen/letter-' + letter;
  let lis = '';
  let c = 0;
  for (const slug of Object.keys(d)) {
    const t = d[slug];
    if (!t.i) continue;
    c++;
    lis += '<li><a href="' + ctx.e(topicUrl(ctx.SITE, slug)) + '">' + ctx.e(t.n) + '</a> <span style="color:#7c8a94">(' + t.r.length + ')</span></li>';
  }
  let all = '';
  for (const l of 'abcdefghijklmnopqrstuvwxyz') {
    if (fs.existsSync(path.join(ctx.DATA_DIR, 'topics', 'seo', l + '.json'))) {
      all += '<a href="' + ctx.SITE + '/onderwerpen/letter-' + l + '">' + l.toUpperCase() + '</a> ';
    }
  }
  const L = letter.toUpperCase();
  const appUrl = ctx.SITE + '/onderwerpen/';
  responder.bounceToUrl(appUrl);
  const html =
    ctx.pageHead({
      title: 'Bijbelse onderwerpen met ' + L + ' — Bijbelteksten per thema | De Bijbel Online',
      desc: c + ' Bijbelse onderwerpen die beginnen met de ' + L + ', elk met de bijbehorende Bijbelteksten uit de Statenvertaling.',
      canonical,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Bijbelse onderwerpen met ' + L,
        url: canonical,
        isPartOf: { '@type': 'WebSite', name: 'De Bijbel Online', url: ctx.SITE + '/' },
      },
    }) +
    ctx.redirectScriptUrl(appUrl) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; <a href="' + ctx.SITE + '/onderwerpen/">Onderwerpen</a> &rsaquo; ' + L + '</nav>' +
    '<h1>Bijbelse onderwerpen met ' + L + '</h1><p class="sub">' + c + ' onderwerpen</p>' +
    '<p style="font-family:system-ui,sans-serif">' + all + '</p>' +
    '<ul class="cols">' + lis + '</ul>' +
    '<a class="cta" href="' + ctx.e(appUrl) + '">Open de interactieve Bijbel &rarr;</a>' +
    '</div></body></html>';
  responder.out(html);
}

module.exports = { topicShard, topicKey, topicUrl, countLabel, topicRefLabel, topicRefUrl, topicRefText, topicsBlock, renderTopic, renderTopicLetter };
