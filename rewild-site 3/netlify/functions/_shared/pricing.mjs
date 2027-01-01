// One pricing engine for the cart (browser) and checkout (server), so the customer always sees what Square charges.
// build.mjs copies this file to /js/pricing.js for the browser, so keep it free of imports and Node APIs.
//
// Offers (amounts in cents, CAD):
//   Bundles: priced in the catalog (Duo, All Four set). Their "list value" is the sum of what's inside.
//   Stock up: 2+ single powder bags (any mix) = 10% off those bags.
//   Best deal wins, item by item: each item gets its offer price or the code price, whichever is lower. Never both.
//     offer price = bundle price, or the bag price less stock up     code price = code % off the item's full list value
//   Bundles (Duo, All Four) are already discounted: a % code only touches them if it is MORE than 20%, and then it
//   replaces the bundle price (25% code = 25% off the full value), it never stacks on it. Dollar-off codes skip bundles.
//   Tincture add-on (checkout tick box): one tincture at 15% off, only if no tincture is in the cart. Always applies.
//   Free tincture: when what they pay for products (after discounts, before shipping/tax) reaches $200.

export const OFFERS = {
  stockUp: { ids: ['energy', 'clarity', 'strength', 'peace'], minBags: 2, percent: 10, name: 'Stock up 10%' },
  addon: { id: 'tincture', percent: 15 },
  freeGift: { id: 'tincture', over: 20000, name: 'Free gift: Rewild Energy Tincture' },
  bundles: { duo: { energy: 1, tincture: 1 }, all4: { energy: 1, clarity: 1, strength: 1, peace: 1 } },
};

export const BUNDLE_CODE_OVER = 20; // a % code must beat this to touch a bundle

// Flash sales. While one is on, every product (bundles too) is that % off its full value, and nothing else applies:
// no codes, no stock-up, no add-on, no free gift. Free shipping counts what they actually pay. At most maxEach of each
// product per order (bundles count their parts). stockEach units of each product are sold at the sale price; the
// checkout checks what is left. Times are UTC. earlyStart: people with the early-access link can buy from then.
export const SALES = [
  { id: 'launch40', label: 'Launch party', page: '/launch-party/', dates: 'Oct 17 &amp; 18', name: 'Launch party 33% off', percent: 33, tier: { at: 33300, percent: 40 }, earlyStart: '2026-10-17T03:00:00Z', start: '2026-10-17T16:00:00Z', end: '2026-10-19T16:00:00Z', maxEach: 3, stockEach: 40,
    ids: ['energy', 'clarity', 'strength', 'peace', 'tincture'] },
  // Black Friday (Jade, Oct 19): 25% off everything, 40% off orders of $500+ at regular prices. No limits.
  // Early access Thu Nov 26, 8pm PT; everyone Fri Nov 27, 12am PT; ends Mon Nov 30, 11:59pm PT (BC is UTC-7 year round now).
  { id: 'bf25', label: 'Black Friday', page: '/black-friday/', dates: 'Nov 27 to 30', name: 'Black Friday 25% off', percent: 25, tier: { at: 50000, percent: 40 }, earlyStart: '2026-11-27T03:00:00Z', start: '2026-11-27T07:00:00Z', end: '2026-12-01T06:59:00Z', maxEach: 99, stockEach: 100000,
    ids: ['energy', 'clarity', 'strength', 'peace', 'tincture'] },
];
// The sale that matters right now (live, or early access, or the next one coming up). phase: 'soon' | 'early' | 'live'
export function saleNow(now = Date.now(), early = false) {
  for (const s of SALES) {
    const es = Date.parse(s.earlyStart || s.start), st = Date.parse(s.start), en = Date.parse(s.end);
    if (now >= en) continue;
    if (now >= st) return { ...s, phase: 'live' };
    if (now >= es) return { ...s, phase: early ? 'live' : 'early' };
    return { ...s, phase: 'soon' };
  }
  return null;
}
// The sale to price with: only when it is live for this shopper.
export const activeSale = (now = Date.now(), early = false) => { const s = saleNow(now, early); return s && s.phase === 'live' ? s : null; };
// Units of each product in a cart (bundles opened up).
export function cartUnits(items) {
  const out = {};
  for (const it of items || []) {
    const qty = Math.floor(Number(it.qty)) || 0;
    const parts = OFFERS.bundles[it.id] || { [it.id]: 1 };
    for (const [k, n] of Object.entries(parts)) out[k] = (out[k] || 0) + n * qty;
  }
  return out;
}

