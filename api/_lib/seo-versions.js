// Eigen hoofdstukpagina's per versie (HSV, NBG 1951, KJV, …). Register:
// data/seo/versions.json (slug, key, naam, taal, bestand). Herschreven uit bijbel-seo.php
// (versions, version_books, version_book_name, version_url, version_switch_links,
// render_version_book, render_version_chapter).

const fs = require('fs');
const path = require('path');

let _versions = null;
function versions(DATA_DIR, readJson) {
  if (_versions === null) {
    _versions = {};
    const d = readJson(path.join(DATA_DIR, 'seo', 'versions.json'), []);
    for (const r of Array.isArray(d) ? d : []) {
      if (r && r.slug && r.key) _versions[String(r.slug)] = r;
    }
  }
  return _versions;
}

const _versionBooksCache = {};
function versionBooks(V, DATA_DIR, readJson) {
  const f = String(V.file || '');
  if (!/^[a-z0-9_-]+\.json$/.test(f)) return null;
  if (!(f in _versionBooksCache)) {
    const d = readJson(path.join(DATA_DIR, 'seo', f), null);
    _versionBooksCache[f] = Array.isArray(d) ? d : null;
  }
  return _versionBooksCache[f];
}

function versionBookName(V, book) {
  return String((V.bookNames || {})[book.code] || book.name);
}

function versionUrl(SITE, V, bslug, ch) {
  let u = SITE + '/';
  if (!V.primary) u += V.slug + '/';
  if (bslug) u += bslug + '/';
  if (ch != null) u += ch + '/';
  // niet-primaire versies zijn dynamisch: geen slash aan het eind (op Vercel 404 met slash)
  return !V.primary && bslug ? u.replace(/\/$/, '') : u;
}

/** "Lees ook in: …" met een gewone link naar dezelfde plek in de andere versies */
function versionSwitchLinks(SITE, cur, bslug, ch, ctx) {
  const out = [];
  const V_ALL = versions(ctx.DATA_DIR, ctx.readJson);
  for (const key of Object.keys(V_ALL)) {
    const V = V_ALL[key];
    if (V.key === cur.key) continue;
    if (!V.primary && versionBooks(V, ctx.DATA_DIR, ctx.readJson) === null) continue;
    out.push('<a href="' + ctx.e(versionUrl(SITE, V, bslug, ch)) + '">' + ctx.e(String(V.short || V.name)) + '</a>');
  }
  if (!out.length) return '';
  const en = (cur.lang || 'nl') === 'en';
  return '<p style="font-family:system-ui,sans-serif;font-size:.9rem">' + (en ? 'Also read in: ' : 'Lees ook in: ') + out.join(' &middot; ') + '</p>';
}

