import { SITE } from './site.mjs';
import { altFor } from './alts.mjs';
import { esc, proofStrip, signupForm } from './layout.mjs';
import { reviewsSection, productReview, productVideos } from './testimonials.mjs';
import { PRODUCTS, PRODUCT_BY_ID, SHIPPING, money } from '../netlify/functions/_shared/catalog.mjs';
import { POSTS } from './journal.mjs';
import { LAB, TESTS, PROCESS } from './lab.mjs';
import { cordyfuelPage } from './cordyfuel.mjs';
import { fieldGuide } from './fieldguide.mjs';
import { resources } from './resources.mjs';
import { GUIDES, GUIDE_BY_PRODUCT, GROWN, CLEAN, MICRO, HEAVY } from './learn.mjs';
import { DRAFT_PAGES, WHY_SECTION } from './drafts.mjs';
import { referPage, reviewPage } from './refer.mjs';
import { launchPage, launchHomeHero } from './launch.mjs';
import { bfPage, bfHomeHero } from './blackfriday.mjs';
import { spmcPage } from './spmc.mjs';
import { crewPage } from './crew.mjs';
import { rewildPage } from './rewild.mjs';
import { subscribeBox, subscribeCheckoutPage } from './subscribe.mjs';

const powders = PRODUCTS.filter((p) => !p.isTincture && !p.isBundle);
const SELLABLE = PRODUCTS.filter((p) => !p.isBundle);
const BUNDLES = PRODUCTS.filter((p) => p.isBundle);
const abs = (p) => SITE.url + p;
// 100% Risk-Free Guarantee as Google reads it: 14 days, full refund, nothing to send back.
const RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: ['CA', 'US'],
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 14,
  returnFees: 'https://schema.org/FreeReturn',
  refundType: 'https://schema.org/FullRefund',
  merchantReturnLink: SITE.url + '/shipping/#guarantee',
};
const org = {
  '@type': 'Organization',
  '@id': SITE.url + '/#org',
  name: 'REWILD Mushrooms',
  url: SITE.url + '/',
  logo: SITE.url + '/favicon-512.png',
  email: SITE.email,
  sameAs: [SITE.instagram],
  address: { '@type': 'PostalAddress', addressRegion: 'BC', addressCountry: 'CA' },
  hasMerchantReturnPolicy: RETURN_POLICY,
};
const crumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
const faqLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })),
});
const GUARANTEE_TEXT = "Don't love it? Email us within 14 days of delivery for a full refund. No questions asked.";
const SHIELD = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>';
const guarantee = (extra = '') => `<div class="guarantee${extra}">${SHIELD}<div><b>100% Risk-Free Guarantee</b><span>${GUARANTEE_TEXT}</span></div></div>`;
const faqHtml = (faqs) => faqs.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><div class="answer">${a}</div></details>`).join('');

const BRIGHT = { energy: '#F2780C', clarity: '#8A4DFF', strength: '#22B573', peace: '#E8364B', tincture: '#F2780C', duo: '#F2780C' };
function productCard(p, { headingLevel = 3 } = {}) {
  const h = `h${headingLevel}`;
  return `<article class="card pcard" style="--pc:${BRIGHT[p.id] || p.color}">
    <a class="img-link" href="/shop/${p.slug}/"><img src="${p.image}" alt="${esc(p.alt)}" width="600" height="600" loading="lazy"></a>
    <div class="meta">
      <div class="dot-label"><span class="dot" style="background:${p.color}"></span><span>${esc(p.mushroom)}</span></div>
      <${h}><a href="/shop/${p.slug}/">${esc(p.name)}</a></${h}>
      <div class="latin">${esc(p.latin)}</div>
      <div class="price-line">${esc(p.format)} · <span class="price" data-pid="${p.id}" data-list="${p.price}">${money(p.price)}</span></div>
    </div>
    <div class="actions"><button type="button" class="btn btn-dark" data-add="${p.id}">Add to cart</button><a class="btn btn-outline" href="/shop/${p.slug}/">Details</a></div>
  </article>`;
}


const CORDYFUEL_SECTION = `<section class="section stone" id="cordyfuel"><div class="wrap split">
  <div><img class="cover sq" src="/img/cordyfuel-duo-square.webp" alt="REWILD Energy CordyFuel™ powder pouch and tincture bottle with fresh Cordyceps militaris by a mountain lake" width="1024" height="1024" loading="lazy"></div>
  <div class="stack">
    <p class="eyebrow ember">If you try one thing, start here</p>
    <h2 class="h2">This is<br>Rewild Energy.</h2>
    <p class="lead">Rewild Energy is powered by CordyFuel™ <em>Cordyceps militaris</em>. In 2025 CordyFuel™ won Best Fruiting Body / Full Spectrum at the Cordy Cup. The numbers are hard to ignore.</p>
    <div class="stats">
      <div class="stat inverse"><b>3+ mg/g</b><span>Cordycepin minimum. Every batch. Third-party verified.</span></div>
      <div class="stat"><b>7.1 mg/g</b><span>Our highest independent lab result to date</span></div>
      <div class="stat"><b>2025</b><span>Cordy Cup winner, Best Fruiting Body / Full Spectrum</span></div>
    </div>
    <p>Every batch is third-party tested. Want to see the lab report? <a class="link" href="/contact/?subject=Lab%20results">Just ask</a> and we'll send it.</p>
    <div class="offer" id="cordyfuel-options" role="group" aria-label="Choose your Rewild Energy">
      <div class="offer-row"><div><b>Powder</b><span>100g · stir into coffee, smoothies, food</span></div><span class="offer-price">$80</span><button type="button" class="btn btn-dark" data-add="energy">Add</button></div>
      <div class="offer-row"><div><b>Tincture</b><span>100 ml · alcohol-free, take it anywhere</span></div><span class="offer-price">$30</span><button type="button" class="btn btn-dark" data-add="tincture">Add</button></div>
      <div class="offer-row best"><div><b>Get both <em class="save-tag">Save $20</em></b><span>Powder at home, tincture on the go</span></div><span class="offer-price"><s>$110</s> $90</span><button type="button" class="btn btn-yellow" data-add="duo">Add</button></div>
    </div>
    ${guarantee(' compact')}
  </div>
</div></section>`;
const signupBanner = (id) => `<section class="hero hero-signup"><div class="wrap"><div class="hero-copy" style="max-width:560px">
  <h2 class="h2">An invitation to come back.</h2>
  <p class="body">Join the Rewilders. Field notes, new batches and lab results, a few times a month. No noise.</p>
  ${signupForm(id)}
</div></div></section>`;

/* ---------------- HOME ---------------- */
const USES = [
  ['coffee', 'Coffee', 'Stir a scoop into your morning cup.'],
  ['cacao', 'Cacao', 'Whisk it into an afternoon cacao.'],
  ['smoothie', 'Smoothies', 'Blend it with everything else.'],
  ['food', 'Food', 'Soups, sauces, oats. Whatever you cook.'],
];

const home = {
  path: '/',
  title: 'REWILD | Organic Mushroom Powder Grown in BC, Canada',
  description:
    "Organic, full-spectrum Cordyceps, Lion's Mane, Chaga and Reishi powders grown in British Columbia. Every batch third-party tested.",
  preload: '/img/hero-trail-larches-lake.webp',
  jsonld: [
    { '@context': 'https://schema.org', ...org },
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE.url + '/#website', name: 'REWILD Mushrooms', url: SITE.url + '/', publisher: { '@id': SITE.url + '/#org' } },
  ],
  body: `
${launchHomeHero()}
${bfHomeHero()}
<section class="hero hero-home">
  <div class="wrap"><div class="hero-copy">
    <p class="eyebrow">For those who already believe in the power of mushrooms</p>
    <h1 class="h1">REWILD YOURSELF.</h1>
    <p class="tag">Energy. Clarity. Strength. Peace.</p>
    <p class="body">Early starts. Long trails. Festivals that go late. Organic, full-spectrum mushrooms grown in BC, made to come along for all of it. Stay wild.</p>
    <div class="row" style="margin-top:8px"><a class="btn btn-yellow" href="#cordyfuel-options">Start with Rewild Energy</a><a class="btn btn-ghost" href="/shop/">Shop all mushrooms</a></div>
    <p class="note">Return to your natural state.</p>
  </div></div>
</section>
${proofStrip()}
${Date.now() < Date.parse('2026-10-26T07:00:00Z') ? `<section class="section dark sp-band" id="spirit-plant"><div class="wrap split">
  <div class="sp-poster"><img src="/img/spirit-plant-poster-v2.webp" alt="Spirit Plant Medicine Conference, The Living Bridge, October 23 to 25, 2026, Vancouver BC" width="720" height="826" loading="lazy"></div>
  <div class="stack">
    <p class="eyebrow" style="color:var(--accent)">Come say hi · October 23 to 25 · Vancouver</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Find us at the Spirit Plant Medicine Conference.</h2>
    <p class="lead" style="color:var(--on-dark)">We're vending in Vancouver this October. Come meet Jade and Pete Moss, try Rewild Energy and talk mushrooms with us. Every product will be on the table, plus an offer you'll only find at the event.</p>
    <p style="color:var(--on-dark-2)">Speakers include Paul Stamets, Rick Doblin, Dennis McKenna and many more.</p>
    <div class="row" style="margin-top:6px"><a class="btn btn-yellow" href="https://spiritplantmedicine.com" target="_blank" rel="noopener">Conference details</a></div>
  </div>
</div></section>` : ''}
<section class="section manifesto-band"><img class="manifesto-mark" src="/img/emblem-dark-lg.webp" alt="" width="600" height="600" loading="lazy" aria-hidden="true"><div class="narrow stack center" style="text-align:center;position:relative">
  <img src="/img/emblem-dark-sm.webp" alt="REWILD emblem" width="88" height="88" style="margin-bottom:4px">
  <p class="eyebrow">The Rewild Manifesto</p>
  <h2 class="h2" style="font-size:clamp(30px,4vw,48px);line-height:1.12">Somewhere along the way, we forgot that we are part of nature.</h2>
  <p class="lead" style="max-width:680px;font-size:20px">We drink energy to wake up. We scroll to relax. We take in more information in a day than our ancestors did in a year. And many of us feel more tired, distracted and disconnected than ever.</p>
  <p class="lead" style="max-width:680px;font-size:20px">Rewild isn't about rejecting modern life. It's about remembering what you've forgotten. Small, intentional choices. One at a time.</p>
  <a class="btn btn-outline" href="/manifesto/" style="margin-top:8px">Read the manifesto</a>
</div></section>
${CORDYFUEL_SECTION}
<section class="section" id="shop"><div class="wrap">
  <div class="row" style="justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:52px">
    <div class="stack-sm" style="max-width:640px;gap:16px">
      <p class="eyebrow">Organic mushroom powders, grown in BC</p>
      <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Which mushrooms belong in your life?</h2>
      <p class="lead" style="font-size:18px">Mushrooms are tools. Not miracles. Not shortcuts.</p>
    </div>
    <div class="stack-sm" style="gap:10px;align-items:flex-start"><a class="btn btn-outline" href="/shop/">Shop all</a><span class="small muted">Not sure? <a class="link" href="/find-your-mushroom/">Find your mushroom</a> or <a class="link" href="/build-your-stack/">build your stack</a>.</span><span class="small muted">New to mushrooms? <a class="link" href="/start-here/">Start here</a>.</span></div>
  </div>
  <div class="grid-4 home-products">${powders.map((p) => productCard(p)).join('')}</div>
</div></section>
${WHY_SECTION}
${reviewsSection()}
<section class="section fringe stack-trip" id="stack"><div class="wrap split">
  <div class="stack">
    <p class="fringe-eyebrow">Build your stack</p>
    <h2 class="h2 fringe-grad">Know what you're choosing.</h2>
    <p class="lead" style="color:var(--on-dark);max-width:560px">Your days aren't like anyone else's. Neither is what you need from them. Choose the mushrooms that match how you actually live, and get exactly what you came for.</p>
    <div class="row" style="margin-top:6px"><a class="btn btn-yellow" href="/build-your-stack/">Build your stack</a><a class="btn btn-ghost" href="/shop/">Shop all</a></div>
  </div>
  <ol class="steps">
    <li><span class="n">01</span><div><b>A few quick questions</b><span>About a minute. Your day, your rhythm and how you like to take things.</span></div></li>
    <li><span class="n">02</span><div><b>Get your stack</b><span>The mushrooms that fit your day, matched in a minute.</span></div></li>
    <li><span class="n">03</span><div><b>Make it part of your day</b><span>Small daily choices compound.</span></div></li>
  </ol>
