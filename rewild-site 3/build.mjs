// Zero-dependency static site build. Run: node build.mjs  -> outputs ./dist
import { mkdir, rm, writeFile, cp, readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES } from './src/pages.mjs';
import { layout } from './src/layout.mjs';
import { SITE } from './src/site.mjs';
import { PRODUCTS, SHIPPING } from './netlify/functions/_shared/catalog.mjs';
import { SALES } from './netlify/functions/_shared/pricing.mjs';
import { fillAlts } from './src/alts.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');

const EM_DASH = /—/;

async function build() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  // Skip original photo uploads (phone .jpeg / PHOTO- files and screenshots): only the optimized .webp copies go live.
  await cp(join(root, 'public'), dist, { recursive: true, filter: (src) => !/[\\/]img[\\/]([^\\/]+\.jpeg|PHOTO-[^\\/]+|Screenshot [^\\/]+)$/i.test(src) });

  // Browser copy of the catalog (only what the cart needs)
  const browserCatalog = {
    products: PRODUCTS.map(({ id, slug, name, word, mushroom, commonName, format, price, image, color, isBundle }) => ({ id, slug, name, word, mushroom, commonName, format, price, image, color, isBundle: !!isBundle })),
    shipping: Object.fromEntries(Object.entries(SHIPPING).map(([k, v]) => [k, { flatRate: v.flatRate, freeOver: v.freeOver, quoted: !!v.quotedAfterOrder }])),
  };
  // Subscriptions show to everyone only when SUBS_MODE=live. Before that, only with ?subs=preview (see cart.js).
  const subsLive = (process.env.SUBS_MODE || '').trim().toLowerCase() === 'live';
  await writeFile(join(dist, 'js/catalog.js'), `window.REWILD_CATALOG=${JSON.stringify(browserCatalog)};\nwindow.REWILD_SUBS_LIVE=${subsLive};\n`);
  // Browser copy of the pricing engine (same file the checkout uses, so prices always match).
  const pricingSrc = (await readFile(join(root, 'netlify/functions/_shared/pricing.mjs'), 'utf8')).replace(/^export /gm, '');
  await writeFile(join(dist, 'js/pricing.js'), `(function(){\n${pricingSrc}\nwindow.REWILD_PRICING={priceCart,priceMixed,priceSubscription,SUBSCRIBE,suggestion,OFFERS,SALES,saleNow,activeSale,cartUnits};\n})();\n`);

  const imgDir = join(root, 'public/img');
  const small = new Set((await readdir(imgDir)).filter((f) => f.endsWith('-640.webp')));
  // Responsive images: add srcset when a 640px copy exists, and async decoding everywhere.
  const optimizeImgs = (html, page) => html.replace(/<img\b([^>]*?)>/g, (tag, attrs) => {
    let a = attrs;
    const m = /src="\/img\/([^"?]+)\.webp"/.exec(a);
    if (m && !/srcset=/.test(a) && small.has(`${m[1]}-640.webp`) && page.preload !== `/img/${m[1]}.webp`) {
      const w = Number((/width="(\d+)"/.exec(a) || [])[1] || 1100);
      a += ` srcset="/img/${m[1]}-640.webp 640w, /img/${m[1]}.webp 1100w" sizes="(max-width: 700px) 100vw, ${w <= 700 ? '400px' : '50vw'}"`;
    }
    if (!/decoding=/.test(a)) a += ' decoding="async"';
    return `<img${a}>`;
  });

  const problems = [];
  const altMissing = new Set();
  for (const page of PAGES) {
    // Alt text is filled automatically (see src/alts.mjs) so every new image gets a description.
    const filled = fillAlts(optimizeImgs(layout(page), page));
    const html = filled.html;
    filled.missing.forEach((f) => altMissing.add(f));
    if (EM_DASH.test(html)) problems.push(`${page.path}: contains an em dash`);
    if (/CordyFuel(?!™)/.test(html.replace(/<[^>]+>/g, ' ').replace(/cordyfuel-[a-z-]+/gi, ''))) problems.push(`${page.path}: CordyFuel without ™`);
    if (page.title.length > 70) problems.push(`${page.path}: title ${page.title.length} chars`);
    if (page.description.length > 165) problems.push(`${page.path}: description ${page.description.length} chars`);
    const file = page.file ? join(dist, page.file) : join(dist, page.path, 'index.html');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
  }

  // sitemap + robots
  const today = new Date().toISOString().slice(0, 10);
  const urls = PAGES.filter((p) => !p.noindex && !p.file).map((p) => `<url><loc>${SITE.url}${p.path}</loc><lastmod>${today}</lastmod></url>`);
  await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  // Google Merchant Center product feed (free Shopping listings). Only products with their own page.
  const x = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  // Flash sale prices go in the feed with their dates, so Google shows them only during the sale.
  const feedSale = SALES.find((s) => Date.parse(s.end) > Date.now()) || null;
  const FEED_TITLES = {
    energy: 'Organic Cordyceps Militaris Mushroom Powder, CordyFuel, 100g | REWILD Energy',
    clarity: "Organic Lion's Mane Mushroom Powder, 100g, Grown in BC | REWILD Clarity",
    duo: 'Cordyceps Militaris Powder 100g + Alcohol-Free Tincture 100 ml, CordyFuel | REWILD Energy Duo',
    all4: "Organic Mushroom Powder Set: Cordyceps, Lion's Mane, Chaga, Reishi, 4 x 100g | REWILD",
    strength: 'Organic Chaga Mushroom Powder, 100g, Grown in BC | REWILD Strength',
    peace: 'Organic Reishi Mushroom Powder, 100g, Grown in BC | REWILD Peace',
    tincture: 'Cordyceps Militaris Tincture, Alcohol-Free, 100 ml | REWILD Energy Tincture',
  };
  const feedItems = PRODUCTS.filter((p) => FEED_TITLES[p.id]).map((p) => `  <item>
    <g:id>${x(p.id)}</g:id>
    <g:title>${x(FEED_TITLES[p.id])}</g:title>
    <g:description>${x(`${p.seoDescription} ${p.story}`.replace(/™/g, '').replace(/\s*\$\d+ \/ [^.]+\./, ''))}</g:description>
    <g:link>${SITE.url}/shop/${p.slug}/</g:link>
    <g:image_link>${SITE.url}${p.image}</g:image_link>
${(p.gallery || []).filter((g) => g !== p.image).slice(0, 5).map((g) => `    <g:additional_image_link>${SITE.url}${g}</g:additional_image_link>`).join('\n')}
    <g:availability>in_stock</g:availability>
    <g:price>${(p.price / 100).toFixed(2)} CAD</g:price>
${feedSale && feedSale.ids.includes(p.id) ? `    <g:sale_price>${(Math.round(p.price * (100 - feedSale.percent) / 100) / 100).toFixed(2)} CAD</g:sale_price>\n    <g:sale_price_effective_date>${feedSale.start}/${feedSale.end}</g:sale_price_effective_date>\n` : ''}    <g:brand>REWILD Mushrooms</g:brand>
    <g:condition>new</g:condition>
    <g:identifier_exists>no</g:identifier_exists>
    <g:google_product_category>Food, Beverages &amp; Tobacco &gt; Food Items</g:google_product_category>
    <g:product_type>Mushroom powders &gt; ${x(p.commonName)}</g:product_type>
  </item>`).join('\n');
  await mkdir(join(dist, 'feeds'), { recursive: true });
  await writeFile(join(dist, 'feeds/google-products.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n<channel>\n  <title>REWILD Mushrooms</title>\n  <link>${SITE.url}</link>\n  <description>REWILD Mushrooms products</description>\n${feedItems}\n</channel>\n</rss>\n`);
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /hq/\nDisallow: /order-confirmed/\nDisallow: /subscribe/\nDisallow: /api/\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

  if (altMissing.size) problems.push(`Images using a file-name description (add a better one in src/alts.mjs): ${[...altMissing].join(', ')}`);
  if (problems.length) {
    console.warn('Content checks:\n  ' + problems.join('\n  '));
    if (process.env.STRICT) process.exit(1);
  }
  console.log(`Built ${PAGES.length} pages to dist/ for ${SITE.url}`);
}

build().catch((e) => { console.error(e); process.exit(1); });