function renderVersionBook(responder, V, book, BOOKS, titles, ctx) {
  const vb = versionBooks(V, ctx.DATA_DIR, ctx.readJson);
  const vbook = vb && vb[book.idx];
  if (!vbook || vbook.code !== book.code) return responder.serveAppShell();
  const en = (V.lang || 'nl') === 'en';
  const name = versionBookName(V, book);
  const short = String(V.short || '');
  const vname = String(V.name || short);
  const nCh = vbook.chapters.length;
  const canonical = versionUrl(ctx.SITE, V, book.slug);
  let lis = '';
  let totV = 0;
  for (let i = 0; i < nCh; i++) {
    const n = i + 1;
    const t = en ? '' : (titles[book.code] || [])[i] || '';
    const vv = (vbook.chapters[i] && vbook.chapters[i].v) || [];
    totV += vv.length;
    const words = vv.length ? String(vv[0]).trim().split(/\s+/).filter(Boolean) : [];
    const snip = words.length ? words.slice(0, 22).join(' ') + (words.length > 22 ? ' …' : '') : '';
    lis +=
      '<li><a href="' + ctx.e(versionUrl(ctx.SITE, V, book.slug, n)) + '">' + ctx.e(name) + ' ' + n + '</a>' +
      (t !== '' ? ' &mdash; ' + ctx.e(t) : '') +
      ' <span class="vc">(' + vv.length + (en ? ' verses' : ' verzen') + ')</span>' +
      (snip !== '' ? '<br><span class="snip">1. ' + ctx.e(snip) + '</span>' : '') +
      '</li>';
  }
  let title, desc, intro, sub, home, cta;
  if (en) {
    title = name + ' KJV — ' + vname + ' online, all ' + nCh + ' chapters';
    desc = 'Read the book of ' + name + ' in the ' + vname + ' (' + short + ') online, free. All ' + nCh + ' chapters, chapter by chapter.';
    intro = '<p>The book of ' + ctx.e(name) + ' has ' + nCh + ' chapter' + (nCh === 1 ? '' : 's') + ' and ' + totV + ' verses in the ' + ctx.e(vname) + '. Below is the beginning of verse 1 for each chapter.</p>';
    sub = ctx.e(vname) + ' &middot; ' + nCh + (nCh === 1 ? ' chapter' : ' chapters') + ' &middot; ' + totV + ' verses';
    home = 'The Bible Online';
    cta = 'Open the interactive Bible &rarr;';
  } else {
    title = name + ' ' + short + ' online lezen — ' + vname + ', alle ' + nCh + ' hoofdstukken';
    desc = 'Lees het boek ' + name + ' online in de ' + vname + ' (' + short + '). Alle ' + nCh + ' hoofdstukken met verzen, van hoofdstuk 1 tot ' + nCh + '.';
    intro = '<p>Het boek ' + ctx.e(name) + ' bestaat uit ' + nCh + ' hoofdstuk' + (nCh === 1 ? '' : 'ken') + ' en ' + totV + ' verzen in de ' + ctx.e(vname) + '. Hieronder staat per hoofdstuk het begin van vers 1.</p>';
    sub = ctx.e(vname) + ' &middot; ' + nCh + (nCh === 1 ? ' hoofdstuk' : ' hoofdstukken') + ' &middot; ' + totV + ' verzen';
    home = 'De Bijbel Online';
    cta = 'Open de interactieve Bijbel &rarr;';
  }
  const appUrl = ctx.SITE + '/?v=' + V.key;
  responder.bounceToUrl(appUrl);
  const html =
    ctx.pageHead({
      title,
      desc,
      canonical,
      lang: V.lang || 'nl',
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: name + ' (' + short + ')',
        inLanguage: V.lang || 'nl',
        url: canonical,
        bookFormat: 'https://schema.org/EBook',
        isPartOf: { '@type': 'Book', name: vname, url: ctx.SITE + '/' + V.slug + '/' },
      },
    }) +
    ctx.redirectScriptUrl(appUrl) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">' + home + '</a> &rsaquo; <a href="' + ctx.e(ctx.SITE + '/' + V.slug + '/') + '">' + ctx.e(vname) + '</a> &rsaquo; ' + ctx.e(name) + '</nav>' +
    '<h1>' + ctx.e(name) + ' ' + ctx.e(short) + '</h1><p class="sub">' + sub + '</p>' +
    intro +
    versionSwitchLinks(ctx.SITE, V, book.slug, null, ctx) +
    '<ul class="cols">' + lis + '</ul>' +
    '<a class="cta" href="' + ctx.e(appUrl) + '">' + cta + '</a>' +
    '</div></body></html>';
  responder.out(html);
}