/* Solstice daily deals (Jade, Dec 2026). Each switches on by itself at 7:30am PT (14:30 UTC) for 24h. Best deal wins against stock up and codes, never stacked. banner = top bar text (sale.js). */ const DEALS = [{ id: 'd4', name: 'Solstice Day 4: 3 Clarity for $100', link: '?cart=clarity:3', banner: 'Solstice Day 4: buy 2 Clarity, get 1 free', start: '2026-12-16T14:30:00Z', end: '2026-12-17T14:30:00Z' }, { id: 'd5', name: 'Solstice Day 5: Strength + Peace for $75', link: '?cart=strength,peace', banner: 'Solstice Day 5: Strength + Peace for $75', start: '2026-12-17T14:30:00Z', end: '2026-12-18T14:30:00Z' }, { id: 'd6', name: 'Solstice Day 6: free tincture with Energy', link: '?cart=energy,tincture', banner: 'Solstice Day 6: Rewild Energy + a free tincture for $80', start: '2026-12-18T14:30:00Z', end: '2026-12-19T14:30:00Z' }, { id: 'd7', name: 'Solstice Day 7: All Four Set for $169', link: '?cart=all4', banner: 'Solstice Day 7: the All Four Set for $169', start: '2026-12-19T14:30:00Z', end: '2026-12-20T14:30:00Z' }, { id: 'd8', name: 'Solstice Day 8: 4th bag free', banner: 'Solstice Day 8: buy 3 bags, get a 4th free', start: '2026-12-20T14:30:00Z', end: '2026-12-21T14:30:00Z' }, { id: 'd9', name: '', link: '?code=SOLSTICE21', banner: 'Solstice Day 9: 21% off everything with code SOLSTICE21', start: '2026-12-21T14:30:00Z', end: '2026-12-22T07:59:00Z' }]; OFFERS.deals = DEALS; const dealNow = (now = Date.now()) => DEALS.find((d) => now >= Date.parse(d.start) && now < Date.parse(d.end)) || null; function dealSaving(deal, lines, byId) { if (!deal) return 0; const q = (id) => lines.filter((l) => l.id === id).reduce((a, l) => a + l.qty, 0); const pr = (id) => (byId[id] ? byId[id].price : 0); if (deal.id === 'd4') return Math.floor(q('clarity') / 3) * pr('clarity'); if (deal.id === 'd5') return Math.min(q('strength'), q('peace')) * Math.max(0, pr('strength') + pr('peace') - 7500); if (deal.id === 'd6') return Math.min(q('energy'), q('tincture')) * pr('tincture') + q('duo') * Math.max(0, pr('duo') - pr('energy')); if (deal.id === 'd7') return q('all4') * Math.max(0, pr('all4') - 16900); if (deal.id === 'd8') { const u = []; for (const id of OFFERS.stockUp.ids) for (let i = 0; i < q(id); i++) u.push(pr(id)); u.sort((a, b) => a - b); return u.slice(0, Math.floor(u.length / 4)).reduce((a, c) => a + c, 0); } return 0; } const hasTincture = (items) => items.some((i) => i.id === 'tincture' || i.id === 'duo');

