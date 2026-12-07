// Artikelen (eigen pagina's, data uit Supabase). Herschreven uit bijbel-seo.php (secties
// sb_articles, article_html, render_articles_index, render_article).

const SB_URL = 'https://vodswfyhlwvhhkqewtap.supabase.co';
const SB_KEY = 'sb_publishable_TWZO4LBJZCVPuXG9pAknyA_7gxtFNfu';

/** De map waar de app staat. Op deze deploy staat de app op de root. */
function appRoot(req) {
  return '/';
}

/** null = Supabase niet bereikbaar; [] = geen rijen */
async function sbArticles(query) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(SB_URL + '/rest/v1/bible_articles?' + query, {
      signal: ctrl.signal,
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** tekst -> HTML.
 *  {{Genesis 1:27}} wordt een link naar het vers, {{youtube:<11 tekens>}} de ingebedde video zelf,
 *  [[Gebed]] een link naar een onderwerp, een los boek (Daniël) een blauw onderstreepte naam zonder
 *  link. Een vers dat niet is gemarkeerd blijft gewone tekst. */
function articleHtml(text, BOOKS, e, topicShard, topicKey, slugify, req) {
  const byName = {};
  for (const b of BOOKS) byName[b.name] = b;
  const names = Object.keys(byName)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);
  const alt = names.join('|');

  const verseHref = (book, ch, verse) => {
    if (ch < 1 || ch > book.chapters.length) return null;
    const href = appRoot(req) + book.slug + '/' + ch + '/';
    return verse !== '' ? href + verse + '/' : href;
  };

  const escaped = e(String(text || '').trim());
  const re = new RegExp(
    '\\[\\[([^\\]]+)\\]\\]|\\{\\{([^}]+)\\}\\}|(?<![\\p{L}\\d])(' + alt + ')(?:\\s(\\d+)(?::(\\d+(?:-\\d+)?))?)?(?![\\p{L}\\d])',
    'gu'
  );

  const linked = escaped.replace(re, (m0, g1, g2, g3, g4, g5) => {
    if (g1) {
      const name = g1.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
      const slug = slugify(name);
      const d = topicShard(topicKey(slug));
      if (d[slug] && d[slug].i) {
        const en = String(d[slug].e || d[slug].n || name);
        return '<a href="' + e(appRoot(req) + 'onderwerpen/?onderwerp=' + encodeURIComponent(en)) + '">' + g1 + '</a>';
      }
      return g1;
    }
    if (g2 !== undefined && g2 !== '') {
      let fm = g2.match(/^forum:(\d{1,9})$/);
      if (fm) {
        return '<a class="onk-forum" target="_blank" href="https://desamenkomst.nl/forum/?topic=' + fm[1] + '" rel="noopener">Lees de discussie op het forum &rarr;</a>';
      }
      let yl = g2.match(/^youtube-link:([A-Za-z0-9_-]{11})$/);
      if (yl) {
        return '<a class="onk-forum" target="_blank" href="https://www.youtube.com/watch?v=' + yl[1] + '" rel="noopener">Bekijk de video op YouTube &rarr;</a>';
      }
      let y = g2.match(/^youtube:([A-Za-z0-9_-]{11})$/);
      if (y) {
        return (
          '<span class="onk-video" style="display:block;position:relative;width:100%;padding-bottom:56.25%;margin:.4rem 0 1.1rem;border-radius:12px;overflow:hidden;border:1px solid rgba(29,43,51,.1);background:#000">' +
          '<iframe src="https://www.youtube.com/embed/' + y[1] + '" title="Video" loading="lazy" allowfullscreen ' +
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ' +
          'style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></span>'
        );
      }
      const vRe = new RegExp('^(' + alt + ')\\s(\\d+)(?::(\\d+(?:-\\d+)?))?$', 'u');
      const v = g2.match(vRe);
      if (v && byName[v[1]]) {
        const href = verseHref(byName[v[1]], parseInt(v[2], 10), v[3] || '');
        if (href !== null) return '<a href="' + e(href) + '">' + g2 + '</a>';
      }
      return g2;
    }
    // een los boek of naam: blauw onderstreept, niet klikbaar
    if (!g4) {
      return '<span class="onk-name">' + g3 + '</span>';
    }
    return m0; // vers zonder markering: gewone tekst
  });

  const paras = linked.split(/\n\s*\n/);
  let out = '';
  for (const p of paras) {
    if (p.trim() === '') continue;
    out += '<p>' + p.replace(/\n/g, '<br />\n') + '</p>';
  }
  return out;
}

async function renderArticlesIndex(responder, BOOKS, ctx) {
  const { isBot, req, appRoot: ar } = ctx;
  if (!isBot(req)) {
    responder.res.statusCode = 302;
    responder.res.setHeader('Location', appRoot(req) + 'gemeenschap/#feed/articles');
    responder.res.end();
    responder.sent = true;
    return;
  }
  const rows = await sbArticles('select=slug,title,created_at&status=eq.approved&body=not.like.' + encodeURIComponent('*{{forum:*') + '&order=created_at.desc');
  const canonical = ctx.SITE + '/artikelen';
  let lis = '';
  if (Array.isArray(rows)) {
    for (const r of rows) {
      lis += '<li><a href="' + ctx.e(canonical + r.slug + '/') + '">' + ctx.e(r.title) + '</a></li>';
    }
  }
  const empty = rows !== null && rows.length === 0 ? '<p class="sub">Nog geen artikelen.</p>' : '';
  const down = rows === null ? '<p class="sub">Artikelen zijn tijdelijk niet beschikbaar.</p>' : '';
  const html =
    ctx.pageHead({
      title: 'Artikelen — De Bijbel Online',
      desc: 'Artikelen over de Bijbel, met verwijzingen naar de Bijbeltekst.',
      canonical,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Artikelen', url: canonical },
    }) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; Artikelen</nav>' +
    '<h1>Artikelen</h1>' + empty + down +
    '<ul class="cols" style="columns:1">' + lis + '</ul>' +
    '</div></body></html>';
  responder.out(html);
}

async function renderArticle(responder, slug, BOOKS, ctx) {
  const rows = await sbArticles('select=slug,title,body,created_at&status=eq.approved&slug=eq.' + encodeURIComponent(slug) + '&limit=1');
  if (rows === null) {
    responder.res.statusCode = 503;
    responder.res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    responder.res.end('Artikelen zijn tijdelijk niet beschikbaar.');
    responder.sent = true;
    return;
  }
  if (rows.length === 0) {
    responder.res.statusCode = 404;
    responder.res.end(
      ctx.pageHead({
        title: 'Artikel niet gevonden — De Bijbel Online',
        desc: 'Dit artikel bestaat niet.',
        canonical: ctx.SITE + '/artikelen',
        robots: 'noindex, follow',
        jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: '404' },
      }) + '<div class="wrap"><h1>Artikel niet gevonden</h1><p><a href="' + ctx.SITE + '/artikelen">Naar alle artikelen &rarr;</a></p></div></body></html>'
    );
    responder.sent = true;
    return;
  }
  const a = rows[0];
  // Oude nagemaakte forum-artikelen: geen tussenstap, direct naar de discussie op het forum.
  const fm = String(a.body || '').match(/\{\{forum:(\d{1,9})\}\}/);
  if (fm) {
    responder.res.statusCode = 301;
    responder.res.setHeader('Location', 'https://desamenkomst.nl/forum/?topic=' + fm[1]);
    responder.res.end();
    responder.sent = true;
    return;
  }
  if (ctx.query.fragment === '1') {
    responder.res.setHeader('Content-Type', 'text/html; charset=utf-8');
    responder.res.end(articleHtml(a.body, BOOKS, ctx.e, ctx.topicShard, ctx.topicKey, ctx.slugify, ctx.req));
    responder.sent = true;
    return;
  }
  if (!ctx.isBot(ctx.req)) {
    responder.res.statusCode = 302;
    responder.res.setHeader('Location', appRoot(ctx.req) + 'gemeenschap/#feed/article/' + encodeURIComponent(a.slug));
    responder.res.end();
    responder.sent = true;
    return;
  }
  const canonical = ctx.SITE + '/artikelen/' + a.slug;
  const plain = String(a.body || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const desc = plain.length > 155 ? plain.slice(0, 152) + '...' : plain;
  const html =
    ctx.pageHead({
      title: a.title + ' — De Bijbel Online',
      desc,
      canonical,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.title,
        url: canonical,
        datePublished: a.created_at,
        publisher: { '@type': 'Organization', name: 'De Samenkomst' },
      },
    }) +
    '<div class="wrap">' +
    '<nav class="crumbs"><a href="' + ctx.SITE + '/">De Bijbel Online</a> &rsaquo; <a href="' + ctx.SITE + '/artikelen">Artikelen</a> &rsaquo; ' + ctx.e(a.title) + '</nav>' +
    '<h1>' + ctx.e(a.title) + '</h1>' +
    '<style>.article .onk-name{color:#29546C;text-decoration:underline dotted;text-underline-offset:3px}</style>' +
    '<div class="article">' + articleHtml(a.body, BOOKS, ctx.e, ctx.topicShard, ctx.topicKey, ctx.slugify, ctx.req) + '</div>' +
    '</div></body></html>';
  responder.out(html);
}

module.exports = { sbArticles, articleHtml, renderArticlesIndex, renderArticle, appRoot };
