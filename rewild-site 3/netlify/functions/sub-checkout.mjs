// POST /api/sub-checkout   Subscribe & save checkout (our own page, with Square's card form).
//   { action: 'quote', items: [{ id, qty, sub? }], freq, code?, offer?, early? }
//       -> prices, the consent wording and what the card form needs. Nothing is charged or saved.
//   { action: 'pay', checkoutId, token, total, chargeOn, consent: true, email, name, phone?, address, items, freq, code?, offer?, ref?, utm?, early? }
//       -> charges the first order, saves the card with Square and starts the subscription.
// The server works out every price itself. If the total or the charge date is not what the customer saw, it stops with a 409.
// Retry safe: the subscription id comes from checkoutId, a paid order is never paid twice, and each card token has its own payment key.
import { PRODUCT_BY_ID, SHIPPING } from './_shared/catalog.mjs';
import { priceMixed, subFreq, OFFERS, SUBSCRIBE } from './_shared/pricing.mjs';
import { saleFor, checkSaleCart } from './_shared/sale.mjs';
import { checkStockCart } from './_shared/stock.mjs';
import { square, locationId, json, isLive } from './_shared/square.mjs';
import { validatePromo } from './_shared/promos.mjs';
import { partnerByRef, partnerByCode } from './_shared/team.mjs';
import { isEmail } from './_shared/mailerlite.mjs';
import { emailKey, recordPaidOrder, fetchOrder } from './_shared/record.mjs';
import { isPaid } from './_shared/orders.mjs';
import { campaignTag } from './checkout.mjs';
import { subsMode, applicationId, pacificDay, chargeDate, niceDate, consentText, CONSENT_VERSION, subId, key, getSub, saveSub, countTry } from './_shared/subscriptions.mjs';