// items: [{id, qty}]   catalog: { byId: {id: {price}}, shipping: {CA: {flatRate, freeOver, quoted}} }
// promo: validated code or null { code, percentOff, amountOff, minimumAmount }   addon: true if the add-on box is ticked
// sale: activeSale() result or null (see SALES)
export function priceCart(items, country, catalog, promo = null, addon = false, sale = null, now = Date.now()) {
  if (sale) return priceSale(items, country, catalog, sale, promo);
  const byId = catalog.byId;
  const ship = catalog.shipping[country] || catalog.shipping.CA;
  const lines = [];
  for (const it of items || []) {
    const p = byId[it.id];
    const qty = Math.floor(Number(it.qty));
    if (!p || !(qty >= 1 && qty <= 20)) continue;
    const parts = OFFERS.bundles[it.id];
    const listUnit = parts ? Object.entries(parts).reduce((a, [k, n]) => a + byId[k].price * n, 0) : p.price;
    lines.push({ id: it.id, qty, unit: p.price, listUnit });
  }
  const itemsTotal = lines.reduce((a, l) => a + l.unit * l.qty, 0); // catalog prices (bundles already discounted)
  const listTotal = lines.reduce((a, l) => a + l.listUnit * l.qty, 0); // full value, nothing discounted
  const bundleSaving = listTotal - itemsTotal;

  // Offers price
  const su = OFFERS.stockUp;
  const bagLines = lines.filter((l) => su.ids.includes(l.id));
  const bags = bagLines.reduce((a, l) => a + l.qty, 0);
  const stockUpSaving = bags >= su.minBags ? Math.round(bagLines.reduce((a, l) => a + l.unit * l.qty, 0) * su.percent / 100) : 0;
  const deal = dealNow(now); const dealOff = dealSaving(deal, lines, byId); const useDeal = dealOff > stockUpSaving; const offersTotal = itemsTotal - (useDeal ? dealOff : stockUpSaving);

  // Code, item by item (best price per item, never stacked)
  let codeNote = '', useCode = false, bundleKept = false, codeTotal = 0;
  if (promo && lines.length) {
    if (promo.minimumAmount && listTotal < promo.minimumAmount) codeNote = 'minimum';
    else {
      const suOn = bags >= su.minBags;
      const isBundle = (l) => !!OFFERS.bundles[l.id];
      const offerLine = (l) => l.unit * l.qty - (suOn && su.ids.includes(l.id) ? Math.round(l.unit * l.qty * su.percent / 100) : 0);
      const pct = Number(promo.percentOff) || 0;
      if (pct) {
        for (const l of lines) {
          const off = offerLine(l);
          const touch = !isBundle(l) || pct > BUNDLE_CODE_OVER;
          const code = isBundle(l) && promo.onBundles ? off - Math.round(off * pct / 100) : touch ? l.listUnit * l.qty - Math.round(l.listUnit * l.qty * pct / 100) : Infinity;
          if (code < off) { codeTotal += code; useCode = true; } else { codeTotal += off; if (isBundle(l)) bundleKept = true; }
        }
      } else {
        const nb = lines.filter((l) => !isBundle(l)), bl = lines.filter(isBundle);
        const nbOffer = nb.reduce((a, l) => a + offerLine(l), 0), nbList = nb.reduce((a, l) => a + l.listUnit * l.qty, 0);
        const nbCode = nbList - Math.min(nbList, Number(promo.amountOff) || 0);
        const blTotal = bl.reduce((a, l) => a + offerLine(l), 0);
        bundleKept = bl.length > 0;
        if (nb.length && nbCode < nbOffer) { codeTotal = blTotal + nbCode; useCode = true; } else codeTotal = blTotal + nbOffer;
      }
    }
  }
  if (useCode && codeTotal >= offersTotal) useCode = false; const productsTotal = useCode ? Math.min(codeTotal, offersTotal) : offersTotal;
  const discount = itemsTotal - productsTotal; // order-level discount sent to Square (on top of bundle prices)
  const discountName = useCode ? promo.code : useDeal ? deal.name : stockUpSaving ? su.name : '';

  // Add-on and free gift
  const addonEligible = lines.length > 0 && !hasTincture(lines);
  const addonApplied = !!addon && addonEligible;
  const addonUnit = Math.round(byId[OFFERS.addon.id].price * (100 - OFFERS.addon.percent) / 100);
  const paid = productsTotal + (addonApplied ? addonUnit : 0);
  const gift = lines.length > 0 && paid >= OFFERS.freeGift.over;

  // Shipping: free over the threshold, counted on item prices before codes (same as before)
  const shipBase = itemsTotal + (addonApplied ? addonUnit : 0);
  const free = ship.freeOver != null && shipBase >= ship.freeOver;
  const shipping = lines.length === 0 ? 0 : ship.quoted ? 0 : free ? 0 : ship.flatRate;

  // Next goal for the progress bar
  const goals = [];
  if (ship.freeOver != null && !ship.quoted) goals.push({ kind: 'shipping', at: ship.freeOver, have: shipBase });
  goals.push({ kind: 'gift', at: OFFERS.freeGift.over, have: paid });
  const next = goals.find((g) => g.have < g.at) || null;

  return {
    lines, itemsTotal, listTotal, bundleSaving, stockUpSaving, bags,
    codeApplied: useCode ? promo.code : null,
    codeBeaten: !!(promo && lines.length && codeNote !== 'minimum' && !useCode), // a code was entered but the offers save more
    bundleKept, // a bundle in the cart kept its own price (codes don't stack on bundles)
    codeNote, discount, discountName,
    addonEligible, addonApplied, addonUnit, addonFull: byId[OFFERS.addon.id].price,
    gift, paid, shipping, free, total: paid + shipping, quoted: !!ship.quoted, freeOver: ship.freeOver,
    savings: listTotal - productsTotal + (addonApplied ? byId[OFFERS.addon.id].price - addonUnit : 0) + (gift ? byId[OFFERS.freeGift.id].price : 0),
    next: next ? { kind: next.kind, short: next.at - next.have, pct: Math.min(100, Math.round(next.have / next.at * 100)) } : null,
  };
}

