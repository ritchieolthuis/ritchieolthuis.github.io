// Primaire (Statenvertaling) boek-, hoofdstuk- en vers(range)-pagina's. Herschreven uit
// bijbel-seo.php (render_books_index, render_book, render_chapter).

function renderBooksIndex(responder, BOOKS, ctx) {
  const canonical = ctx.SITE + '/boeken/';
  let lis = '';
  for (const b of BOOKS) {
    lis += '<li><a href="' + ctx.SITE + '/' + b.slug + '/">' + ctx.e(b.name) + '</a> <span style="color:#7c8a94">(' + b.chapters.length + ')</span></li>';
  }
  const html =
    ctx.pageHead({
      title: 'Alle 66 bijbelboeken online lezen — Statenvertaling',
      desc: 'Blader door alle 66 bijbelboeken van de Statenvertaling: van Genesis tot Openbaring. Lees elk hoofdstuk en elk vers online.',
      canonical,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Alle bijbelboeken',
        url: canonical,
        isPartOf: { '@type': 'WebSite', name: 'De Bijbel Online', url: ctx.SITE + '/' },
      },
    }) +
    ctx.redirectScript('', ctx.query) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; Alle boeken</nav>' +
    '<h1>Alle bijbelboeken</h1><p class="sub">Statenvertaling &middot; 66 boeken</p>' +
    '<ul class="cols">' + lis + '</ul>' +
    '<a class="cta" href="' + ctx.SITE + '/">Open de interactieve Bijbel &rarr;</a>' +
    '</div></body></html>';
  responder.out(html);
}

function renderBook(responder, book, BOOKS, titles, ctx) {
  const slug = book.slug;
  const name = book.name;
  const code = book.code;
  const nCh = book.chapters.length;
  const canonical = ctx.SITE + '/' + slug + '/';

  let lis = '';
  let totV = 0;
  for (let i = 0; i < nCh; i++) {
    const n = i + 1;
    const t = (titles[code] || [])[i] || '';
    const vv = (book.chapters[i] && book.chapters[i].v) || [];
    totV += vv.length;
    const words = vv.length ? String(vv[0]).trim().split(/\s+/).filter(Boolean) : [];
    const snip = words.length ? words.slice(0, 22).join(' ') + (words.length > 22 ? ' …' : '') : '';
    lis +=
      '<li><a href="' + ctx.SITE + '/' + slug + '/' + n + '/">' + ctx.e(name) + ' ' + n + '</a>' +
      (t !== '' ? ' &mdash; ' + ctx.e(t) : '') +
      ' <span class="vc">(' + vv.length + ' verzen)</span>' +
      (snip !== '' ? '<br><span class="snip">1. ' + ctx.e(snip) + '</span>' : '') +
      '</li>';
  }
  const intro =
    '<p>Het boek ' + ctx.e(name) + ' bestaat uit ' + nCh + ' hoofdstuk' + (nCh === 1 ? '' : 'ken') +
    ' en ' + totV + ' verzen in de Statenvertaling. Hieronder staat per hoofdstuk het begin van vers 1.</p>';

  const versionsMod = require('./seo-versions');
  const V_ALL = versionsMod.versions(ctx.DATA_DIR, ctx.readJson);
  const primaryV = V_ALL['statenvertaling'] || { key: 'sv', lang: 'nl' };

  const html =
    ctx.pageHead({
      title: name + ' online lezen (Statenvertaling) — alle ' + nCh + ' hoofdstukken',
      desc: 'Lees het boek ' + name + ' online in de Statenvertaling. Alle ' + nCh + ' hoofdstukken met verzen, van hoofdstuk 1 tot ' + nCh + '.',
      canonical,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name,
        inLanguage: 'nl',
        url: canonical,
        bookFormat: 'https://schema.org/EBook',
        isPartOf: { '@type': 'Book', name: 'De Bijbel (Statenvertaling)', url: ctx.SITE + '/' },
        hasPart: Array.from({ length: nCh }, (_, i) => ({
          '@type': 'Chapter',
          name: name + ' ' + (i + 1),
          url: ctx.SITE + '/' + slug + '/' + (i + 1) + '/',
        })),
      },
    }) +
    ctx.redirectScript('', ctx.query) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; <a href="' + ctx.SITE + '/boeken/">Boeken</a> &rsaquo; ' + ctx.e(name) + '</nav>' +
    '<h1>' + ctx.e(name) + '</h1><p class="sub">Statenvertaling &middot; ' + nCh + (nCh === 1 ? ' hoofdstuk' : ' hoofdstukken') + ' &middot; ' + totV + ' verzen</p>' +
    intro +
    versionsMod.versionSwitchLinks(ctx.SITE, primaryV, slug, null, ctx) +
    '<ul class="cols">' + lis + '</ul>' +
    '<a class="cta" href="' + ctx.SITE + '/">Open de interactieve Bijbel &rarr;</a>' +
    '</div></body></html>';
  responder.out(html);
}