</div></section>
<section class="section" id="tincture"><div class="wrap split" style="flex-wrap:wrap-reverse">
  <div class="stack">
    <span class="pill-tag" style="align-self:flex-start">New · Liquid tincture</span>
    <h2 class="h2">Rewild Energy,<br>without the powder.</h2>
    <p class="small" style="font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">100 ml · 5 to 10 servings per bottle</p>
    <p class="lead">Same CordyFuel™ Cordyceps. A different way to enjoy it. Simple, portable and easy to work into your day. Even people who don't love the taste of mushrooms tend to love this one.</p>
    <p>Made with CordyFuel™ <em>Cordyceps militaris</em>. Alcohol-free. Nothing added. Drink it straight, or add it to whatever you're already drinking.</p>
    <div class="row"><button type="button" class="btn btn-dark" data-add="tincture">Add the tincture · $30</button><a class="btn btn-outline" href="/shop/cordyceps-tincture/">Details</a></div>
  </div>
  <div><img class="cover wide" src="/img/tincture-river-wide.webp" alt="CordyFuel™ Cordyceps militaris tincture on moss beside a mountain river in the Kootenays" width="1400" height="933" loading="lazy"></div>
</div></section>
<section class="section stone"><div class="wrap stack" style="gap:48px">
  <div class="stack-sm" style="max-width:720px;gap:16px">
    <p class="eyebrow">How to use mushroom powder</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Mushrooms that fit<br>real life.</h2>
    <p class="lead">Coffee. Cacao. Tea. Smoothies. Food. Or honey and hot water. Add it to what's already part of your day. Returning to your natural state doesn't have to be complicated.</p>
  </div>
  <div class="grid-4 use-grid">${USES.map(([k, t, s]) => `<div class="use-tile"><img src="/img/use-${k}.webp" alt="${t} with REWILD mushroom powder" width="477" height="489" loading="lazy"><b>${t}</b><span class="muted" style="font-size:16px;margin-top:-8px">${s}</span></div>`).join('')}</div>
</div></section>
<section class="section stone team-band" id="team"><div class="wrap team-grid">
  <img src="/img/rewild-team-2026-640.webp" alt="REWILD founders Pete, Jade and Sean in the forest" width="640" height="640" loading="lazy" class="team-photo">
  <div class="team-copy">
    <p class="eyebrow">Meet the team</p>
    <h2 class="h2" style="font-size:clamp(28px,3.2vw,42px)">Built on trust, integrity and a solid passion for 'shrooms.</h2>
    <p class="lead">Questions? Email <a class="link" href="mailto:hello@rewildmushrooms.com">hello@rewildmushrooms.com</a>. One of us three answers.</p>
    <div><a class="btn btn-outline" href="/our-story/">Meet Jade, Pete and Sean</a></div>
  </div>
</div></section>`,
};

/* ---------------- SHOP ---------------- */
const shop = {
  path: '/shop/',
  title: 'Shop Organic Mushroom Powder in Canada | REWILD',
  description: "Shop organic, BC-grown Cordyceps (CordyFuel™), Lion's Mane, Chaga and Reishi powders plus the alcohol-free Rewild Energy tincture. Free shipping in Canada over $175.",
  jsonld: [
    crumbs([['Home', '/'], ['Shop', '/shop/']]),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: [...SELLABLE, ...BUNDLES].map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/shop/${p.slug}/`), name: p.name })),
    },
  ],
  body: `
<section class="page-hero"><div class="wrap stack-sm" style="gap:16px">
  <p class="eyebrow">Shop organic mushroom powder in Canada</p>
  <h1 class="h1" style="font-size:clamp(40px,5vw,64px)">The mushrooms serious people take seriously.</h1>
  <p class="lead" style="max-width:640px">Organic, full-spectrum mushroom powders grown in British Columbia on certified organic sorghum. Choose the ones that fit your life, or <a class="link" href="/build-your-stack/">build your stack</a>.</p>
</div></section>
<section class="section tight"><div class="wrap">
  <div class="grid-4">${powders.map((p) => productCard(p, { headingLevel: 2 })).join('')}</div>
  <div class="set-offer">
    <img src="${PRODUCT_BY_ID.all4.image}" alt="${esc(PRODUCT_BY_ID.all4.alt)}" width="640" height="640" loading="lazy">
    <div class="stack-sm">
      <p class="eyebrow">Bundle and save</p>
      <h2 class="h3" style="font-size:clamp(26px,3vw,36px)">The All Four Set</h2>
      <p>Energy, Clarity, Strength and Peace. One of each 100g bag, for ${money(PRODUCT_BY_ID.all4.price)} instead of $230. Ships free in Canada.</p>
      <div class="row" style="gap:12px;align-items:center"><span class="offer-price"><s>$230</s> ${money(PRODUCT_BY_ID.all4.price)}</span><button type="button" class="btn btn-yellow" data-add="all4">Add the set</button></div>
      <p class="small muted">Buying single bags? Any 2 or more save 10% automatically. Orders of $200+ get a free Rewild Energy Tincture. Have a promo code? We always apply whichever saves you more.</p>
    </div>
  </div>
</div></section>
${WHY_SECTION.replace('section why-band', 'section why-band stone')}
${CORDYFUEL_SECTION}
<section class="section dark tincture-feature" id="tincture"><div class="wrap split">
  <div class="tf-media"><img class="cover" src="/img/tincture-river-wide.webp" alt="Rewild Energy alcohol-free Cordyceps militaris tincture, powered by CordyFuel™, on moss beside a mountain river" width="1400" height="933" loading="lazy"><span class="tf-badge">New</span></div>
  <div class="stack">
    <p class="eyebrow">Alcohol-free Cordyceps tincture</p>
    <h2 class="h2">Rewild Energy,<br>without the powder.</h2>
    <p class="lead" style="color:var(--on-dark)">The same award-winning CordyFuel™ <em>Cordyceps militaris</em>, in a bottle that goes wherever you go. Even people who don't love the taste of mushrooms tend to love this one.</p>
    <ul class="lp-badges" aria-label="At a glance"><li>Alcohol-free</li><li>Made with CordyFuel™</li><li>Caffeine-free</li><li>Grown in BC</li></ul>
    <ul class="ticks" style="font-size:17px">
      <li>Drink it straight, or add it to water, coffee or a smoothie</li>
      <li>Fits in a pocket, a gym bag or a ski jacket</li>
      <li>100 ml bottle · 5 to 10 servings</li>
    </ul>
    <div class="tf-buy">
      <div class="tf-price">${money(PRODUCT_BY_ID.tincture.price)}<span>100 ml</span></div>
      <button type="button" class="btn btn-yellow" data-add="tincture">Add to cart</button>
      <a class="btn btn-ghost" href="/shop/cordyceps-tincture/">Details</a>
    </div>
    <p class="small" style="color:var(--on-dark)">Want both? The <button type="button" class="link-btn tf-duo" data-add="duo">Rewild Energy Duo</button> is powder + tincture for ${money(PRODUCT_BY_ID.duo.price)} (save $20). <a class="link" style="color:#fff" href="/cordyfuel/">What is CordyFuel™?</a></p>
    ${guarantee(' on-dark compact')}
  </div>
</div></section>
<section class="section tight"><div class="wrap grid-3">
  <div class="stack-sm"><h2 class="h3" style="font-size:22px">Free shipping over $175</h2><p class="muted">Anywhere in Canada. $20 flat rate under that.</p></div>
  <div class="stack-sm"><h2 class="h3" style="font-size:22px">Shipping to the US</h2><p class="muted">Yes. US shipping and duties are calculated for each parcel. After you order, we email a quote you can pay online before it ships.</p></div>
  <div class="stack-sm"><h2 class="h3" style="font-size:22px">Promo codes</h2><p class="muted">Have a code? Add it in your cart before checkout.</p></div>
</div>
<div class="wrap" style="margin-top:32px">${guarantee(' band')}</div></section>`,
};

/* ---------------- PRODUCT PAGES ---------------- */
const USE_TEXT = {
  powder: 'Add about ½ teaspoon to coffee, cacao, tea, smoothies, soup, or hot water and honey. Tip for warm drinks: add a little coconut oil or butter and blend it. The fat helps the powder mix in smooth, so your drink doesn\'t get muddy.',
  tincture: 'Drink it straight or add it to water, coffee or a smoothie. Each 100 ml bottle holds 5 to 10 servings.',
};
const PRODUCT_DETAILS = {
  energy: {
    intro: `<p>Rewild Energy is powered by CordyFuel™ <em>Cordyceps militaris</em>, grown in British Columbia and awarded <strong>Best Fruiting Body / Full Spectrum at the 2025 Cordy Cup</strong>.</p><p>Cordycepin is the compound Cordyceps militaris is best known for. CordyFuel™ is standardized to a minimum of 3 mg/g in every batch, verified by third-party testing before release. Our highest result so far, from an independent lab, came in at 7.1 mg/g. Most commercial Cordyceps tests between 0.1 and 0.5 mg/g.</p><p>Bright, savoury and slightly sweet. A natural fit for your morning coffee or smoothie.</p>`,
    ticks: ['Whole mushroom food powder · Full spectrum', '2025 Cordy Cup: Best Fruiting Body / Full Spectrum', 'Grown in BC on certified organic sorghum', 'Third-party tested · Caffeine-free'],
    faqs: [
      ['What is cordycepin?', 'Cordycepin is a naturally occurring compound found in Cordyceps militaris. We use it as a marker of quality and consistency: every batch of CordyFuel™ is tested and standardized to a minimum of 3 mg/g.'],
      ['Does CordyFuel™ contain caffeine?', 'No. CordyFuel™ is pure Cordyceps militaris powder with no caffeine or stimulants added.'],
      ['Cordyceps militaris vs Cordyceps sinensis?', 'Wild Cordyceps sinensis is rare and expensive. Cordyceps militaris is a related species that can be cultivated, and it naturally contains cordycepin. CordyFuel™ is Cordyceps militaris, a single species.'],
    ],
  },
  clarity: {
    intro: `<p>Lion's Mane (<em>Hericium erinaceus</em>) grows in long, cascading white spines on hardwood trees. It has been eaten and respected in traditional kitchens for generations.</p><p>Ours is grown in British Columbia as a full-spectrum powder: fruiting body and mycelium together. Mild, a little sweet and easy to add to coffee, tea or a smoothie.</p>`,
    ticks: ['Whole mushroom food powder · Full spectrum', 'Grown in BC on certified organic sorghum', 'Third-party tested · Nothing added'],
    faqs: [["What does Lion's Mane taste like?", 'Mild and slightly sweet. It disappears into coffee, cacao and smoothies.']],
  },
  strength: {
    intro: `<p>Chaga (<em>Inonotus obliquus</em>) has quietly grown in northern forests for thousands of years, taking its character from its host and the forest around it.</p><p>Ours is grown in British Columbia as a full-spectrum powder. Earthy, rich and a little vanilla-like. Perfect in coffee, tea or broth.</p>`,
    ticks: ['Whole mushroom food powder · Full spectrum', 'Grown in BC on certified organic sorghum', 'Third-party tested · Nothing added'],
    faqs: [['Is your Chaga wild harvested?', 'No. It is cultivated indoors by our partner grower in British Columbia, so no wild birch forests are stripped and every batch can be tested and traced.']],
  },
  peace: {
    intro: `<p>Reishi (<em>Ganoderma lucidum</em>) has been revered for centuries as the mushroom of stillness. Glossy, woody and deeply rooted in tradition.</p><p>Ours is grown in British Columbia as a full-spectrum powder. Bitter and grounding. Many people enjoy it in an evening tea or cacao.</p>`,
    ticks: ['Whole mushroom food powder · Full spectrum', 'Grown in BC on certified organic sorghum', 'Third-party tested · Nothing added'],
    faqs: [['Reishi tastes bitter. How do I use it?', 'Pair it with something rich: cacao, a little honey, or a nut milk latte. A small amount goes a long way.']],
  },
  tincture: {
    intro: `<p>Same CordyFuel™ Cordyceps militaris as our Energy powder, in a portable, alcohol-free liquid. Simple, easy to carry and easy to work into your day.</p><p>Even people who don't love the taste of mushrooms tend to love this one. Drink it straight, or add it to whatever you're already drinking.</p>`,
    ticks: ['Made with CordyFuel™ Cordyceps militaris', 'Alcohol-free', '100 ml bottle: 5 to 10 servings', 'Grown in BC · Lab tested'],
    faqs: [['Powder or tincture?', 'Same mushroom, different format. Powder works best stirred into food and drinks. The tincture is for straight-up, on-the-go days.']],
  },
};
const COMMON_FAQS = [
  ['How much should I take?', 'Our labels suggest ½ teaspoon of powder a day, added to food or drink. Start there and see what works for you.'],
  ['What does full spectrum mean?', 'It means the powder includes both the fruiting body (the mushroom you can see) and the mycelium (the root-like network). Ours is grown on certified organic sorghum in British Columbia by our partner grower. <a href="/fruiting-body-vs-mycelium-whats-the-difference-in-functional-mushroom-products/">Read more</a>.'],
  ['How long does a bag last?', 'A 100g bag holds roughly 70 to 100 half-teaspoon servings, so about two to three months of daily use.'],
  ['What if I don\u2019t like it?', `Our 100% Risk-Free Guarantee has you covered. ${GUARANTEE_TEXT} <a href="/shipping/#guarantee">How it works</a>.`],
  ['How should I store it?', 'In a cool, dry place away from direct sunlight. Reseal the pouch after use. Best within 3 years of production.'],
  ['Is this medical advice?', 'No. REWILD mushroom powders are sold as foods, not medicine. Talk to your healthcare practitioner before use if you are pregnant, nursing or taking medication.'],
];