function priceSale(items, country, catalog, sale, promo) {
  const byId = catalog.byId;
  const ship = catalog.shipping[country] || catalog.shipping.CA;
  const lines = [];
  for (const it of items || []) {
    const p = byId[it.id];
    const qty = Math.floor(Number(it.qty));
    if (!p || !(qty >= 1 && qty <= 20)) continue;
    const parts = OFFERS.bundles[it.id];
    const listUnit = parts ? Object.entries(parts).reduce((a, [k, n]) => a + byId[k].price * n, 0) : p.price;
    lines.push({ id: it.id, qty, unit: p.price, listUnit });
  }
  // Tier: carts worth $333+ at regular prices get the higher percent on everything.
  const listValue = lines.reduce((a, l) => a + l.listUnit * l.qty, 0);
  const tier = sale.tier && listValue >= sale.tier.at;
  const pct = tier ? sale.tier.percent : sale.percent;
  for (const l of lines) l.saleUnit = Math.round(l.listUnit * (100 - pct) / 100);
  const itemsTotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
  const listTotal = lines.reduce((a, l) => a + l.listUnit * l.qty, 0);
  const productsTotal = lines.reduce((a, l) => a + l.saleUnit * l.qty, 0);
  const units = cartUnits(lines);
  const overCap = Object.keys(units).filter((k) => units[k] > sale.maxEach);
  const free = ship.freeOver != null && productsTotal >= ship.freeOver; // counts what they actually pay
  const shipping = lines.length === 0 ? 0 : ship.quoted ? 0 : free ? 0 : ship.flatRate;
  let next = ship.freeOver != null && !ship.quoted && productsTotal < ship.freeOver ? { kind: 'shipping', short: ship.freeOver - productsTotal, pct: Math.min(100, Math.round(productsTotal / ship.freeOver * 100)) } : null;
  if (!next && sale.tier && !tier && lines.length) next = { kind: 'tier', short: sale.tier.at - listTotal, pct: Math.min(100, Math.round(listTotal / sale.tier.at * 100)), percent: sale.tier.percent };
  return {
    lines, itemsTotal, listTotal, bundleSaving: 0, stockUpSaving: 0, bags: 0, codeApplied: null, codeBeaten: false, bundleKept: false,
    codeNote: promo ? 'sale' : '', discount: itemsTotal - productsTotal, discountName: tier ? `${sale.label || 'Sale'} ${pct}% off ($${sale.tier.at / 100}+)` : sale.name,
    addonEligible: false, addonApplied: false, addonUnit: 0, addonFull: byId[OFFERS.addon.id].price,
    gift: false, paid: productsTotal, shipping, free, total: productsTotal + shipping, quoted: !!ship.quoted, freeOver: ship.freeOver,
    savings: listTotal - productsTotal, next, sale: { id: sale.id, label: sale.label || 'Sale', limited: sale.stockEach < 1000, percent: pct, base: sale.percent, tier: sale.tier || null, tierOn: !!tier, maxEach: sale.maxEach }, units, overCap,
  };
}