const CUR = 'CAD';
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const PROVINCES = ['AB', 'BC', 'MB', 'NB', 'NL', 'NS', 'NT', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT'];
const catalog = { byId: PRODUCT_BY_ID, shipping: Object.fromEntries(Object.entries(SHIPPING).map(([k, v]) => [k, { flatRate: v.flatRate, freeOver: v.freeOver, quoted: !!v.quotedAfterOrder }])) };
const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

const DECLINED = {
  CVV_FAILURE: 'The security code (CVV) does not match. Please check it and try again.',
  ADDRESS_VERIFICATION_FAILURE: 'The postal code does not match the card. Please check it and try again.',
  INVALID_EXPIRATION: 'The expiry date does not look right. Please check it and try again.',
  INSUFFICIENT_FUNDS: 'The card was declined for insufficient funds. Please try another card.',
};
const isDecline = (e) => (e.square || []).some((x) => x.category === 'PAYMENT_METHOD_ERROR');

// Same-product lines are joined, and only known products with a sensible quantity get through.
export function cleanItems(items) {
  const out = [];
  for (const i of (Array.isArray(items) ? items : []).slice(0, 30)) {
    const qty = Number(i?.qty);
    if (!Object.prototype.hasOwnProperty.call(PRODUCT_BY_ID, i?.id) || !Number.isInteger(qty) || qty < 1) throw bad('Something in your cart is not available. Please go back and check it.');
    const sub = !!i.sub && SUBSCRIBE.ids.includes(i.id);
    const ex = out.find((x) => x.id === i.id && x.sub === sub);
    if (ex) ex.qty += qty; else out.push({ id: i.id, qty, sub });
  }
  if (out.some((i) => i.qty > 20)) throw bad('You can order up to 20 of each product. Please lower the amount.');
  return out;
}

export async function quoteFor(body, now = Date.now(), { email = '', strict = false } = {}) {
  const items = cleanItems(body?.items);
  const freq = subFreq(body?.freq);
  const sale = saleFor(now, body?.early);
  let promo = null, promoError = '';
  if (body?.code && !sale) {
    const list = priceMixed(items, 'CA', catalog, { freq, now }).listTotal;
    try { promo = (await validatePromo(body.code, list, undefined, now, email)).promo; } // codes live with the shop, not the sandbox
    catch (e) { if (strict || e.status !== 400) throw e; promoError = e.message; }
  }
  const q = priceMixed(items, 'CA', catalog, { promo, sale, freq, offer: body?.offer, now });
  if (!q.subscription) throw bad('There is no subscription item in your cart.');
  return { q, items, freq, promo, promoError, sale, signup: pacificDay(now) };
}

function view({ q, freq, promoError, signup }) {
  return {
    freq, items: q.lines.map((l) => ({ id: l.id, name: PRODUCT_BY_ID[l.id].name, format: PRODUCT_BY_ID[l.id].format, image: PRODUCT_BY_ID[l.id].image, qty: l.qty, amount: l.unit * l.qty, sub: !!l.sub })),
    gift: q.gift ? OFFERS.freeGift.name : '', subtotal: q.itemsTotal, discounts: q.discounts, shipping: q.shipping, total: q.total,
    codeApplied: q.codeApplied, codeNote: q.codeNote, codeBeaten: q.codeBeaten, promoError, replaced: q.replaced, offer: q.subscription.offer,
    renewal: { total: q.renewal.total, percent: q.renewal.percent }, loyal: { total: q.loyal.total, percent: q.loyal.percent },
    chargeOn: signup, nextChargeOn: chargeDate(signup, freq, 2), nextChargeText: niceDate(chargeDate(signup, freq, 2)), consent: consentText(q, signup),
  };
}

function customerFrom(b) {
  const email = emailKey(b.email);
  if (!isEmail(email)) throw bad('Please check your email address.');
  const name = text(b.name, 80);
  if (name.split(' ').length < 2) throw bad('Please enter your first and last name.');
  const a = b.address || {};
  const address = { line1: text(a.line1, 100), line2: text(a.line2, 100), city: text(a.city, 60), region: text(a.region, 2).toUpperCase(), postal: text(a.postal, 10).toUpperCase().replace(/[\s-]/g, '') };
  if (!address.line1 || !address.city) throw bad('Please enter your street address and city.');
  if (!PROVINCES.includes(address.region)) throw bad('Please choose your province or territory.');
  if (!/^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(address.postal)) throw bad('Please check your postal code. It should look like V0G 1H0.');
  address.postal = `${address.postal.slice(0, 3)} ${address.postal.slice(3)}`;
  const digits = text(b.phone, 30).replace(/\D/g, '');
  const phone = digits.length === 10 ? `+1${digits}` : digits.length === 11 && digits[0] === '1' ? `+${digits}` : '';
  if (digits && !phone) throw bad('Please check your phone number, or leave it blank.');
  // The card's own postal code (from Square's card form), which can differ from the shipping one. Square checks it when saving the card.
  const bp = text(b.billingPostal, 10).toUpperCase();
  return { email, name, phone, address, billingPostal: /^[A-Z0-9][A-Z0-9 -]{2,9}$/.test(bp) ? bp : address.postal };
}

const squareAddress = (c) => ({ address_line_1: c.address.line1, ...(c.address.line2 ? { address_line_2: c.address.line2 } : {}), locality: c.address.city, administrative_district_level_1: c.address.region, postal_code: c.address.postal, country: 'CA' });

async function squareCustomer(c, id, opts) {
  const { customers = [] } = await square('POST', '/customers/search', { query: { filter: { email_address: { exact: c.email } } }, limit: 1 }, opts);
  if (customers[0]) return customers[0].id;
  const [given, ...rest] = c.name.split(' ');
  const { customer } = await square('POST', '/customers', { idempotency_key: key(id, 'customer', c.email), given_name: given, family_name: rest.join(' '), email_address: c.email, address: squareAddress(c), ...(c.phone ? { phone_number: c.phone } : {}), reference_id: id }, opts);
  return customer.id;
}

function orderBody({ q, items, freq, promo, sale, c, id, customerId, location, live, body }) {
  const line = (pid, qty, amount, name, meta) => ({ name, quantity: String(qty), base_price_money: { amount, currency: CUR }, metadata: { rewild_id: pid, ...meta } });
  const ref = partnerByRef(body.ref)?.ref;
  const partnerCode = promo && partnerByCode(promo.code) && !q.codeApplied ? promo.code : null;
  const campaign = campaignTag(body.utm);
  return {
    location_id: location, customer_id: customerId, reference_id: id,
    line_items: [
      ...q.lines.map((l) => line(l.id, l.qty, l.unit, `${PRODUCT_BY_ID[l.id].name} (${PRODUCT_BY_ID[l.id].size})`, l.sub ? { subscription: freq } : {})),
      ...(q.gift ? [line(OFFERS.freeGift.id, 1, 0, OFFERS.freeGift.name, { offer: 'gift' })] : []),
    ],
    ...(q.discounts.length ? { discounts: q.discounts.map((d, i) => ({ uid: `offer-${i}`, name: d.name, scope: 'ORDER', type: 'FIXED_AMOUNT', amount_money: { amount: d.amount, currency: CUR } })) } : {}),
    ...(q.shipping ? { service_charges: [{ uid: 'shipping', name: SHIPPING.CA.standardName, amount_money: { amount: q.shipping, currency: CUR }, calculation_phase: 'TOTAL_PHASE', taxable: false }] } : {}),
    fulfillments: [{ type: 'SHIPMENT', state: 'PROPOSED', shipment_details: { recipient: { display_name: c.name, email_address: c.email, ...(c.phone ? { phone_number: c.phone } : {}), address: squareAddress(c) } } }],
    metadata: {
      source: live ? 'rewildmushrooms.com' : 'rewild-subs-sandbox', // only live orders count as website orders
      destination: 'CA', newsletter: 'no', subscription: id, sub_cycle: '1', sub_freq: freq,
      ...(q.codeApplied ? { promo: q.codeApplied } : {}), ...(partnerCode ? { partner_code: partnerCode } : {}), ...(ref ? { ref } : {}),
      ...(q.sale && sale ? { sale: sale.id } : {}), ...(campaign ? { campaign } : {}),
    },
  };
}

// After the money is in: save the card, start the subscription, then (live only) record the order like any website order.
async function finish(mode, sub, paymentId, opts, deps) {
  sub.paymentId = paymentId || sub.paymentId || null;
  if (!sub.cardId) {
    try {
      const { card } = await square('POST', '/cards', { idempotency_key: key(sub.id, 'card', sub.paymentId), source_id: sub.paymentId, card: { customer_id: sub.customerId, cardholder_name: sub.name, billing_address: { postal_code: sub.billingPostal }, reference_id: sub.id } }, opts);
      Object.assign(sub, { cardId: card.id, cardBrand: card.card_brand || null, cardLast4: card.last_4 || null, needsCard: false });
    } catch (e) { console.error('subscription card save failed', sub.id, e.message); sub.needsCard = true; }
  }
  sub.status = 'active';
  sub.paymentsCompleted = 1;
  await saveSub(mode, sub);
  if (mode === 'live') {
    try { await (deps.recordPaidOrder || recordPaidOrder)(await fetchOrder(sub.orders[0].orderId, opts), opts); } catch (e) { console.error('subscription order record failed', sub.id, e.message); } // the webhook records it too
  }
  return { ok: true, id: sub.id, orderId: sub.orders[0].orderId, total: sub.orders[0].total, freq: sub.freq, nextChargeText: niceDate(sub.nextChargeOn), renewalTotal: sub.renewalTotal };
}

export async function pay(body, mode, { ip = '', now = Date.now(), ...deps } = {}) {
  const live = mode === 'live';
  const opts = { ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}), sandbox: !live };
  if (!/^[A-Za-z0-9-]{16,64}$/.test(String(body.checkoutId || ''))) throw bad('Please refresh the page and try again.');
  if (body.consent !== true) throw bad('Please tick the box to agree to the subscription terms.');
  const token = String(body.token || '');
  if (!/^[\w:-]{5,300}$/.test(token)) throw bad('Please enter your card details.');
  const c = customerFrom(body);
  await countTry(mode, ip, now);

  // Tried before? Never charge a second time for the same checkout.
  const id = subId(body.checkoutId);
  const prev = await getSub(mode, id);
  if (prev) {
    if (prev.email !== c.email) throw bad('Please refresh the page and try again.');
    if (prev.status !== 'pending') return finishView(prev);
    const order = await fetchOrder(prev.orders[0].orderId, opts);
    if (isPaid(order)) return finish(mode, prev, order.tenders?.[0]?.payment_id || order.tenders?.[0]?.id, opts, deps);
  }

  const quote = await quoteFor(body, now, { email: c.email, strict: true });
  const { q, items, freq, sale, signup } = quote;
  if (Number(body.total) !== q.total || body.chargeOn !== signup) throw Object.assign(bad('The price or date changed since you opened this page. Please check the new details and agree again.', 409), { quote: view(quote) });
  if (live) { // the sandbox leaves the shop's stock and sale counts alone
    if (sale) await checkSaleCart(sale, q.lines, catalog);
    await checkStockCart([...q.lines, ...(q.gift ? [{ id: OFFERS.freeGift.id, qty: 1 }] : [])], {}, opts);
  }

  const customerId = await squareCustomer(c, id, opts);
  const location = await locationId(opts);
  const order = orderBody({ ...quote, c, id, customerId, location, live, body });
  const { order: made } = await square('POST', '/orders', { idempotency_key: key(id, 'order', JSON.stringify(order)), order }, opts);
  const due = Number(made.total_money?.amount);
  if (due !== q.total) { console.error('subscription order total mismatch', id, due, q.total); throw new Error('Order total mismatch'); }

  const subItems = items.filter((i) => i.sub).map(({ id: pid, qty }) => ({ id: pid, qty }));
  const sub = {
    id, mode, status: 'pending', createdAt: new Date(now).toISOString(), email: c.email, name: c.name, phone: c.phone || null, address: c.address, billingPostal: c.billingPostal,
    customerId, cardId: null, needsCard: false, items: subItems, freq, offer: q.subscription.offer, billingDay: Math.min(Number(signup.slice(8)), 28),
    signupOn: signup, nextChargeOn: chargeDate(signup, freq, 2), renewalTotal: q.renewal.total, paymentsCompleted: 0,
    // owedIfEarly: what this order adds to the early cancellation amount ($0 when a code or sale replaced the subscription discount).
    orders: [{ cycle: 1, orderId: made.id, at: new Date(now).toISOString(), total: q.total, retail: q.subscription.retail, replacedBy: q.replaced ? q.codeApplied || q.sale?.id || null : null, owedIfEarly: q.replaced ? 0 : q.subscription.discount }],
    consent: { version: CONSENT_VERSION, at: new Date(now).toISOString(), text: consentText(q, signup) },
  };
  await saveSub(mode, sub);

  let payment;
  try {
    ({ payment } = await square('POST', '/payments', {
      idempotency_key: key(id, 'pay', made.id, token), source_id: token, amount_money: { amount: q.total, currency: CUR }, order_id: made.id, customer_id: customerId, location_id: location,
      autocomplete: true, buyer_email_address: c.email, billing_address: { postal_code: c.billingPostal }, shipping_address: squareAddress(c),
      note: `REWILD subscription, first order (${freq})`, reference_id: id,
    }, opts));
  } catch (e) {
    if (!isDecline(e)) throw e;
    const code = (e.square || []).map((x) => x.code).find((x) => DECLINED[x]);
    throw bad(DECLINED[code] || 'The card was declined. Please check the details or try another card.', 402);
  }
  if (payment.status !== 'COMPLETED') throw new Error(`Payment is ${payment.status}`);
  return finish(mode, sub, payment.id, opts, deps);
}
const finishView = (s) => ({ ok: true, id: s.id, orderId: s.orders[0].orderId, total: s.orders[0].total, freq: s.freq, nextChargeText: niceDate(s.nextChargeOn), renewalTotal: s.renewalTotal });

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  const mode = subsMode();
  if (mode === 'off') return json(503, { error: 'Subscriptions are not open yet.' });
  if (mode === 'live' && !isLive()) { console.error('SUBS_MODE is live but SQUARE_ENV is not production'); return json(503, { error: 'Subscriptions are not open yet.' }); }
  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'Invalid request' }); }
  try {
    if (!body || typeof body !== 'object') throw bad('Invalid request');
    if (body.website) throw bad('Invalid request'); // honeypot
    if (body.action === 'quote') {
      const appId = applicationId(mode);
      if (!appId) throw new Error(`Square application id is not set for ${mode}`);
      return json(200, { ...view(await quoteFor(body)), square: { env: mode, applicationId: appId, locationId: await locationId({ sandbox: mode !== 'live' }) } });
    }
    if (body.action === 'pay') return json(200, await pay(body, mode, { ip: context?.ip || req.headers.get('x-nf-client-connection-ip') || '' }));
    throw bad('Invalid request');
  } catch (err) {
    const known = [400, 402, 409, 429].includes(err.status) && !err.square;
    if (!known) console.error('sub-checkout error', err.message, JSON.stringify(err.square || ''));
    return json(known ? err.status : 500, { error: known ? err.message : 'Checkout is having a moment. Your subscription was not confirmed. Please try again, or email us and we will sort it out.', ...(err.quote ? { quote: err.quote } : {}) });
  }
};

export const config = { path: '/api/sub-checkout' };