const USE_TAGS = {
  energy: ['Coffee', 'Matcha', 'Smoothies', 'Oats', 'Protein shakes', 'Hot water + honey'],
  clarity: ['Coffee', 'Tea', 'Smoothies', 'Soups', 'Sauces', 'Hot water + honey'],
  strength: ['Coffee', 'Tea', 'Chai', 'Smoothies', 'Oats', 'Hot water + honey'],
  peace: ['Hot cacao', 'Chai', 'Golden milk', 'Nut-milk lattes', 'Honey + hot water'],
  tincture: ['Straight up', 'Water bottle', 'Coffee', 'Smoothies', 'Sparkling water'],
};
// Energy Tincture: Jade's original waterfall clip, unedited, played muted on loop on desktop, loads only when it scrolls into view (no preloading). Phones (and reduced motion) get the first frame only. Loads only when near the viewport; still frame for reduced motion.
const FALLS_BAND = `<section class="falls-band">
  <video class="falls-vid" muted loop playsinline preload="none" aria-hidden="true"></video>
  <div class="wrap falls-copy"><p class="eyebrow">Made to come along</p><h2 class="h2">Long trails. Cold water. Bring it.</h2></div>
  <script>(function(){var v=document.querySelector('.falls-vid');if(!v||!('IntersectionObserver' in window))return;var M='/img/IMG_3254.mov';if(innerWidth<760||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){v.preload='metadata';v.src=M+'#t=0.001';return;}var on=false;new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(!on){v.src=M;on=true;}var pr=v.play();pr&&pr.catch(function(){});}else if(on){v.pause();}});},{rootMargin:'200px'}).observe(v);})();</script>
</section>`;

function howToUse(p) {
  const key = p.isTincture ? 'tincture' : p.id;
  const tags = USE_TAGS[key];
  if (!tags) return '';
  const tip = p.isTincture
    ? 'Tip: keep a bottle in your pack. It goes wherever you go, no blender required.'
    : 'Tip for warm drinks: add a little coconut oil or butter and blend it. The fat helps the powder mix in smooth, so your drink doesn\'t get muddy.';
  return `<section class="section"><div class="narrow stack" style="gap:22px">
  <p class="eyebrow">How to use it</p>
  <h2 class="h2" style="font-size:clamp(32px,4.4vw,56px);margin:0">Nothing complicated required.</h2>
  <p class="lead" style="margin:0">${esc(p.name)} is easy to work into what you're already doing. Add it to:</p>
  <ul class="lp-tags">${tags.map((t) => `<li>${esc(t)}</li>`).join('')}<li>Or find your own way</li></ul>
  <p style="margin:0">Consistency matters more than complexity. Just add it to something you already do every day.</p>
  <p class="muted" style="margin:0">${tip}</p>
</div></section>`;
}

// Product structured data (Google rich results + Merchant Center). Used by product and bundle pages.
function productLd(p) {
  const imgs = p.gallery.filter((g) => !g.includes('label-back'));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.isBundle ? `${p.name}: ${p.format}` : `${p.name}: ${p.mushroom} ${p.format}`,
    description: p.seoDescription,
    image: imgs.map((g) => abs(g.replace('.webp', '.jpg'))),
    sku: `REWILD-${p.id.toUpperCase()}-${p.size.replace(/\s/g, '')}`,
    brand: { '@type': 'Brand', name: 'REWILD' },
    manufacturer: { '@id': SITE.url + '/#org' },
    countryOfOrigin: 'CA',
    ...(p.latin ? { material: p.latin } : {}),
    offers: {
      '@type': 'Offer',
      url: abs(`/shop/${p.slug}/`),
      priceCurrency: 'CAD',
      price: (p.price / 100).toFixed(2),
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': SITE.url + '/#org' },
      hasMerchantReturnPolicy: RETURN_POLICY,
      // Canada only: US shipping is quoted per order (Zonos), so there is no fixed US rate to publish.
      shippingDetails: [
        {
          '@type': 'OfferShippingDetails',
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CA' },
          shippingRate: { '@type': 'MonetaryAmount', value: p.price >= SHIPPING.CA.freeOver ? '0.00' : (SHIPPING.CA.flatRate / 100).toFixed(2), currency: 'CAD' },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
            transitTime: { '@type': 'QuantitativeValue', minValue: SHIPPING.CA.minDays, maxValue: SHIPPING.CA.maxDays, unitCode: 'DAY' },
          },
        },
      ],
    },
  };
}