// One cart suggestion ("pairs well with"). Returns null or { kind, ids, add, text, cta }.
const PAIRS = { energy: 'peace', peace: 'energy', clarity: 'strength', strength: 'clarity' };
export function suggestion(items, catalog, sale = null) {
  if (sale) return null;
  const byId = catalog.byId;
  const ids = new Set((items || []).map((i) => i.id));
  if (ids.has('all4')) return null;
  const four = OFFERS.bundles.all4;
  const have = Object.keys(four).filter((k) => ids.has(k));
  const money = (c) => '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
  if (have.length >= 2) {
    const missing = Object.keys(four).filter((k) => !ids.has(k));
    // What the cart really goes up by (stock-up savings on the singles are lost when they become the set)
    const swapped = [];
    for (const i of items) { const n = have.includes(i.id) ? i.qty - 1 : i.qty; if (n > 0) swapped.push({ id: i.id, qty: n }); }
    swapped.push({ id: 'all4', qty: 1 });
    const extra = priceCart(swapped, 'CA', catalog).itemsTotal - priceCart(swapped, 'CA', catalog).stockUpSaving
      - (priceCart(items, 'CA', catalog).itemsTotal - priceCart(items, 'CA', catalog).stockUpSaving);
    const saving = Object.keys(four).reduce((a, k) => a + byId[k].price, 0) - byId.all4.price;
    return { kind: 'all4', swap: have, add: 'all4',
      text: `Add ${missing.map((k) => byId[k].word).join(' and ')} for ${money(extra)} more and get the All Four set.`,
      sub: `All four mushrooms for ${money(byId.all4.price)} (${money(byId.all4.price + saving)} value).`, cta: 'Upgrade' };
  }
  if (have.length === 1) {
    const pick = PAIRS[have[0]];
    if (!ids.has(pick)) {
      return { kind: 'pair', add: pick, text: `Pairs well with ${byId[pick].name} (${byId[pick].commonName || byId[pick].word}).`, sub: 'Add a second bag and save 10% on both.', cta: `Add ${money(byId[pick].price)}` };
    }
  }
  return null;
}

// ---------- Subscribe & save (policy: Jade, Nov 26 2026) ----------
// Discount adds up, per order: Monthly 10% or Bimonthly 5%, +5% with 2+ subscribed units (the Duo counts as 1),
// +5% from payment #6 on. Canada only. Codes and sales never stack: they replace the subscription discount on the
// first order, and only when they save more.
export const SUBSCRIBE = {
  ids: ['energy', 'clarity', 'strength', 'peace', 'tincture', 'duo'],
  freqs: { monthly: { months: 1, percent: 10, label: 'Monthly', every: 'every month' }, bimonthly: { months: 2, percent: 5, label: 'Every 2 months', every: 'every 2 months' } },
  multi: { minUnits: 2, percent: 5 },
  loyalty: { fromCycle: 6, percent: 5 },
  minPayments: 3,
  // /energy funnel: one bag of Rewild Energy, monthly, at a fixed price.
  offers: { energy63: { id: 'energy', freq: 'monthly', price: 6300, name: 'Rewild Energy subscription price' } },
};
export const subFreq = (f) => (Object.prototype.hasOwnProperty.call(SUBSCRIBE.freqs, f) ? f : 'monthly');
const subscribable = (i) => !!i.sub && SUBSCRIBE.ids.includes(i.id);

// One subscription charge. cycle = payment number (1 = first order, 6+ = loyalty rate).
export function priceSubscription(items, freq, catalog, { cycle = 1, offer = '' } = {}) {
  freq = subFreq(freq);
  const ship = catalog.shipping.CA;
  const lines = [];
  for (const it of items || []) {
    const p = catalog.byId[it.id];
    const qty = Math.floor(Number(it.qty));
    if (!p || !SUBSCRIBE.ids.includes(it.id) || !(qty >= 1 && qty <= 20)) continue;
    lines.push({ id: it.id, qty, unit: p.price, listUnit: p.price, sub: true });
  }
  const units = lines.reduce((a, l) => a + l.qty, 0);
  const retail = lines.reduce((a, l) => a + l.unit * l.qty, 0);
  const o = Object.prototype.hasOwnProperty.call(SUBSCRIBE.offers, offer) ? SUBSCRIBE.offers[offer] : null;
  const fixed = o && freq === o.freq && units === 1 && lines[0].id === o.id ? o : null;
  const percent = !units ? 0 : SUBSCRIBE.freqs[freq].percent + (units >= SUBSCRIBE.multi.minUnits ? SUBSCRIBE.multi.percent : 0) + (cycle >= SUBSCRIBE.loyalty.fromCycle ? SUBSCRIBE.loyalty.percent : 0);
  const products = fixed ? fixed.price : retail - Math.round(retail * percent / 100);
  const free = ship.freeOver != null && retail >= ship.freeOver; // counted before discounts, same as one-time orders
  const shipping = !units || free ? 0 : ship.flatRate;
  return { lines, freq, cycle, units, retail, percent: fixed ? null : percent, offer: fixed ? offer : null, discount: retail - products,
    discountName: fixed ? fixed.name : `Subscribe & save ${percent}%`, products, free, shipping, total: products + shipping };
}