function renderVersionChapter(responder, V, book, ch, BOOKS, titles, ctx) {
  const vb = versionBooks(V, ctx.DATA_DIR, ctx.readJson);
  const vbook = vb && vb[book.idx];
  if (!vbook || vbook.code !== book.code) return responder.serveAppShell();
  const verses = (vbook.chapters[ch - 1] && vbook.chapters[ch - 1].v) || [];
  if (!verses.length) return responder.notFound();
  const en = (V.lang || 'nl') === 'en';
  const slug = book.slug;
  const code = book.code;
  const name = versionBookName(V, book);
  const short = String(V.short || '');
  const vname = String(V.name || short);
  const nCh = vbook.chapters.length;
  const t = en ? '' : String((titles[code] || [])[ch - 1] || '');
  const ref = name + ' ' + ch;
  const idx = book.idx;

  const canonical = versionUrl(ctx.SITE, V, slug, ch);
  const bookUrl = versionUrl(ctx.SITE, V, slug);
  const prev = ch > 1 ? versionUrl(ctx.SITE, V, slug, ch - 1) : idx > 0 ? versionUrl(ctx.SITE, V, BOOKS[idx - 1].slug, BOOKS[idx - 1].chapters.length) : null;
  const next = ch < nCh ? versionUrl(ctx.SITE, V, slug, ch + 1) : idx < BOOKS.length - 1 ? versionUrl(ctx.SITE, V, BOOKS[idx + 1].slug, 1) : null;

  let bodyHtml = '';
  const plain = [];
  verses.forEach((txt, i) => {
    txt = String(txt || '');
    if (txt === '') return;
    const n = i + 1;
    bodyHtml += '<p class="verse" id="v' + n + '"><span class="vn">' + n + '</span>' + ctx.e(txt) + '</p>\n';
    plain.push(txt);
  });
  const snippet = plain.join(' ').replace(/\s+/g, ' ').slice(0, 160);

  let title, desc, home, chapterWord, cta, prevL, nextL;
  if (en) {
    title = ref + ' KJV — ' + vname + ' online';
    desc = 'Read ' + ref + ' in the ' + vname + ' (' + short + ') online, free. ' + snippet;
    home = 'The Bible Online';
    chapterWord = 'Chapter';
    cta = 'Read ' + ref + ' in the interactive Bible &rarr;';
    prevL = '&larr; Previous';
    nextL = 'Next &rarr;';
  } else {
    title = ref + ' ' + short + ' online lezen — ' + (t !== '' ? t : vname);
    desc = ref + ' online lezen in de ' + vname + ' (' + short + ')' + (t !== '' ? ' — ' + t : '') + '. ' + snippet;
    home = 'De Bijbel Online';
    chapterWord = 'Hoofdstuk';
    cta = 'Lees ' + ref + ' in de interactieve Bijbel &rarr;';
    prevL = '&larr; Vorige';
    nextL = 'Volgende &rarr;';
  }
  const appUrl = ctx.SITE + '/?ref=' + code + '.' + ch + '&v=' + V.key;
  responder.bounceToUrl(appUrl);

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: ref + ' (' + short + ')' + (t !== '' ? ' — ' + t : ''),
        articleSection: name,
        inLanguage: V.lang || 'nl',
        isPartOf: { '@type': 'Book', name, url: bookUrl },
        mainEntityOfPage: canonical,
        about: { '@type': 'Thing', name: ref },
        publisher: { '@type': 'Organization', name: 'De Samenkomst', url: 'https://desamenkomst.nl/' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: home, item: ctx.SITE + '/' },
          { '@type': 'ListItem', position: 2, name: vname, item: ctx.SITE + '/' + V.slug + '/' },
          { '@type': 'ListItem', position: 3, name, item: bookUrl },
          { '@type': 'ListItem', position: 4, name: chapterWord + ' ' + ch, item: canonical },
        ],
      },
    ],
  };

  const prevA = prev ? '<a href="' + ctx.e(prev) + '">' + prevL + '</a>' : '<span></span>';
  const nextA = next ? '<a href="' + ctx.e(next) + '">' + nextL + '</a>' : '<span></span>';
  const crumbs =
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">' + home + '</a> &rsaquo; <a href="' + ctx.e(ctx.SITE + '/' + V.slug + '/') + '">' + ctx.e(vname) +
    '</a> &rsaquo; <a href="' + ctx.e(bookUrl) + '">' + ctx.e(name) + '</a> &rsaquo; ' + chapterWord + ' ' + ch + '</nav>';

  let extra = versionSwitchLinks(ctx.SITE, V, slug, ch, ctx);
  if (!en) extra += ctx.topicsBlock(code, ch, null, null);

  const html =
    ctx.pageHead({ title, desc, canonical, lang: V.lang || 'nl', jsonld, prev, next }) +
    ctx.redirectScriptUrl(appUrl) +
    '<div class="wrap">' +
    crumbs +
    '<h1>' + ctx.e(ref) + ' ' + ctx.e(short) + '</h1>' +
    '<p class="sub">' + ctx.e(vname) + (t !== '' ? ' &middot; ' + ctx.e(t) : '') + '</p>' +
    bodyHtml +
    extra +
    '<a class="cta" href="' + ctx.e(appUrl) + '">' + cta + '</a>' +
    '<nav class="pager">' + prevA + nextA + '</nav>' +
    '</div></body></html>';
  responder.out(html);
}

module.exports = { versions, versionBooks, versionBookName, versionUrl, versionSwitchLinks, renderVersionBook, renderVersionChapter };