function productPage(p) {
  const d = PRODUCT_DETAILS[p.id];
  const faqs = [...d.faqs, ...COMMON_FAQS.filter((f) => !(p.isTincture && f[0].startsWith('How long')))];
  const others = powders.filter((x) => x.id !== p.id).slice(0, 3);
  const lab = LAB.find((l) => l.id === p.id);
  return {
    path: `/shop/${p.slug}/`,
    title: p.seoTitle,
    description: p.seoDescription,
    image: p.image.replace('.webp', '.jpg'),
    ogType: 'product',
    preload: p.image,
    jsonld: [
      crumbs([['Home', '/'], ['Shop', '/shop/'], [p.name, `/shop/${p.slug}/`]]),
      productLd(p),
      faqLd(faqs),
    ],
    body: `
<section class="section tight pdp-sec"><div class="wrap">
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/shop/">Shop</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.name)}</span></nav>
  <div class="pdp">
    <div>
      <img id="gallery-main" class="gallery-main" src="${p.image}" alt="${esc(p.alt)}" width="1100" height="1100">
      <div class="thumbs">${p.gallery.map((g, i) => `<button type="button" data-thumb="${g}" data-alt="${esc(g === p.image ? p.alt : altFor(g))}" aria-pressed="${i === 0}" aria-label="Show image ${i + 1}"><img src="${g}" alt="${esc(g === p.image ? p.alt : altFor(g))}" loading="lazy" width="84" height="84"></button>`).join('')}</div>
    </div>
    <div class="buybox">
      <div class="dot-label"><span class="dot" style="background:${p.color}"></span><span>${esc(p.mushroom)}</span></div>
      <h1 class="h1" style="font-size:clamp(38px,4.4vw,58px)">${esc(p.name)}<span class="h1-sub">${esc(p.isTincture ? 'Alcohol-free Cordyceps militaris tincture' : `Organic ${p.commonName} mushroom powder`)}</span></h1>
      <p class="latin" style="font-size:17px">${esc(p.latin)} · ${esc(p.format)}</p>
      <p class="lead">${esc(p.tagline)}</p>
      <div class="big-price"><span data-pid="${p.id}" data-list="${p.price}">${money(p.price)}</span> <span class="small muted" style="font-family:var(--body);font-weight:400;letter-spacing:0;text-transform:none">CAD</span></div>
      ${subscribeBox(p)}
      <div class="row">
        <div class="qty" role="group" aria-label="Quantity"><button type="button" data-qty-step="-1" data-target="#qty" aria-label="Decrease">&minus;</button><input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity"><button type="button" data-qty-step="1" data-target="#qty" aria-label="Increase">+</button></div>
        <button type="button" class="btn btn-yellow" style="flex:1" data-add="${p.id}" data-qty-from="#qty">Add to cart</button>
      </div>
      <p class="small sale-left" data-sale-left="${p.id}" hidden></p>
      <p class="small muted">Free shipping in Canada over $175 · $20 flat rate under that · <a href="/shipping/">US shipping quoted per order</a></p>
      ${guarantee(' compact')}
      <p class="small muted">Not sure this is the one? <a class="link" href="/build-your-stack/">Build your stack</a>. About a minute.</p>
      <ul class="ticks">${d.ticks.map((t) => `<li><span>${esc(t)}</span></li>`).join('')}</ul>
      ${productReview(p.id)}
    </div>
  </div>
</div></section>
<section class="section tight stone"><div class="wrap split" style="align-items:flex-start">
  <div class="stack prose" style="max-width:none">${d.intro}</div>
  <div class="stack">
    <h2 class="h3" style="font-size:24px">On the label</h2>
    <dl class="spec">
      <dt>Ingredients</dt><dd>${p.isTincture ? `CordyFuel™ ${esc(p.latin)} (alcohol-free tincture)` : `Full spectrum ${p.id === 'strength' ? '' : '(fruiting body + mycelium) '}${esc(p.commonName)} mushroom powder (<em>${esc(p.latin)}</em>)`}</dd>
      <dt>How to use</dt><dd>${p.isTincture ? USE_TEXT.tincture : USE_TEXT.powder}</dd>
      <dt>Grown</dt><dd>British Columbia, Canada${p.isTincture ? '' : ', on certified organic sorghum'}, by our partner grower</dd>
      <dt>Storage</dt><dd>Cool, dry place away from direct sunlight. Reseal after use.</dd>
      <dt>Best before</dt><dd>3 years from production.</dd>
      <dt>Testing</dt><dd>Third-party tested. ${lab && lab.pdf ? `<a href="${lab.pdf}">Read the current COA</a>.` : '<a href="/lab-results/">See lab results</a>.'}</dd>
      ${GUIDE_BY_PRODUCT[p.isTincture ? 'energy' : p.id] ? `<dt>Learn more</dt><dd><a href="/learn/${GUIDE_BY_PRODUCT[p.isTincture ? 'energy' : p.id].slug}/">The ${esc(GUIDE_BY_PRODUCT[p.isTincture ? 'energy' : p.id].name)} guide</a>: what it is, where it grows and how it's tested.</dd>` : ''}
    </dl>
  </div>
</div></section>
<div class="mbar" data-mbar hidden><div class="mbar-txt"><b>${esc(p.name)}</b><span data-pid="${p.id}" data-list="${p.price}">${money(p.price)}</span></div><button type="button" class="btn btn-yellow" data-add="${p.id}">Add to cart</button></div>
<script>(function(){var bar=document.querySelector('[data-mbar]'),main=document.querySelector('[data-add][data-qty-from]');if(!bar||!main||!('IntersectionObserver' in window))return;var seen=true;function set(){bar.hidden=seen||innerWidth>900;}new IntersectionObserver(function(e){seen=e[0].isIntersecting||e[0].boundingClientRect.top>innerHeight*3;set();}).observe(main);addEventListener('resize',set,{passive:true});})();</script>
${p.isTincture ? FALLS_BAND : ''}
${howToUse(p)}
${productVideos(p.id)}
<section class="section tight vreviews-band" id="reviews" data-product="${p.id}" hidden><div class="wrap">
  <div class="stack-sm" style="gap:10px;margin-bottom:28px"><p class="eyebrow">Verified buyers</p><h2 class="h3" style="font-size:clamp(26px,3vw,34px)">What customers say about ${esc(p.name)}.</h2><p class="small muted" data-vr-sum></p></div>
  <div class="vreviews" data-vr-list></div>
  <p class="small muted" style="margin-top:20px">Reviews from people who bought from rewildmushrooms.com, in their own words. Everyone who leaves a review gets 15% off their next order, whatever they say. Reviews are about personal experience and are not medical advice.</p>
</div></section>
<script src="/js/reviews.js?v=${SITE.build}" defer></script>
<section class="section tight stone"><div class="narrow">
  <h2 class="h3" style="margin-bottom:20px">Questions</h2>
  ${faqHtml(faqs)}
</div></section>
<section class="section tight"><div class="wrap">
  <h2 class="h3" style="margin-bottom:32px">Build your stack</h2>
  <div class="grid-3">${others.map((o) => productCard(o)).join('')}</div>
</div></section>`,
  };
}

/* ---------------- BUNDLE PAGES (Energy Duo, All Four Set) ---------------- */
function bundlePage(p) {
  const parts = p.includes.map((id) => PRODUCT_BY_ID[id]);
  const value = parts.reduce((a, x) => a + x.price, 0);
  const faqs = [
    ['What comes in it?', `${parts.map((x) => `${x.name} (${x.size})`).join(', ')}. Bought separately, ${money(value)}.`],
    ['Can I use a promo code on it?', 'Codes don’t combine with bundle pricing. Your cart checks both and always applies whichever saves you more.'],
    ...COMMON_FAQS.filter((f) => !f[0].startsWith('How long')),
  ];
  const gallery = [p.image, ...parts.map((x) => x.image)];
  const pg = { ...p, gallery };
  return {
    path: `/shop/${p.slug}/`,
    title: p.seoTitle,
    description: p.seoDescription,
    image: p.image.replace('.webp', '.jpg'),
    ogType: 'product',
    preload: p.image,
    jsonld: [crumbs([['Home', '/'], ['Shop', '/shop/'], [p.name, `/shop/${p.slug}/`]]), productLd(pg), faqLd(faqs)],
    body: `
<section class="section tight pdp-sec"><div class="wrap">
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/shop/">Shop</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.name)}</span></nav>
  <div class="pdp">
    <div>
      <img id="gallery-main" class="gallery-main" src="${p.image}" alt="${esc(p.alt)}" width="1100" height="1100">
      <div class="thumbs">${gallery.map((g, i) => { const a = i === 0 ? p.alt : parts[i - 1].alt; return `<button type="button" data-thumb="${g}" data-alt="${esc(a)}" aria-pressed="${i === 0}" aria-label="Show image ${i + 1}"><img src="${g}" alt="${esc(a)}" loading="lazy" width="84" height="84"></button>`; }).join('')}</div>
    </div>
    <div class="buybox">
      <div class="dot-label"><span class="dot" style="background:${p.color}"></span><span>${esc(p.mushroom)}</span></div>
      <h1 class="h1" style="font-size:clamp(38px,4.4vw,58px)">${esc(p.name)}<span class="h1-sub">${esc(p.format)}</span></h1>
      <p class="lead">${esc(p.tagline)}</p>
      <div class="big-price"><span data-pid="${p.id}" data-list="${p.price}">${money(p.price)}</span> <span class="small muted" style="font-family:var(--body);font-weight:400;letter-spacing:0;text-transform:none">CAD</span> <s class="small muted">${money(value)}</s></div>
      ${subscribeBox(p)}
      <div class="row">
        <div class="qty" role="group" aria-label="Quantity"><button type="button" data-qty-step="-1" data-target="#qty" aria-label="Decrease">&minus;</button><input id="qty" type="number" min="1" max="20" value="1" aria-label="Quantity"><button type="button" data-qty-step="1" data-target="#qty" aria-label="Increase">+</button></div>
        <button type="button" class="btn btn-yellow" style="flex:1" data-add="${p.id}" data-qty-from="#qty">Add to cart</button>
      </div>
      <p class="small muted">${p.price >= SHIPPING.CA.freeOver ? 'Ships free in Canada' : 'Free shipping in Canada over $175 · $20 flat rate under that'} · <a href="/shipping/">US shipping quoted per order</a></p>
      ${guarantee(' compact')}
      <p>${esc(p.story)}</p>
      <ul class="ticks">${parts.map((x) => `<li><span><a href="/shop/${x.slug}/">${esc(x.name)}</a>: ${esc(x.isTincture ? 'alcohol-free Cordyceps militaris tincture' : `organic ${x.commonName} mushroom powder`)}, ${esc(x.size)}</span></li>`).join('')}</ul>
      ${productReview(p.id)}
    </div>
  </div>
</div></section>
<div class="mbar" data-mbar hidden><div class="mbar-txt"><b>${esc(p.name)}</b><span data-pid="${p.id}" data-list="${p.price}">${money(p.price)}</span></div><button type="button" class="btn btn-yellow" data-add="${p.id}">Add to cart</button></div>
<script>(function(){var bar=document.querySelector('[data-mbar]'),main=document.querySelector('[data-add][data-qty-from]');if(!bar||!main||!('IntersectionObserver' in window))return;var seen=true;function set(){bar.hidden=seen||innerWidth>900;}new IntersectionObserver(function(e){seen=e[0].isIntersecting||e[0].boundingClientRect.top>innerHeight*3;set();}).observe(main);addEventListener('resize',set,{passive:true});})();</script>
<section class="section tight"><div class="wrap">
  <h2 class="h3" style="margin-bottom:32px">What's inside</h2>
  <div class="grid-${parts.length === 4 ? 4 : 3}">${parts.map((x) => productCard(x)).join('')}</div>
</div></section>
<section class="section tight stone"><div class="narrow">
  <h2 class="h3" style="margin-bottom:20px">Questions</h2>
  ${faqHtml(faqs)}
</div></section>`,
  };
}

/* ---------------- BUILD YOUR STACK (quiz) ---------------- */
const quiz = {
  path: '/build-your-stack/',
  title: 'Build Your Mushroom Stack | Find Your Mushrooms | REWILD',
  description: 'Eight quick questions to match Cordyceps, Lion\u2019s Mane, Chaga and Reishi to how you actually live. Get your stack and how to use it in about a minute.',
  jsonld: [crumbs([['Home', '/'], ['Build Your Stack', '/build-your-stack/']])],
  body: `
<section class="page-hero dark hero-photo hero-larches"><div class="wrap stack-sm" style="gap:16px">
  <p class="eyebrow">Build your stack</p>
  <h1 class="h1" style="font-size:clamp(40px,5vw,64px);color:#fff">Find the mushrooms that fit your life.</h1>
  <p class="lead" style="color:var(--on-dark);max-width:620px">Eight quick questions about how you actually live. About a minute. You'll get your stack, and when and how to use it.</p>
</div></section>
<section class="section tight"><div class="wrap narrow-quiz" id="quiz">
  <div id="quiz-app" class="stack" aria-live="polite" data-reasons="1"><noscript><p>Please turn on JavaScript to use the quiz, or <a href="/shop/">browse the shop</a>.</p></noscript></div>
</div></section>`,
  scripts: `<script src="/js/quiz.js?v=${SITE.build}" defer></script>`,
};


const LAB_FAQS = [
  ['What is a certificate of analysis (COA)?', 'A COA is the lab report for a specific production lot. It lists what was tested, the standard it had to meet and the actual result.'],
  ['Why are full reports on request?', 'Each report is tied to a specific lot and includes our grower\u2019s details. Ask and we\u2019ll email you the full PDF for the lot you have, usually within a business day.'],
  ['What is cordycepin?', 'Cordycepin is a naturally occurring compound in Cordyceps militaris. We use it as a marker of quality: every lot of CordyFuel™ must test at 3 mg/g or higher.'],
  ['What are beta-glucans?', 'Beta-glucans are naturally occurring polysaccharides found in mushroom cell walls. We measure them to confirm each lot is consistent and the real thing.'],
  ['Is the tincture tested?', 'The tincture is made with CordyFuel™ Cordyceps militaris. Ask and we\u2019ll send the reports that apply to your bottle.'],
  ['Is this a health claim?', 'No. These are lab measurements of what is in the product. Our products are foods and are not intended to diagnose, treat, cure or prevent any disease.'],
];

/* ---------------- LAB RESULTS ---------------- */
const lab = {
  path: '/lab-results/',
  title: 'Lab Results | Third-Party Tested Mushroom Powder Canada | REWILD',
  description: 'Every lot of REWILD mushroom powder is tested for identity, potency and purity. CordyFuel™ is standardized to 3+ mg/g cordycepin. Full COAs on request.',
  jsonld: [crumbs([['Home', '/'], ['Lab Results', '/lab-results/']]), faqLd(LAB_FAQS)],
  body: `
<section class="page-hero dark lab-hero"><div class="wrap">
  <div class="split" style="align-items:center">
    <div class="stack">
      <p class="eyebrow">Third-party lab results</p>
      <h1 class="h1" style="font-size:clamp(40px,5vw,64px);color:#fff">What's on the label is what's inside.</h1>
      <p class="lead" style="color:var(--on-dark)">Every pouch and every bottle starts as a tested lot. Identity, potency and purity, checked before anything is released. Here's what every lot is tested for, and the numbers.</p>
      <div class="row"><a class="btn btn-yellow" href="#request">Request a full report</a><a class="btn btn-ghost" href="#results">See the numbers</a></div>
    </div>
    <div class="lab-hero-photo"><img src="/img/banner-tincture-snow-peaks-v3.webp" srcset="/img/banner-tincture-snow-peaks-v3-800.webp 800w, /img/banner-tincture-snow-peaks-v3.webp 1600w" sizes="(max-width: 900px) 100vw, 46vw" alt="REWILD Energy CordyFuel™ tincture bottle on a rock above snowy mountain peaks" width="1600" height="1205"></div>
  </div>
</div></section>

<section class="section"><div class="wrap">
  <div class="stack-sm" style="max-width:720px;margin-bottom:40px;gap:14px">
    <p class="eyebrow">What every lot is tested for</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Four questions every lot has to answer.</h2>
  </div>
  <div class="grid-4">${TESTS.map(([t, sub, body], i) => `<div class="stat stack-sm" style="background:var(--stone);gap:10px;padding:28px"><span class="eyebrow ember">0${i + 1} · ${esc(t)}</span><h3 style="font-size:22px">${esc(sub)}</h3><p class="muted" style="font-size:16px">${body}</p></div>`).join('')}</div>
</div></section>

<section class="section stone" id="results"><div class="wrap">
  <div class="stack-sm" style="max-width:720px;margin-bottom:40px;gap:14px">
    <p class="eyebrow">The numbers</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Recent results, by product.</h2>
    <p class="lead">Each product has to meet its standard to be released. Here's the standard, and what a recent lot actually measured.</p>
  </div>
  <div class="grid-4 lab-grid">${LAB.map((l) => {
    const p = PRODUCT_BY_ID[l.id];
    return `<article class="lab-card">
      <img src="${p.image}" alt="${esc(p.alt)}" width="600" height="600" loading="lazy">
      <div class="stack-sm" style="gap:8px;padding:22px">
        <div class="dot-label"><span class="dot" style="background:${p.color}"></span><span>${esc(p.mushroom)}</span></div>
        <h3 style="font-size:22px"><a href="/shop/${p.slug}/" style="text-decoration:none">${esc(p.name)}</a></h3>
        <table class="lab-table"><thead><tr><th>Test</th><th>Standard</th><th>Result</th></tr></thead><tbody>
          <tr><td>Species identity</td><td>Positive</td><td><b>Positive</b></td></tr>
          ${l.results.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td><b>${esc(c)}</b></td></tr>`).join('')}
          <tr><td>Microbial panel (7 tests)</td><td>Within limits</td><td><b>Pass</b></td></tr>
          <tr><td>Gluten</td><td>&lt; 15 ppm</td><td><b>&lt; 10 ppm</b></td></tr>
        </tbody></table>
        ${l.id === 'energy' ? '<p class="small muted" style="margin:6px 0 0">CordyFuel™ won Best Fruiting Body / Full Spectrum at the 2025 Cordy Cup.</p>' : ''}
      </div>
    </article>`;
  }).join('')}</div>
  <p class="small muted" style="margin-top:20px">Results are from recent lots. Every lot is tested, and numbers vary naturally from lot to lot. Measurements describe composition only and are not health claims.</p>
</div></section>

<section class="section"><div class="wrap">
  <div class="stack-sm" style="max-width:720px;margin-bottom:40px;gap:14px">
    <p class="eyebrow">From grain to powder</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">How our mushrooms are grown.</h2>
    <p class="lead">REWILD doesn't grow its own mushrooms. We partner with a specialist grower in British Columbia that cultivates them on certified organic sorghum in a 45,000 sq ft solar-powered facility. Nothing is imported from overseas.</p>
  </div>
  <ol class="process">${PROCESS.map(([t, d], i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol>
</div></section>

<section class="section dark"><div class="narrow stack" style="gap:18px">
  <p class="eyebrow">Why this matters</p>
  <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px);color:#fff">Most mushroom products ask you to take their word for it.</h2>
  <p class="lead" style="color:var(--on-dark)">A label can say anything. A lab report can't. We think you should be able to see exactly what's inside before you make it part of your day, so every lot is tested and we'll show you the report.</p>
</div></section>

<section class="section" id="request"><div class="wrap split" style="align-items:flex-start">
  <div class="stack">
    <p class="eyebrow">Request a report</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,46px)">Want the full COA?</h2>
    <p class="lead">Tell us which product you have and we'll email you the complete certificate of analysis, usually within one business day.</p>
  </div>
  <form name="coa-request" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="company" class="stack" style="gap:16px">
    <input type="hidden" name="form-name" value="coa-request">
    <p class="hp"><label>Leave this empty <input name="company"></label></p>
    <div class="field"><label for="r-product">Product</label><select id="r-product" name="product" required>
      <option value="">Choose a product</option>${SELLABLE.map((p) => `<option>${esc(p.name)} (${esc(p.mushroom)})</option>`).join('')}<option>All products</option></select></div>
    <div class="field"><label for="r-lot">Lot number <span class="muted" style="font-weight:400">(optional, if you have it)</span></label><input id="r-lot" name="lot" type="text"></div>
    <div class="field"><label for="r-name">Name</label><input id="r-name" name="name" type="text" autocomplete="name" required></div>
    <div class="field"><label for="r-email">Email</label><input id="r-email" name="email" type="email" autocomplete="email" required></div>
    <button type="submit" class="btn btn-dark" style="align-self:flex-start">Send me the report</button>
  </form>
</div></section>

<section class="section tight stone"><div class="narrow">
  <h2 class="h3" style="margin-bottom:20px">Lab questions</h2>
  ${faqHtml(LAB_FAQS)}
</div></section>`,
};


/* ---------------- OUR STORY ---------------- */
const story = {
  path: '/our-story/',
  title: 'Our Story | Canadian Mushroom Company, Slocan Valley BC | REWILD',
  description: 'REWILD is a small Canadian mushroom company from the Slocan Valley, BC. Meet the team, our grower and the idea behind our full-spectrum mushroom powders.',
  jsonld: [crumbs([['Home', '/'], ['Our Story', '/our-story/']]), { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Our Story', about: { '@id': SITE.url + '/#org' } }],
  body: `
<section class="page-hero"><div class="wrap split">
  <div class="stack">
    <p class="eyebrow">Our story · Slocan Valley, BC</p>
    <h1 class="h1" style="font-size:clamp(40px,5vw,64px)">Rewild isn't really about mushrooms.</h1>
    <p class="lead">It's about returning to your natural state. The version of you beneath the noise. The mushrooms are simply good tools for the journey.</p>
  </div>
  <div><img class="cover sq" src="/img/rewild-team-2026.webp" alt="REWILD founders Pete, Jade and Sean in the forest with mushrooms and an orange cat" width="1100" height="1100"></div>
</div></section>
<section class="section"><div class="wrap split" style="align-items:flex-start">
  <div class="founder-photo"><img class="cover sq" src="/img/jade-stevens-founder-mountains.webp" alt="Jade Stevens, founder of REWILD Mushrooms, hiking in the snowy Rockies with her black and white cat" width="800" height="800" loading="lazy"><p class="small muted" style="margin-top:10px">Jade Stevens, founder</p></div>
  <div class="prose" style="max-width:640px">
    <p class="eyebrow" style="margin-bottom:12px">From the founder</p>
    <h2 style="margin-top:0">Paid in mushrooms.</h2>
    <p>I'm Jade, and I started REWILD here in the Slocan Valley. It began with a trade: mushrooms as payment for my work. That one yes turned into a company.</p>
    <p>I've spent 20 years in design and marketing, from the Calgary Sun to my own studio, Humble Bee Design. I've also been a bartender, a roadie, a snowboarder and a relentless traveller. REWILD uses all of it. Here I lead brand, design, marketing and tech.</p>
    <p>Lion's Mane and Cordyceps are the two I take most. But to me, REWILD isn't really about mushrooms. It's about getting outside, slowing down and moving more. Returning to your natural state. <a href="/manifesto/">Read the Rewild Manifesto</a>.</p>
    <p>I'm a humble shepherd. The mushrooms are leading the way.</p>
    <p style="font-style:italic;color:var(--muted)">Jade</p>
  </div>
</div></section>
<section class="section stone"><div class="wrap split" style="align-items:flex-start">
  <div class="prose" style="max-width:640px">
    <p class="eyebrow" style="margin-bottom:12px">Co-founder</p>
    <h2 style="margin-top:0">Pete Moss</h2>
    <p>A lifelong mountain guy and mushroom enthusiast, Pete Moss has spent years wandering the forests of the Kootenays, observing, learning, and getting increasingly fascinated by the incredible world of fungi.</p>
    <p>Eventually, simply finding mushrooms wasn't enough. He wanted to understand them more deeply and discovered he could harvest and make his own mushroom tinctures and extracts. That opened the door to a much deeper relationship with fungi and their place in a healthy, connected lifestyle.</p>
    <p>Pete is also the owner of <a href="https://radonboss.ca" rel="noopener" target="_blank">RadonBoss.ca</a>, where he helps people create healthier homes and breathe cleaner air while building strong connections within his community. That same passion for health, nature, and helping people feel better is what naturally brought him to REWILD.</p>
    <p>Now Pete is excited to bring functional mushrooms to his community, sharing something that has become such a meaningful part of his own life. For him, it's about getting back to the roots: spending time in nature, learning from the forest, taking care of ourselves, and sharing the good stuff with the people around us.</p>
    <p>Follow Pete on Instagram: <a href="https://www.instagram.com/petemossbosssauce/" target="_blank" rel="noopener">@petemossbosssauce</a></p>
  </div>
  <div class="founder-photo"><img class="cover sq" style="object-position:50% 0" src="/img/pete-moss-snowboarding.webp" alt="Pete Moss, co-founder of REWILD Mushrooms, snowboarding mid-air above a mountain event" width="800" height="800" loading="lazy"><p class="small muted" style="margin-top:10px">Pete Moss, co-founder</p></div>
</div></section>
<section class="section"><div class="wrap split" style="align-items:flex-start">
  <div class="founder-photo"><img class="cover sq" src="/img/sean-turner-smiling-fire.webp" alt="Sean Turner, co-founder of REWILD Mushrooms, smiling beside fire" width="558" height="558" loading="lazy"><p class="small muted" style="margin-top:10px">Sean Turner, co-founder</p></div>
  <div class="prose" style="max-width:640px">
    <p class="eyebrow" style="margin-bottom:12px">Co-founder</p>
    <h2 style="margin-top:0">Sean Turner</h2>
    <p>Sean Turner has a background in holistic nutrition, with Ayurveda as his first area of study. For 16 years, he has studied and practiced nutrition, human optimization, and supplementation. He has championed functional mushrooms throughout.</p>
    <p>Alongside a whole-food foundation, he considers functional mushrooms one of his first choices for proactive wellness. Cordyceps is one of the first things he adds to his day, especially before training.</p>
    <p>Sean is also a fire arts performer who has appeared on some of the biggest stages in Canada. These days, he's powered by CordyFuel™ seven days a week.</p>
    <p>Follow Sean on Instagram: <a href="https://www.instagram.com/sean.solace/" target="_blank" rel="noopener">@sean.solace</a></p>
  </div>
</div></section>
<section class="section stone"><div class="narrow prose" style="max-width:780px">
  <h2 style="margin-top:0">Where our mushrooms come from</h2>
  <p>We don't grow our own mushrooms. We work with a specialist grower in British Columbia that cultivates them from DNA-verified strains, on certified organic sorghum, in a solar-powered facility. We chose them for their science, their testing and their award-winning CordyFuel™. The whole organism is harvested together: fruiting body, mycelium and the compounds the mycelium releases as it grows. Then it's dried, milled and lab tested before it ever reaches a pouch or a bottle. <a href="/lab-results/">See how it's grown and tested</a>.</p>
  <p>Our job is choosing what goes into every REWILD pouch and bottle, and making sure you can know exactly where it came from.</p>
  <h2>What we believe</h2>
  <ul><li>Mushrooms are tools. Not miracles. Not shortcuts.</li><li>You should know exactly what's inside, clearly labelled.</li><li>Trust comes from transparency, not hype. That's why every lot is lab tested and <a href="/lab-results/">the numbers are public</a>.</li><li>Small daily choices compound.</li></ul>
</div></section>
<section class="section fringe story-trip"><div class="wrap split">
  <div><img class="cover portrait" src="/img/rewild-bear-cordyfuel-tincture.webp" alt="A bear at a summer festival with a bottle of Rewild Energy tincture in its teeth" width="960" height="1280" loading="lazy"></div>
  <div class="stack">
    <img src="/img/rewild-emblem-sunset-v2.webp" alt="" aria-hidden="true" width="96" height="99" loading="lazy" style="width:96px;height:auto">
    <p class="eyebrow">Return to your natural state</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,44px)">Rewild is an invitation to come back.</h2>
    <div class="stack-sm" style="gap:18px;font-size:18px;color:var(--text)">
      <p>It's not about perfection. It's not about living off-grid, or eating only wild plants and bathing in rivers.</p>
      <p>It's about getting outside more. Slowing down. Moving your body. Knowing what you put in it.</p>
      <p>Small choices, one at a time. The mushrooms are just one of them.</p>
    </div>
    <div class="row" style="margin-top:6px"><a class="btn btn-dark" href="/manifesto/">Read the manifesto</a><a class="btn btn-outline" href="/shop/">Shop</a></div>
    <p class="small muted" style="font-style:italic">*No bears were harmed taking this photo. Taken in Fernie, BC.</p>
  </div>
</div></section>
`,
};

/* ---------------- MANIFESTO ---------------- */
const manifesto = {
  path: '/manifesto/',
  title: 'The Rewild Manifesto | Return to Your Natural State | REWILD',
  description: 'Somewhere along the way, we forgot that we are part of nature. The Rewild Manifesto: simple, intentional choices and mushrooms as tools, not miracles.',
  jsonld: [crumbs([['Home', '/'], ['The Manifesto', '/manifesto/']])],
  body: `
<section class="page-hero dark hero-photo hero-valley"><div class="narrow stack-sm" style="gap:16px">
  <p class="eyebrow">The Rewild Manifesto</p>
  <h1 class="h1" style="font-size:clamp(36px,5vw,60px);color:#fff;line-height:1.05">Somewhere along the way, we forgot that we are part of nature.</h1>
</div></section>
<section class="section"><div class="narrow prose" style="font-size:20px;max-width:720px">
  <p>Not separate from it. Not above it. Part of it.</p>
  <p>We've built lives around convenience, speed, stimulation, and comfort. We spend our days under artificial light, staring at glowing screens, rushing from one thing to the next. We drink energy to wake up. We scroll to relax. We consume more information in a day than our ancestors did in a year.</p>
  <p>And yet many of us feel more exhausted, distracted, disconnected, and unfulfilled than ever.</p>
  <p><strong>Something doesn't add up.</strong></p>
  <p>Rewild isn't about rejecting modern life. It's about remembering what you've forgotten.</p>
  <p>It's about questioning the idea that newer is always better. That more is always better. That the answer to every problem comes in a package, an app, or a prescription.</p>
  <p>Sometimes the answer is simpler than that. Sometimes it's getting outside. Sometimes it's slowing down. Sometimes it's sleeping more, moving more, breathing deeper, or paying attention to what you're putting into your body. Sometimes it's reconnecting with the rhythms that humans have lived by for thousands of years.</p>
  <p>It's not about perfection. It's not about living off-grid. It's not about becoming some version of you who only eats wild plants and bathes in rivers.</p>
  <p>It's about becoming more intentional. More aware. More connected. More human.</p>
  <p>The mushrooms we offer are part of that. Not because they're magical. Not because they're a shortcut. And not because one product can fix everything.</p>
  <p><strong>They're tools.</strong> Simple, natural tools that have been used for generations and that still have a place in your life today.</p>
  <p>That's why we don't hide ingredients behind mystery blends. That's why we keep things simple. Because you should understand what you're taking, and choose what works for you.</p>
  <p>At the end of the day, Rewild isn't really about mushrooms.</p>
  <p>It's about returning to your natural state. The version of you beneath the noise. The version of you that knows how to think clearly, rest deeply, adapt, recover, create, and connect. The version of you that modern life keeps trying to pull away from.</p>
  <p>Rewild is simply an invitation to come back.</p>
  <p><strong>One choice at a time.</strong></p>
  <p style="font-style:italic;color:var(--muted)">Jade Stevens, founder</p>
</div></section>
<section class="section tight dark" id="song"><div class="narrow stack" style="max-width:820px;gap:18px">
  <p class="eyebrow">Listen</p>
  <h2 class="h2" style="font-size:clamp(28px,3.6vw,44px);color:#fff">The manifesto, as a song.</h2>
  <p>The words above, turned into an original REWILD song (made with AI music tool Suno). Five minutes. Best with headphones, or outside.</p>
  <button type="button" class="yt" data-yt="Em6-99gYb6c" aria-label="Play the REWILD Yourself song" style="margin-top:6px">
    <img src="https://i.ytimg.com/vi/Em6-99gYb6c/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
    <span class="yt-play" aria-hidden="true"></span>
  </button>
  <p style="margin-top:6px">Ready to come back to the wild? <a href="/rewild/" style="color:var(--accent);font-weight:700">Get the 5 forgotten habits, free</a>.</p>
</div></section>
<section class="section tight stone"><div class="narrow stack center" style="text-align:center">
  <h2 class="h3">Start with one choice.</h2>
  <div class="row" style="justify-content:center"><a class="btn btn-dark" href="/build-your-stack/">Build your stack</a><a class="btn btn-outline" href="/shop/">Shop</a></div>
</div></section>`,
};

/* ---------------- JOURNAL ---------------- */
const SOLSTICE_POSTS = POSTS.filter((p) => p.series === 'solstice');
const FIELD_NOTES = POSTS.filter((p) => !p.series);
// One day unlocks each morning at 7:30am PT (14:30 UTC), when its email sends. Gated in the browser, so no rebuild is needed.
const release = (p) => `${p.date}T14:30:00Z`;
const releaseScript = `<script>(function(){var n=Date.now();document.querySelectorAll('[data-release]').forEach(function(e){if(n<Date.parse(e.dataset.release)){if(e.dataset.lock==='hide'){e.remove()}else{e.classList.add('locked');e.removeAttribute('href');e.querySelectorAll('a').forEach(function(a){a.replaceWith(document.createTextNode(a.textContent))})}}});var g=document.querySelector('[data-gate]');if(g&&n<Date.parse(g.dataset.gate)){g.innerHTML=g.dataset.msg}})();</script>`;
const journalIndex = {
  path: '/journal/',
  title: 'Journal | Functional Mushrooms in Canada, Explained | REWILD',
  description: 'Plain-language guides to functional mushrooms in Canada: how to read a label, fruiting body vs mycelium, sourcing, testing and building your own stack.',
  jsonld: [crumbs([['Home', '/'], ['Journal', '/journal/']])],
  body: `
<section class="page-hero"><div class="wrap stack-sm" style="gap:16px">
  <p class="eyebrow">Functional mushroom journal</p>
  <h1 class="h1" style="font-size:clamp(40px,5vw,64px)">Field notes.</h1>
</div></section>
<section class="section tight stone"><div class="wrap">
  <div class="stack-sm" style="margin-bottom:28px;gap:12px;max-width:640px"><p class="eyebrow">The Solstice Series · December 13 to 21</p><h2 class="h2" style="font-size:clamp(30px,3.6vw,44px)">Nine days to the longest night.</h2><p class="lead">One short letter a day, ending on the winter solstice. One idea to sit with and ten minutes of writing. <a class="link" href="/${SOLSTICE_POSTS[0].slug}/">Start with Day 1</a>.</p></div>
  <div class="grid-3">${SOLSTICE_POSTS.map((p) => `<a class="post-card" data-release="${release(p)}" data-lock="hide" href="/${p.slug}/"><img src="${p.image}" alt="${esc(p.imageAlt)}" width="800" height="533" loading="lazy"><span class="eyebrow">Day ${p.day} of 9 · ${esc(p.theme)}</span><h3 class="h3" style="font-size:22px;line-height:1.15">${esc(p.title.replace(/^Solstice Day \d+: /, ''))}</h3><span class="link small">Read</span></a>`).join('')}</div>
</div></section>${releaseScript}
<section hidden><div>
</div></section>
<section class="section tight"><div class="wrap grid-3">
  ${FIELD_NOTES.map((p) => `<a class="post-card" href="/${p.slug}/"><img src="${p.image}" alt="${esc(p.imageAlt)}" width="800" height="533" loading="lazy"><span class="eyebrow">${new Date(p.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })} · ${p.readMins} min read</span><h2 class="h3" style="font-size:22px;line-height:1.15">${esc(p.title)}</h2><p class="muted" style="font-size:16px">${esc(p.description)}</p><span class="link small">Read</span></a>`).join('')}
</div></section>
${signupBanner('journal')}`,
};

function seriesNav(post) {
  const prev = SOLSTICE_POSTS[post.day - 2], next = SOLSTICE_POSTS[post.day];
  const short = (p) => esc(p.title.replace(/^Solstice Day \d+: /, ''));
  return `<nav class="series-nav" aria-label="The Solstice Series">
  <div class="row" style="justify-content:space-between;gap:16px;margin:40px 0 24px">${prev ? `<a class="link" href="/${prev.slug}/">&larr; Day ${prev.day}: ${short(prev)}</a>` : '<span></span>'}${next ? `<a class="link" data-release="${release(next)}" data-lock="hide" href="/${next.slug}/">Day ${next.day}: ${short(next)} &rarr;</a>` : ''}</div>
  <p class="eyebrow">The Solstice Series</p>
  <ol class="small" style="margin-top:8px">${SOLSTICE_POSTS.map((p) => `<li>${p.day === post.day ? `<strong>${short(p)}</strong>` : `<span data-release="${release(p)}"><a href="/${p.slug}/">${short(p)}</a></span>`}</li>`).join('')}</ol>
</nav>${releaseScript}`;
}

function postPage(post) {
  return {
    path: `/${post.slug}/`,
    title: post.seoTitle,
    description: post.description,
    ogType: 'article',
    ogTitle: post.title,
    jsonld: [
      crumbs([['Home', '/'], ['Journal', '/journal/'], [post.title, `/${post.slug}/`]]),
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.modified,
        author: { '@type': 'Person', name: 'Jade Stevens' },
        publisher: { '@id': SITE.url + '/#org' },
        mainEntityOfPage: abs(`/${post.slug}/`),
        image: SITE.url + (post.schemaImage || post.image.replace('.webp', '.jpg')),
      },
    ],
    body: `
<article>
<section class="page-hero"><div class="narrow stack-sm" style="gap:16px">
  <nav class="breadcrumb" aria-label="Breadcrumb" style="margin:0"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/journal/">Journal</a></nav>
  <h1 class="h1" style="font-size:clamp(32px,4.2vw,52px);line-height:1.08">${esc(post.title)}</h1>
  <p class="muted small">By Jade Stevens · ${new Date(post.date + 'T12:00:00').toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })} · ${post.readMins} min read</p>
</div></section>
<section class="section tight" style="padding-bottom:0"><div class="narrow"><img class="cover wide" src="${post.image}" alt="${esc(post.imageAlt)}" width="1200" height="800"></div></section>
<section class="section tight"><div class="narrow"><div class="prose"${post.series === 'solstice' ? ` data-gate="${release(post)}" data-msg="${esc(`<p><strong>Day ${post.day} opens ${new Date(post.date + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })} at 7:30am PT.</strong></p><p>It lands in the inbox of every Rewilder first. Join below and you'll get it in the morning.</p>`)}"` : ''}>${post.body}</div>${post.series === 'solstice' ? seriesNav(post) : ''}</div></section>
${post.series === 'solstice' ? signupBanner('solstice') : ''}
</article>
<section class="section tight stone"><div class="wrap">
  <div class="stack-sm" style="margin-bottom:32px;gap:12px"><p class="eyebrow">Explore Rewild Mushrooms</p><h2 class="h3">Canadian-grown. Full spectrum. Third-party tested.</h2><p class="small muted">Not sure which one fits? <a class="link" href="/build-your-stack/">Build your stack</a>. About a minute.</p></div>
  <div class="grid-4">${powders.map((p) => productCard(p)).join('')}</div>
</div></section>`,
  };
}

/* ---------------- HELP & LEGAL ---------------- */
const simple = (path, title, description, h1, html, extra = {}) => ({
  path, title, description,
  jsonld: [crumbs([['Home', '/'], [h1, path]])],
  body: `<section class="page-hero"><div class="narrow"><h1 class="h1" style="font-size:clamp(36px,4.6vw,56px)">${esc(h1)}</h1></div></section><section class="section tight"><div class="narrow"><div class="prose">${html}</div></div></section>`,
  ...extra,
});

// Find Your Mushroom (/find-your-mushroom/): Jade's chosen exception to the no-body-claims rule (2026-11-05).
// Adapted from her Forest Science Mushroom Matchmaker. Claims stay on THIS page only; keep them out of heroes, menus copy and emails.
const FY = {
  energy: ['/shop/cordyceps-militaris-powder/', 'Rewild Energy (Cordyceps, powered by CordyFuel™)'],
  tincture: ['/shop/cordyceps-tincture/', 'Energy Tincture'],
  clarity: ['/shop/lions-mane-powder/', "Rewild Clarity (Lion's Mane)"],
  strength: ['/shop/chaga-powder/', 'Rewild Strength (Chaga)'],
  peace: ['/shop/reishi-powder/', 'Rewild Peace (Reishi)'],
};
const FINDER = [
  ['⚡', 'Energy & Performance Support', 'your stamina is low, you\'re running on fumes, or you want more from your body and mind.', ['energy', 'tincture', 'clarity'], 'steady energy, endurance and a clear head, without the jitters or the mid-afternoon crash.'],
  ['🧠', 'Stress & Nervous System Support', 'you\'re overwhelmed, anxious or mentally worn out.', ['peace', 'clarity', 'energy'], 'a calmer nervous system, better focus and more resilience when life gets loud.'],
  ['🌿', 'Digestive & Gut Support', 'you deal with bloating, an unsettled gut, or digestion that\'s off.', ['strength', 'peace'], 'a happier gut, easier digestion and support for the immune system that lives there.'],
  ['🛡️', 'Immune Defense Support', 'you catch everything going around, or busy seasons knock you down.', ['strength', 'peace'], 'an immune system that\'s ready when it counts.'],
  ['🌙', 'Sleep & Recovery Support', 'you struggle to fall asleep or stay asleep.', ['peace', 'clarity'], 'deeper sleep, better overnight recovery and an easier wind-down at the end of the day.'],
  ['❤️', 'Cardiovascular & Circulation Support', 'you want more endurance, better circulation and a strong heart for the long haul.', ['energy', 'peace'], 'better oxygen use, healthy circulation and cardiovascular support.'],
  ['⚖️', 'Metabolic Balance Support', 'you\'re dealing with inflammation or blood sugar swings, or just feel "off."', ['energy', 'clarity'], 'steadier metabolism and whole-body balance.'],
  ['🔄', 'Detox & Cellular Renewal', 'you\'re burnt out, carrying a heavy load or slow to bounce back.', ['strength', 'energy'], 'antioxidant protection, cellular repair and recovery support.'],
  ['✨', 'Skin, Hair & Longevity Support', 'you want to glow, repair and age well.', ['peace', 'strength', 'energy'], 'skin support through antioxidants and healthy cells.'],
];
const finderItems = FINDER.map(([icon, title, who, picks, look]) => `<details class="faq finder-item"><summary><span aria-hidden="true">${icon}</span> ${esc(title)}</summary><div class="answer">
<p><strong>Good for you if:</strong> ${esc(who)}</p>
<p><strong>Start with:</strong></p>
<ol>${picks.map((k) => `<li><a class="link" href="${FY[k][0]}">${esc(FY[k][1])}</a></li>`).join('')}</ol>
<p><strong>What people look for:</strong> ${esc(look)}</p>
</div></details>`).join('');
const finder = simple('/find-your-mushroom/', 'Find Your Mushroom | Mushroom Matchmaker | REWILD', 'Find the REWILD functional mushroom that fits what you need right now: energy, stress, gut, immune, sleep and more. Organic, full-spectrum mushrooms grown in BC.', 'Find your mushroom.', `
<p class="lead">Organic, full-spectrum functional mushrooms grown in BC: fruiting body and mycelium, the whole organism.</p>
<p>Find the mushrooms that fit what you need right now. Questions? <a class="link" href="/contact/">Ask us</a>. If mushrooms aren't the right fit for you, we'll tell you straight.</p>
<h2>How it works</h2>
<ol><li>Pick the need that fits you best right now.</li><li>Start with the first mushroom listed. Each list runs in the order we'd start with.</li><li>Add a second, or rotate as your needs change.</li></ol>
<div style="margin-top:28px">${finderItems}</div>
<h2>Not sure where to start?</h2>
<div class="row" style="margin-top:8px"><a class="btn btn-yellow" href="/build-your-stack/">Take the 60-second quiz</a><a class="btn btn-outline" href="/shop/">Shop all mushrooms</a></div>
<p style="margin-top:22px"><strong>100% Risk-Free Guarantee:</strong> full refund within 14 days, no questions asked. <a class="link" href="/shipping/#guarantee">Details</a>.</p>
<p class="small muted" style="margin-top:28px">This page shares how people traditionally use functional mushrooms and what they look for. It's general education, not medical advice, and these statements have not been evaluated by Health Canada. REWILD mushroom powders are sold as foods. If you're pregnant, nursing or taking medication, talk to your healthcare practitioner first.</p>
`);

finder.body = finder.body.replace('<section class="page-hero">', '<section class="page-hero dark hero-photo hero-finder">');
const shipping = simple('/shipping/', 'Shipping & Returns | Free Shipping in Canada Over $175 | REWILD', 'REWILD ships across Canada ($20 flat rate, free over $175) and to the US with duties quoted per order. Every order has a 14-day, 100% risk-free guarantee.', 'Shipping & Returns', `
<h2>Canada</h2>
<ul><li><strong>$20 flat rate</strong> on orders under $175.</li><li><strong>Free shipping</strong> on orders of $175 or more (before discounts).</li><li>Orders ship within 1 to 3 business days with tracking. Most arrive in 2 to 7 business days.</li></ul>
<h2>United States</h2>
<p>Yes, we ship to the US. Every US parcel now goes through customs, so shipping and duties depend on what's in your order. Here's how it works:</p>
<ol><li>Place your order. You pay for the products only.</li><li>We declare your parcel with customs and work out the exact shipping and duties.</li><li>We email you a quote with a secure link to pay it online, usually within 1 business day.</li><li>As soon as it's paid, your order ships. Most US orders arrive in 5 to 12 business days.</li></ol>
<p>If the quote doesn't work for you, just reply and we'll cancel and fully refund your order.</p>
<h2 id="guarantee">Returns: our 100% Risk-Free Guarantee</h2>
<p>Try it. If you don't love it, email us at <a href="mailto:${SITE.email}">${SITE.email}</a> within 14 days of delivery and we'll give you a full refund. No questions asked, and no need to send anything back.</p>
<p>If your order arrives damaged, or we sent the wrong thing, email us a photo within 14 days and we'll replace it or refund it, whichever you prefer.</p>
<h2>Questions?</h2>
<p><a href="/contact/">Contact us</a>. A real person answers.</p>`);

const FAQS = [
  ['Where are your mushrooms grown?', 'In British Columbia, Canada, on certified organic sorghum, from DNA-verified strains.'],
  ['Who grows your mushrooms?', 'REWILD is not the grower. Our mushrooms are grown by <a href="https://nucelium.com" rel="noopener" target="_blank">NuCelium</a>, a certified organic cultivator in British Columbia and the maker of CordyFuel™. We choose the products, brand them, pack them and share the lab results for every lot.'],
  ['What does full spectrum mean?', 'Our powders contain the whole organism: fruiting body and mycelium together. <a href="/fruiting-body-vs-mycelium-whats-the-difference-in-functional-mushroom-products/">Read the full explainer</a>.'],
  ['How do I take the powder?', 'Our labels suggest ½ teaspoon a day in a smoothie, elixir, soup, tea, coffee, or hot water and honey. Tip for warm drinks: add a little coconut oil or butter and blend it. The fat helps the powder mix in smooth, so your drink doesn\'t get muddy.'],
  ['How do I use the tincture?', 'Drink it straight or add it to a drink. Each 100 ml bottle holds 5 to 10 servings.'],
  ['Are your products tested?', 'Yes. Every lot is tested for species identity, potency (polysaccharides, beta-glucans, and cordycepin for CordyFuel™), a seven-test microbial panel, gluten and water activity. See the numbers on our <a href="/lab-results/">lab results</a> page.'],
  ['Can I see the lab report?', 'Yes. Full certificates of analysis are sent on request. <a href="/lab-results/#request">Request one here</a> and we\u2019ll email it, usually within one business day.'],
  ['How much is shipping?', `$20 flat rate in Canada, free on orders of $175 or more. US shipping and duties are quoted per order by email after you check out.`],
  ['Can I pick up locally?', 'Yes. Local to Nelson or the Slocan Valley? <a href="/contact/">Message us</a> to arrange free pickup.'],
  ['Do you ship to the United States?', 'Yes. Choose United States in your cart. After you order, we email a quote for shipping and duties that you can pay online before it ships.'],
  ['What if I don\u2019t like it?', `Every order comes with our 100% Risk-Free Guarantee. ${GUARANTEE_TEXT} <a href="/shipping/#guarantee">How it works</a>.`],
  ['Do you have a referral program?', 'Yes. Give $20, get $20. Every customer gets a friend code: your friend gets $20 off their first order of $75 or more, and you get $20 off your next order once theirs is in. <a href="/refer/">Get your friend code</a>.'],
  ['I have a promo code. Where do I enter it?', 'Open your cart and type it in the promo code box, then tap Apply. You will see the discount before you check out.'],
  ['Can I use a promo code with bundle or stock-up savings?', 'Codes don\u2019t combine with the All Four Set price or the 10% stock-up saving. You never have to work it out: your cart checks both and always applies whichever saves you more, and tells you which one it used. The tincture add-on and the free tincture on orders of $200+ still apply either way.'],
  ['Is CordyFuel™ caffeinated?', 'No. CordyFuel™ is pure Cordyceps militaris with no caffeine or stimulants added.'],
  ['Is this medical advice?', 'No. Our products are foods and are not intended to diagnose, treat, cure or prevent any disease. Talk to your healthcare practitioner before use if you are pregnant, nursing or taking medication.'],
];
const faq = {
  ...simple('/faq/', 'FAQ | Mushroom Powder Questions Answered | REWILD', 'Answers about REWILD mushroom powders: where they are grown, full spectrum, how to take them, testing, shipping to Canada and the US, and promo codes.', 'Mushroom powder questions, answered', faqHtml(FAQS)),
};
faq.jsonld.push(faqLd(FAQS));

const contact = simple('/contact/', 'Contact REWILD Mushrooms | Slocan Valley, BC', 'Questions about our mushrooms, an order or wholesale? Contact REWILD Mushrooms in the Slocan Valley, BC. A real person answers.', 'Contact us', `
<p>Questions about an order, our mushrooms or wholesale? Send a note and a real person will get back to you, usually within a day or two.</p>
<p>Email: <a href="mailto:${SITE.email}">${SITE.email}</a></p>
<form name="contact" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="company" class="stack" style="margin-top:28px;gap:16px">
  <input type="hidden" name="form-name" value="contact">
  <p class="hp"><label>Leave this empty <input name="company"></label></p>
  <div class="field"><label for="c-name">Name</label><input id="c-name" name="name" type="text" autocomplete="name" required></div>
  <div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
  <div class="field"><label for="c-subject">Subject</label><input id="c-subject" name="subject" type="text"></div>
  <div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required></textarea></div>
  <div class="field"><label for="c-heard">How did you hear about us? <span class="muted" style="font-weight:400">(optional)</span></label><select id="c-heard" name="heard_about">
    <option value="">Choose one</option>
    <option>Instagram</option>
    <option>Facebook</option>
    <option>Google or another search</option>
    <option>A friend or family member</option>
    <option>Jade, Pete or Sean</option>
    <option>Spirit Plant Medicine Conference</option>
    <option>A market, festival or event</option>
    <option>A podcast, article or video</option>
    <option>Other</option>
  </select></div>
  <div class="field" id="c-heard-detail-wrap"><label for="c-heard-detail">Who or where? <span class="muted" style="font-weight:400">(a name, event, account or link)</span></label><input id="c-heard-detail" name="heard_about_detail" type="text" maxlength="120"></div>
  <button type="submit" class="btn btn-dark" style="align-self:flex-start">Send</button>
</form>`, { scripts: `<script>(function(){var s=new URLSearchParams(location.search).get('subject');if(s){document.getElementById('c-subject').value=s;}var h=document.getElementById('c-heard'),w=document.getElementById('c-heard-detail-wrap'),ask=['A friend or family member','Jade, Pete or Sean','A market, festival or event','A podcast, article or video','Other'];function t(){w.hidden=ask.indexOf(h.value)<0;}h.addEventListener('change',t);t();})();</script>` });

const contactThanks = { ...simple('/contact/thanks/', 'Message sent | REWILD', 'Thanks for reaching out.', 'Thank you', '<p>Your message is on its way. We\'ll be in touch soon.</p><p><a class="btn btn-outline" href="/shop/">Back to the shop</a></p>'), noindex: true };

const privacy = simple('/privacy/', 'Privacy Policy | REWILD Mushrooms', 'How REWILD Mushrooms collects, uses and protects your personal information.', 'Privacy Policy', `
<p><em>Last updated: October 2026</em></p>
<p>REWILD Mushrooms ("we") respects your privacy and handles personal information in line with Canada's Personal Information Protection and Electronic Documents Act (PIPEDA).</p>
<h2>What we collect</h2>
<ul><li><strong>Orders:</strong> your name, email, phone, shipping and billing address, and what you bought. Payments are processed by Square. We never see or store your full card number.</li><li><strong>Email list:</strong> your email address if you join the Rewilders, through MailerLite. You can unsubscribe any time from any email.</li><li><strong>Contact form:</strong> what you send us, through Netlify Forms.</li><li><strong>Your cart:</strong> stored in your own browser (local storage) so it is still there when you come back. It is not sent to us until you check out.</li><li><strong>Site visits:</strong> Google Analytics counts visits, pages viewed and where visitors come from, using cookies. We see totals, not who you are. You can block it with your browser settings or Google's opt-out add-on.</li></ul>
<h2>How we use it</h2>
<p>To fulfil and ship your order, answer your questions, send emails you signed up for, and meet our legal and accounting obligations. We do not sell your information.</p>
<h2>Who we share it with</h2>
<p>Only the services we need to run the shop: Square (payments), MailerLite (email), Netlify (website hosting, forms and order records), Google Analytics (visit statistics), and shipping carriers (to deliver your order). These providers may store data outside Canada, including in the United States.</p>
<h2>Your choices</h2>
<p>You can ask to see, correct or delete your personal information by emailing <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>`);

const terms = simple('/terms/', 'Terms of Service | REWILD Mushrooms', 'Terms of service for purchases from REWILD Mushrooms.', 'Terms of Service', `
<p><em>Last updated: October 2026</em></p>
<h2>Products</h2>
<p>Our mushroom powders and tinctures are sold as foods. Information on this site is for general education and is not medical advice. Speak with a healthcare practitioner before use if you are pregnant, nursing or taking medication.</p>
<h2>Pricing and payment</h2>
<p>Prices are in Canadian dollars. Payment is taken securely by Square when you place your order. We may correct pricing errors and cancel affected orders with a full refund.</p>
<h2>Promo codes</h2>
<p>One promo code per order. Codes have no cash value, may expire, and may be limited in number of uses.</p>
<h2>Shipping and returns</h2>
<p>Every order comes with our 100% Risk-Free Guarantee: if you don't love it, email us within 14 days of delivery for a full refund, no questions asked. Details are on our <a href="/shipping/">Shipping &amp; Returns</a> page.</p>
<h2>Trademarks</h2>
<p>CordyFuel™ is a trademark of <a href="https://nucelium.com" rel="noopener" target="_blank">NuCelium</a>, used with permission. REWILD's mushrooms are grown by NuCelium in British Columbia. REWILD and the REWILD emblem belong to REWILD Mushrooms.</p>
<h2>Governing law</h2>
<p>These terms are governed by the laws of British Columbia and the federal laws of Canada that apply there.</p>`);


/* ---------------- LEARN: MUSHROOM GUIDES ---------------- */
const guideImg = (g, cls = 'cover sq', lazy = false) => g.image
  ? `<img class="${cls}" src="${g.image}" alt="${esc(g.alt)}" width="640" height="640"${lazy ? ' loading="lazy"' : ''}>`
  : `<div class="img-placeholder ${cls}" role="img" aria-label="${esc(g.alt)}"><span>${esc(g.name)}<br><small>Photo coming soon</small></span></div>`;

const learnIndex = {
  path: '/learn/',
  title: 'Learn About Functional Mushrooms | Guides and Journal | REWILD',
  description: "Plain-language guides to Cordyceps, Lion's Mane, Reishi and Chaga: what they are, where they grow, their history, and how ours are grown and tested.",
  jsonld: [crumbs([['Home', '/'], ['Learn', '/learn/']])],
  body: `
<section class="page-hero"><div class="wrap stack-sm" style="gap:16px">
  <p class="eyebrow">Functional mushroom guides</p>
  <h1 class="h1" style="font-size:clamp(40px,5vw,64px)">Know your mushrooms.</h1>
  <p class="lead" style="max-width:640px">What each one is, where it grows, where it comes from, and exactly how ours are grown and tested.</p>
</div></section>
<section class="section tight"><div class="wrap grid-4 learn-grid">
  ${GUIDES.map((g) => `<a class="post-card" href="/learn/${g.slug}/">${guideImg(g, 'cover sq', true)}<span class="eyebrow">Mushroom guide</span><h2 class="h3" style="font-size:24px;line-height:1.15">${esc(g.name)}</h2><p class="latin" style="margin-top:-6px">${esc(g.latin)}</p><p class="muted" style="font-size:16px">${esc(g.intro)}</p><span class="link small">Read the guide</span></a>`).join('')}
</div></section>
<section class="section stone"><div class="wrap split">
  <div class="stack">
    <p class="eyebrow">Journal</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,44px)">Field notes.</h2>
    <p class="lead">Guides to reading labels, fruiting body vs mycelium, testing and building your own stack.</p>
    <div><a class="btn btn-dark" href="/journal/">Read the journal</a></div>
  </div>
  <div class="stack-sm">${FIELD_NOTES.map((p) => `<a class="link" style="display:block;padding:14px 0;border-bottom:1px solid var(--line);text-decoration:none;font-weight:600" href="/${p.slug}/">${esc(p.title)}</a>`).join('')}</div>
</div></section>
${signupBanner('learn')}`,
};

function guidePage(g) {
  const prod = PRODUCT_BY_ID[g.productId];
  const lab = LAB.find((l) => l.id === g.productId);
  const others = GUIDES.filter((x) => x.slug !== g.slug);
  const tbl = (rows) => `<table class="lab-table"><tbody>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
  return {
    path: `/learn/${g.slug}/`,
    title: g.seoTitle,
    description: g.description,
    ogType: 'article',
    image: g.image ? g.image.replace('.webp', '.jpg') : undefined,
    jsonld: [
      crumbs([['Home', '/'], ['Learn', '/learn/'], [g.name, `/learn/${g.slug}/`]]),
      { '@context': 'https://schema.org', '@type': 'Article', headline: `${g.name} (${g.latin})`, description: g.description, author: { '@id': SITE.url + '/#org' }, publisher: { '@id': SITE.url + '/#org' }, mainEntityOfPage: abs(`/learn/${g.slug}/`), ...(g.image ? { image: abs(g.image.replace('.webp', '.jpg')) } : {}) },
    ],
    body: `
<section class="page-hero"><div class="wrap split">
  <div class="stack-sm" style="gap:16px">
    <p class="eyebrow"><a href="/learn/" style="text-decoration:none">Learn</a> · Mushroom guide</p>
    <h1 class="h1" style="font-size:clamp(44px,6vw,76px)">${esc(g.name)}<span class="h1-sub">${esc(g.h1sub)}</span></h1>
    <p class="latin" style="font-size:20px">${esc(g.latin)}</p>
    <p class="lead">${esc(g.intro)}</p>
    <p class="small muted">${esc(g.aka)}</p>
    <div class="row"><a class="btn btn-dark" href="/shop/${prod.slug}/">Shop ${esc(prod.name)}</a><a class="btn btn-outline" href="/lab-results/">See lab results</a></div>
  </div>
  <div>${guideImg(g)}</div>
</div></section>
<section class="section"><div class="narrow prose" style="max-width:760px">
  ${g.sections.map(([h, ps]) => `<h2>${esc(h)}</h2>${ps.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('')}
  <h2>How ours is grown</h2>
  <dl class="spec">${GROWN.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
</div></section>
<section class="section stone"><div class="wrap grid-3">
  <div class="stack-sm">
    <h2 class="h3">What every lot is tested for</h2>
    <p class="muted small">Release standards every lot has to meet before it ships.</p>
    ${tbl(g.compounds)}
    ${lab ? `<p class="small">Latest lot (${esc(lab.lot)}): ${lab.results.slice(0, 2).map((r) => `${esc(r[0].replace(/ \(.*\)/, ''))} ${esc(r[2])}`).join(', ')}. <a class="link" href="/lab-results/">Full results</a></p>` : ''}
  </div>
  <div class="stack-sm">
    <h2 class="h3">Clean by design</h2>
    <ul class="checklist">${CLEAN.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    <p class="small muted">${esc(MICRO)} No pesticides are used during production.</p>
  </div>
  <div class="stack-sm">
    ${g.heavy ? `<h2 class="h3">Heavy metals</h2><p class="muted small">Every lot must test under these limits.</p>${tbl(HEAVY)}` : `<h2 class="h3">Purity</h2><p class="muted small">Every lot is DNA verified, tested for gluten and water activity, and screened for microbes before release.</p>`}
  </div>
</div></section>
<section class="section"><div class="wrap split">
  <div class="stack">
    <p class="eyebrow">Taste and use</p>
    <h2 class="h2" style="font-size:clamp(30px,3.6vw,44px)">What it's like.</h2>
    <dl class="spec"><dt>Colour</dt><dd>${esc(g.sensory.colour)}</dd><dt>Aroma</dt><dd>${esc(g.sensory.aroma)}</dd><dt>Flavour</dt><dd>${esc(g.sensory.flavour)}</dd></dl>
    <p>${esc(g.tips)}</p>
  </div>
  <div style="max-width:420px">${productCard(prod)}</div>
</div></section>
<section class="section stone"><div class="narrow prose" style="max-width:760px">
  <h2 style="margin-top:0">Go deeper</h2>
  <p>If you want to fall all the way down the rabbit hole, start with mycologist Paul Stamets. His book <em>Mycelium Running</em> and the 2019 documentary <em>Fantastic Fungi</em> are two of the best introductions to how fungi shape the living world, from forest soil to the food on your plate.</p>
  <p>Not sure which one fits your day? <a href="/build-your-stack/">Build your stack</a>. It takes about a minute.</p>
  <p>Or keep reading here: ${others.map((o) => `<a href="/learn/${o.slug}/">${esc(o.name)}</a>`).join(', ')}, or the <a href="/journal/">journal</a>.</p>
  <p class="small muted">This guide is for education only and is not medical advice.</p>
</div></section>
${signupBanner('guide-' + g.slug)}`,
  };
}

/* ---------------- ORDER CONFIRMED / 404 ---------------- */
const confirmed = {
  path: '/order-confirmed/',
  title: 'Order confirmed | REWILD',
  description: 'Thank you for your order.',
  noindex: true,
  body: `
<section class="section"><div class="narrow stack center" style="text-align:center">
  <img src="/img/emblem-dark-sm.webp" alt="" aria-hidden="true" width="84" height="84">
  <p class="eyebrow">Order confirmed</p>
  <h1 class="h1" style="font-size:clamp(36px,5vw,60px)" id="oc-title">Welcome, Rewilder.</h1>
  <div id="oc-details" class="lead">Your order is in. A receipt is on its way to your inbox.</div>
  <p class="muted">Canadian orders ship within 1 to 3 business days.</p>
  <div class="row" style="justify-content:center"><a class="btn btn-dark" href="/journal/">Read the journal</a><a class="btn btn-outline" href="/shop/">Back to the shop</a></div>
  <div class="refer-card" id="oc-refer" hidden style="text-align:left;margin-top:28px">
    <p class="eyebrow">Give $20. Get $20.</p>
    <p style="margin:0 0 10px">Know someone who'd love this too? Your friend code <b id="oc-ref-code"></b> gives them $20 off their first order of $75 or more. When their order is in, we send you $20 off your next one.</p>
    <a class="btn btn-outline" id="oc-ref-link" href="/refer/">Share my code</a>
  </div>
</div></section>`,
  scripts: `<script>
(function(){
  function clear(){ if(window.RewildCart){window.RewildCart.clear();} else { try{localStorage.removeItem('rewild_cart_v1')}catch(e){} } }
  window.addEventListener('DOMContentLoaded', clear);
  var qs=new URLSearchParams(location.search), id=qs.get('orderId')||qs.get('order_id');
  if(!id){ try{ id=localStorage.getItem('rewild_last_order'); }catch(e){} }
  if(!id) return;
  try{ localStorage.removeItem('rewild_last_order'); }catch(e){}
  fetch('/api/order?order_id='+encodeURIComponent(id)).then(function(r){return r.ok?r.json():null}).then(function(o){
    if(!o) return;
    if(o.firstName) document.getElementById('oc-title').textContent='Thank you, '+o.firstName+'.';
    var items=(o.items||[]).map(function(i){return i.qty+' × '+i.name}).join(', ');
    var el=document.getElementById('oc-details');
    el.textContent='Order '+o.orderRef+': '+items+'. Total $'+(o.total/100).toFixed(2)+' CAD. A receipt is on its way to your inbox.';
    if(o.referral&&o.referral.code){document.getElementById('oc-ref-code').textContent=o.referral.code;document.getElementById('oc-ref-link').href='/refer/?c='+encodeURIComponent(o.referral.code);document.getElementById('oc-refer').hidden=false;}
    if(window.gtag){ var k='rewild_ga_'+o.orderId, seen=false; try{seen=!!localStorage.getItem(k);localStorage.setItem(k,'1');}catch(e){}
      if(!seen) window.gtag('event','purchase',{transaction_id:o.orderId,currency:'CAD',value:o.total/100,shipping:(o.shipping||0)/100,coupon:o.code||undefined,
        items:(o.items||[]).map(function(i){return {item_id:i.id||i.name,item_name:i.name,price:i.price/100,quantity:i.qty}})}); }
  }).catch(function(){});
})();
</script>`,
};

const notFound = {
  path: '/404.html',
  file: '404.html',
  title: 'Page not found | REWILD',
  description: 'This page wandered off into the forest.',
  noindex: true,
  body: `<section class="section"><div class="narrow stack center" style="text-align:center"><p class="eyebrow">404</p><h1 class="h1" style="font-size:clamp(36px,5vw,60px)">This page went back to nature.</h1><p class="lead">Let's get you somewhere useful.</p><div class="row" style="justify-content:center"><a class="btn btn-dark" href="/shop/">Shop</a><a class="btn btn-outline" href="/build-your-stack/">Build your stack</a><a class="btn btn-outline" href="/">Home</a></div></div></section>`,
};

// Every indexable page gets structured data. Pages that don't define their own get a
// breadcrumb plus a WebPage entry (name, description, publisher), so new pages are covered too.
const withLd = (page) => {
  if (page.noindex || page.file || (page.jsonld && page.jsonld.length)) return page;
  const name = page.title.split(' | ')[0];
  return {
    ...page,
    jsonld: [
      ...(page.path === '/' ? [] : [crumbs([['Home', '/'], [name, page.path]])]),
      { '@context': 'https://schema.org', '@type': 'WebPage', name, description: page.description, url: abs(page.path), isPartOf: { '@id': SITE.url + '/#website' }, publisher: { '@id': SITE.url + '/#org' }, inLanguage: 'en-CA' },
    ],
  };
};

export const PAGES = [
  home,
  rewildPage,
  cordyfuelPage,
  shop,
  ...SELLABLE.map(productPage),
  ...BUNDLES.map(bundlePage),
  quiz,
  finder,
  lab,
  story,
  manifesto,
  learnIndex,
  ...GUIDES.map(guidePage),
  journalIndex,
  ...POSTS.map(postPage),
  resources,
  shipping,
  faq,
  contact,
  contactThanks,
  privacy,
  terms,
  confirmed,
  subscribeCheckoutPage,
  fieldGuide,
  ...DRAFT_PAGES,
  referPage,
  reviewPage,
  launchPage,
  bfPage,
  spmcPage,
  crewPage,
  notFound,
].map(withLd);