// A cart with subscription items ({ id, qty, sub: true }) and, if they like, one-time items too.
// Same shape as priceCart, plus: subscription (this order), renewal, loyal (payment #6 on), replaced (a code or sale
// took the place of the subscription discount). With no subscription items it is exactly priceCart.
export function priceMixed(items, country, catalog, { promo = null, sale = null, addon = false, freq = 'monthly', offer = '', now = Date.now() } = {}) {
  const subs = country === 'CA' ? (items || []).filter(subscribable) : [];
  const first = priceSubscription(subs, freq, catalog, { cycle: 1, offer });
  if (!first.units) return { ...priceCart(items, country, catalog, promo, addon, sale, now), subscription: null };
  const ship = catalog.shipping.CA;
  const once = (items || []).filter((i) => !subscribable(i));
  const all = priceCart(items, 'CA', catalog, promo, false, sale, now); // everything at the code or sale price
  const tooSmall = !!(promo && !sale && promo.minimumAmount && all.listTotal < promo.minimumAmount);
  const code = promo && !tooSmall ? { ...promo, minimumAmount: null } : null; // the minimum counts the whole cart
  const rest = priceCart(once, 'CA', catalog, code, false, sale, now);

  const shipFor = (base) => (ship.freeOver != null && base >= ship.freeOver ? 0 : ship.flatRate);
  const keepPaid = first.products + rest.paid;
  const keepBase = sale ? keepPaid : first.retail + rest.itemsTotal;
  const keep = { paid: keepPaid, shipping: shipFor(keepBase), shipBase: keepBase };
  const replaced = !!(all.codeApplied || all.sale) && all.total < keep.paid + keep.shipping;

  const discounts = (replaced
    ? [{ name: all.discountName, amount: all.discount }]
    : [{ name: first.discountName, amount: first.discount }, { name: rest.discountName, amount: rest.discount }]).filter((d) => d.amount > 0);
  const paid = replaced ? all.paid : keep.paid;
  const shipping = replaced ? all.shipping : keep.shipping;
  const shipBase = replaced ? (all.sale ? all.paid : all.itemsTotal) : keep.shipBase;
  const isSub = new Set(subs.map((i) => i.id));
  const lines = replaced ? all.lines.map((l) => ({ ...l, sub: isSub.has(l.id) })) : [...first.lines, ...rest.lines];
  const gift = !sale && paid >= OFFERS.freeGift.over;
  const goals = [{ kind: 'shipping', at: ship.freeOver, have: shipBase }, ...(sale ? [] : [{ kind: 'gift', at: OFFERS.freeGift.over, have: paid }])];
  const next = goals.find((g) => g.at != null && g.have < g.at) || null;
  const itemsTotal = all.itemsTotal;
  const codeApplied = replaced ? all.codeApplied : rest.codeApplied;
  return {
    ...all, lines, paid, shipping, free: shipping === 0, total: paid + shipping, gift, discounts,
    discount: discounts.reduce((a, d) => a + d.amount, 0), discountName: discounts.map((d) => d.name).join(' + '),
    addonEligible: false, addonApplied: false, codeApplied,
    codeNote: sale ? all.codeNote : tooSmall ? 'minimum' : '',
    codeBeaten: !!(promo && !sale && !tooSmall && !codeApplied),
    sale: replaced ? all.sale : rest.sale, units: all.units, overCap: all.overCap,
    savings: Math.max(0, all.listTotal - paid) + (gift ? catalog.byId[OFFERS.freeGift.id].price : 0),
    next: next ? { kind: next.kind, short: next.at - next.have, pct: Math.min(100, Math.round(next.have / next.at * 100)) } : null,
    itemsTotal, replaced, subscription: first,
    renewal: priceSubscription(subs, freq, catalog, { cycle: 2, offer }),
    loyal: priceSubscription(subs, freq, catalog, { cycle: SUBSCRIBE.loyalty.fromCycle, offer }),
  };
}