function renderChapter(responder, book, ch, BOOKS, titles, vs, ve, ctx) {
  const slug = book.slug;
  const name = book.name;
  const code = book.code;
  const idx = book.idx;
  const i = ch - 1;
  const chap = book.chapters[i];
  const verses = chap.v;
  const headings = chap.h || {};
  const nCh = book.chapters.length;
  const nV = verses.length;
  const t = (titles[code] || [])[i] || '';

  const isRange = vs !== null;
  let rangeLabel = '';
  if (isRange) rangeLabel = vs === ve ? ':' + vs : ':' + vs + '-' + ve;

  let canonical, prev, next;
  if (isRange) {
    // vers-bereiken zijn dynamisch: geen slash aan het eind (op Vercel 404 met slash)
    canonical = ctx.SITE + '/' + slug + '/' + ch + '/' + (vs === ve ? vs : vs + '-' + ve);
    prev = vs > 1 ? ctx.SITE + '/' + slug + '/' + ch + '/' + (vs - 1) : ctx.SITE + '/' + slug + '/' + ch + '/';
    next = ve < nV ? ctx.SITE + '/' + slug + '/' + ch + '/' + (ve + 1) : null;
  } else {
    canonical = ctx.SITE + '/' + slug + '/' + ch + '/';
    prev = ch > 1 ? ctx.SITE + '/' + slug + '/' + (ch - 1) + '/' : idx > 0 ? ctx.SITE + '/' + BOOKS[idx - 1].slug + '/' + BOOKS[idx - 1].chapters.length + '/' : null;
    next = ch < nCh ? ctx.SITE + '/' + slug + '/' + (ch + 1) + '/' : idx < BOOKS.length - 1 ? ctx.SITE + '/' + BOOKS[idx + 1].slug + '/1/' : null;
  }

  const from = isRange ? vs : 1;
  const to = isRange ? ve : nV;

  let bodyHtml = '';
  const plain = [];
  for (let n = from; n <= to; n++) {
    const txt = verses[n - 1] || '';
    if (txt === '') continue;
    if (headings[String(n)] && !isRange) {
      bodyHtml += '<p class="heading">' + ctx.e(headings[String(n)]) + '</p>';
    }
    const hl = isRange ? ' hl' : '';
    bodyHtml += '<p class="verse' + hl + '" id="v' + n + '"><span class="vn">' + n + '</span>' + ctx.e(txt) + '</p>\n';
    plain.push(txt);
  }
  const snippet = plain.join(' ').replace(/\s+/g, ' ').slice(0, 160);

  let ref, title, desc, h1;
  if (isRange) {
    ref = name + ' ' + ch + rangeLabel;
    title = ref + ' — Statenvertaling online' + (t !== '' ? ' (' + t + ')' : '');
    desc = ref + ' lezen in de Statenvertaling. ' + snippet;
    h1 = ref;
  } else {
    ref = name + ' ' + ch;
    title = ref + (t !== '' ? ' — ' + t : '') + ' (Statenvertaling online lezen)';
    desc = ref + ' online lezen in de Statenvertaling' + (t !== '' ? ' — ' + t : '') + '. ' + snippet;
    h1 = ref;
  }

  const bookCanonical = ctx.SITE + '/' + slug + '/';
  const appRef = code + '.' + ch + (isRange ? '.' + (vs === ve ? vs : vs + '-' + ve) : '');

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'De Bijbel Online', item: ctx.SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Boeken', item: ctx.SITE + '/boeken/' },
      { '@type': 'ListItem', position: 3, name, item: bookCanonical },
      { '@type': 'ListItem', position: 4, name: 'Hoofdstuk ' + ch, item: ctx.SITE + '/' + slug + '/' + ch + '/' },
    ],
  };
  if (isRange) {
    breadcrumb.itemListElement.push({ '@type': 'ListItem', position: 5, name: h1, item: canonical });
  }

  const article = {
    '@type': 'Article',
    headline: h1 + (t !== '' && !isRange ? ' — ' + t : ''),
    articleSection: name,
    inLanguage: 'nl',
    isPartOf: { '@type': 'Book', name, url: bookCanonical },
    mainEntityOfPage: canonical,
    about: { '@type': 'Thing', name: ref },
    publisher: { '@type': 'Organization', name: 'De Samenkomst', url: 'https://desamenkomst.nl/' },
  };

  const jsonld = { '@context': 'https://schema.org', '@graph': [article, breadcrumb] };

  responder.bounceToApp(appRef);

  const prevA = prev ? '<a href="' + ctx.e(prev) + '">&larr; Vorige</a>' : '<span></span>';
  const nextA = next ? '<a href="' + ctx.e(next) + '">Volgende &rarr;</a>' : '<span></span>';

  let crumbs = '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; <a href="' + ctx.SITE + '/boeken/">Boeken</a> &rsaquo; <a href="' + ctx.e(bookCanonical) + '">' + ctx.e(name) + '</a> &rsaquo; ';
  crumbs += isRange
    ? '<a href="' + ctx.SITE + '/' + slug + '/' + ch + '/">Hoofdstuk ' + ch + '</a> &rsaquo; ' + ctx.e(h1)
    : 'Hoofdstuk ' + ch;
  crumbs += '</nav>';

  let extraLinks = '';
  if (isRange) {
    extraLinks = '<p style="font-family:system-ui,sans-serif;font-size:.9rem"><a href="' + ctx.SITE + '/' + slug + '/' + ch + '/">Lees heel ' + ctx.e(name) + ' ' + ch + ' &rarr;</a></p>';
  }
  extraLinks += ctx.topicsBlock(code, ch, isRange ? vs : null, isRange ? ve : null);

  const html =
    ctx.pageHead({ title, desc, canonical, jsonld, prev, next }) +
    ctx.redirectScript(appRef, ctx.query) +
    '<div class="wrap">' +
    crumbs +
    '<h1>' + ctx.e(h1) + '</h1>' +
    '<p class="sub">Statenvertaling' + (t !== '' ? ' &middot; ' + ctx.e(t) : '') + '</p>' +
    bodyHtml +
    extraLinks +
    '<a class="cta" href="' + ctx.e(canonical) + '">Lees ' + ctx.e(h1) + ' in de interactieve Bijbel &rarr;</a>' +
    '<nav class="pager">' + prevA + nextA + '</nav>' +
    '</div></body></html>';
  responder.out(html);
}

module.exports = { renderBooksIndex, renderBook, renderChapter };
