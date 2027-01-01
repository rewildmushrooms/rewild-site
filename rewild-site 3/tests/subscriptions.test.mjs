// Subscribe & save, Session 1 (policy Nov 26 2026). Square is a small in-memory fake, so nothing leaves this computer.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_BY_ID, SHIPPING } from '../netlify/functions/_shared/catalog.mjs';
import { priceCart, priceMixed, priceSubscription } from '../netlify/functions/_shared/pricing.mjs';
import { chargeDate, pacificDay, consentText } from '../netlify/functions/_shared/subscriptions.mjs';
import { _useMemoryStore } from '../netlify/functions/_shared/store.mjs';
import { _resetLocationCache } from '../netlify/functions/_shared/square.mjs';
import { _resetPromoCache } from '../netlify/functions/_shared/promos.mjs';
import handler, { pay } from '../netlify/functions/sub-checkout.mjs';

const catalog = { byId: PRODUCT_BY_ID, shipping: Object.fromEntries(Object.entries(SHIPPING).map(([k, v]) => [k, { flatRate: v.flatRate, freeOver: v.freeOver, quoted: !!v.quotedAfterOrder }])) };
const NOW = Date.parse('2027-01-05T20:00:00Z'); // no sale or daily deal running
const s = (id, qty = 1) => ({ id, qty, sub: true });
const mixed = (items, o = {}) => priceMixed(items, o.country || 'CA', catalog, { now: NOW, ...o });
const pct = (percentOff, extra = {}) => ({ code: 'TEST', percentOff, ...extra });

// ---------- prices ----------
test('the discount table, every row', () => {
  const rows = [['monthly', 1, 1, 10], ['monthly', 2, 1, 15], ['monthly', 1, 6, 15], ['monthly', 2, 6, 20], ['bimonthly', 1, 1, 5], ['bimonthly', 2, 1, 10], ['bimonthly', 1, 6, 10], ['bimonthly', 2, 6, 15]];
  for (const [freq, qty, cycle, want] of rows) {
    const q = priceSubscription([s('clarity', qty)], freq, catalog, { cycle });
    assert.equal(q.percent, want, `${freq} x${qty} payment ${cycle}`);
    assert.equal(q.products, 5000 * qty * (100 - want) / 100);
  }
});
test('loyalty starts at payment 6, not 5', () => {
  assert.equal(priceSubscription([s('clarity')], 'monthly', catalog, { cycle: 5 }).percent, 10);
  assert.equal(priceSubscription([s('clarity')], 'monthly', catalog, { cycle: 6 }).percent, 15);
});
test('the Duo counts as 1 unit; two different products count as 2', () => {
  assert.equal(priceSubscription([s('duo')], 'monthly', catalog).percent, 10);
  assert.equal(priceSubscription([s('duo'), s('peace')], 'monthly', catalog).percent, 15);
});
test('shipping matches one-time orders: $20, free from $175 before discounts', () => {
  assert.equal(mixed([s('energy')]).shipping, 2000);
  assert.equal(mixed([s('energy', 2)]).shipping, 2000);
  assert.equal(mixed([s('energy', 2), s('tincture')]).shipping, 0);
});
test('/energy offer is $63 a month, one bag only, with no loyalty change', () => {
  const o = { offer: 'energy63' };
  assert.equal(priceSubscription([s('energy')], 'monthly', catalog, o).products, 6300);
  assert.equal(priceSubscription([s('energy')], 'monthly', catalog, { ...o, cycle: 6 }).products, 6300);
  assert.equal(priceSubscription([s('energy')], 'bimonthly', catalog, o).products, 7600);
  assert.equal(priceSubscription([s('energy', 2)], 'monthly', catalog, o).products, 13600);
  assert.equal(priceSubscription([s('clarity')], 'monthly', catalog, o).products, 4500);
  assert.equal(priceSubscription([s('energy')], 'monthly', catalog, { offer: 'constructor' }).products, 7200);
});
test('codes replace the subscription discount only when they save more, and never stack', () => {
  const better = mixed([s('energy')], { promo: pct(20) });
  assert.equal(better.replaced, true); assert.equal(better.paid, 6400); assert.equal(better.codeApplied, 'TEST');
  assert.equal(better.renewal.products, 7200, 'renewals go back to the subscription price');
  const worse = mixed([s('energy')], { promo: pct(5) });
  assert.equal(worse.replaced, false); assert.equal(worse.paid, 7200); assert.equal(worse.codeApplied, null); assert.equal(worse.codeBeaten, true);
});
test('mixed carts: one-time items keep their own price, renewals have only the subscription', () => {
  const q = mixed([s('energy'), { id: 'clarity', qty: 1 }]);
  assert.equal(q.paid, 7200 + 5000); assert.equal(q.renewal.products, 7200); assert.equal(q.renewal.shipping, 2000);
  const small = mixed([s('energy', 2), { id: 'clarity', qty: 1 }], { promo: pct(12) });
  assert.equal(small.replaced, false); assert.equal(small.paid, 13600 + 4400); assert.equal(small.codeApplied, 'TEST');
});
test('a code minimum counts the whole cart', () => {
  const promo = { code: 'FRIEND', amountOff: 2000, minimumAmount: 7500 };
  assert.equal(mixed([s('clarity'), { id: 'peace', qty: 1 }], { promo }).codeApplied, 'FRIEND');
  assert.equal(mixed([s('clarity')], { promo }).codeNote, 'minimum');
});
test('a sale replaces the subscription discount when it saves more', () => {
  const sale = { id: 'x', label: 'Sale', name: 'Sale 25% off', percent: 25, maxEach: 99, stockEach: 1000 };
  const q = mixed([s('energy')], { sale });
  assert.equal(q.replaced, true); assert.equal(q.paid, 6000);
});
test('US carts and carts with no subscription price exactly as before', () => {
  for (const [items, country] of [[[s('energy')], 'US'], [[{ id: 'energy', qty: 2 }], 'CA'], [[{ id: 'all4', qty: 1, sub: true }], 'CA']]) {
    const { subscription, ...rest } = mixed(items, { country });
    assert.equal(subscription, null);
    assert.deepEqual(rest, priceCart(items, country, catalog, null, false, null, NOW));
  }
});

// ---------- dates and consent ----------
test('billing day is the signup day; 29 to 31 move to 28; years roll over', () => {
  assert.equal(chargeDate('2027-01-05', 'monthly', 2), '2027-02-05');
  assert.equal(chargeDate('2027-01-31', 'monthly', 2), '2027-02-28');
  assert.equal(chargeDate('2027-01-31', 'monthly', 3), '2027-03-28');
  assert.equal(chargeDate('2026-12-29', 'bimonthly', 2), '2027-02-28');
  assert.equal(chargeDate('2026-11-15', 'bimonthly', 3), '2027-03-15');
  assert.equal(pacificDay(Date.parse('2027-01-06T05:00:00Z')), '2027-01-05', 'evening in BC is still the same day');
});
test('consent wording has every term the policy needs', () => {
  const t = consentText(mixed([s('energy')]), '2027-01-05').join(' ');
  for (const bit of ['$92.00 today', 'February 5, 2027', 'March 5, 2027', 'every month', 'minimum of 3 payments', 'full retail', '$8.00 for today', '$8.00 for the second', 'Risk-Free Guarantee', 'To cancel, I contact', 'payment 6 it drops to $88.00']) assert.ok(t.includes(bit), bit);
  assert.ok(!/cancel anytime|—/i.test(t));
  assert.ok(consentText(mixed([s('energy')], { promo: pct(20) }), '2027-01-05').join(' ').includes("$0.00 for today's order"));
  assert.ok(!consentText(mixed([s('energy')], { offer: 'energy63' }), '2027-01-05').join(' ').includes('payment 6'));
});

// ---------- checkout ----------
let mem, calls, fail, orders;
const fetchImpl = async (url, init = {}) => {
  const u = new URL(url), path = u.pathname.replace('/v2', ''), body = init.body ? JSON.parse(init.body) : null;
  calls.push({ host: u.host, path, method: init.method, body, auth: init.headers?.Authorization });
  const ok = (j) => new Response(JSON.stringify(j), { status: 200 });
  const no = (code, category = 'PAYMENT_METHOD_ERROR') => new Response(JSON.stringify({ errors: [{ code, category, detail: code }] }), { status: 400 });
  if (path === '/customers/search') return ok({});
  if (path === '/customers') return ok({ customer: { id: 'CUST1' } });
  if (path === '/locations') return ok({ locations: [{ id: 'SANDLOC', status: 'ACTIVE' }] });
  if (path === '/orders') {
    const o = body.order, sum = (l, f) => (l || []).reduce((a, x) => a + f(x), 0);
    const total = sum(o.line_items, (l) => l.base_price_money.amount * Number(l.quantity)) - sum(o.discounts, (d) => d.amount_money.amount) + sum(o.service_charges, (c) => c.amount_money.amount);
    const made = { ...o, id: 'ORDER' + (orders.size + 1), total_money: { amount: total + (fail.tax || 0), currency: 'CAD' }, state: 'OPEN', created_at: new Date(NOW).toISOString() };
    orders.set(made.id, made); return ok({ order: made });
  }
  if (path.startsWith('/orders/')) return ok({ order: orders.get(path.split('/')[2]) });
  if (path === '/payments') {
    if (fail.pay) return no(fail.pay);
    orders.get(body.order_id).tenders = [{ id: 'PAY1', payment_id: 'PAY1' }];
    if (fail.lost) throw new Error('network lost after the charge');
    return ok({ payment: { id: 'PAY1', status: 'COMPLETED' } });
  }
  if (path === '/cards') return fail.card ? no('INVALID_CARD', 'INVALID_REQUEST_ERROR') : ok({ card: { id: 'CARD1', last_4: '1111', card_brand: 'VISA' } });
  return no('NOT_MOCKED ' + path, 'API_ERROR');
};
beforeEach(() => {
  mem = _useMemoryStore(new Map()); calls = []; fail = {}; orders = new Map(); _resetLocationCache(); _resetPromoCache();
  // The shop itself is live. The subscription sandbox must still never touch live Square.
  Object.assign(process.env, { SUBS_MODE: 'sandbox', SQUARE_ENV: 'production', SQUARE_ACCESS_TOKEN: 'LIVE_TOKEN', SQUARE_LOCATION_ID: 'LIVELOC', SQUARE_SANDBOX_ACCESS_TOKEN: 'SANDBOX_TOKEN', SQUARE_SANDBOX_APPLICATION_ID: 'sandbox-app' });
  delete process.env.SQUARE_SANDBOX_LOCATION_ID;
  mem.set('promo-codes/all', JSON.stringify({ importedAt: 'x', codes: { SEAN20: { code: 'SEAN20', on: true, percentOff: 20 } } }));
  mem.set('data/live-since', JSON.stringify({ at: 'x' }));
  globalThis.fetch = fetchImpl;
});
const body = (o = {}) => ({ action: 'pay', checkoutId: '11111111-2222-3333-4444-555555555555', token: 'cnon:card-ok', total: 9200, chargeOn: '2027-01-05', consent: true, email: 'Test@Example.com', name: 'Test Person', address: { line1: '1 Test St', city: 'Nelson', region: 'BC', postal: 'v1l 1a1' }, items: [s('energy')], freq: 'monthly', ...o });
const go = (o, mode = 'sandbox', deps = {}) => pay(body(o), mode, { now: NOW, ip: '1.2.3.4', fetchImpl, ...deps });
const count = (p) => calls.filter((c) => c.path === p).length;
const saved = (store = 'subs-sandbox') => JSON.parse([...mem].find(([k]) => k.startsWith(`${store}/sub_`))?.[1] || 'null');

test('a sandbox subscription charges, saves the card and the record, and stays out of the live shop', async () => {
  const out = await go();
  assert.equal(out.total, 9200); assert.equal(out.renewalTotal, 9200);
  const sub = saved();
  assert.equal(sub.status, 'active'); assert.equal(sub.cardId, 'CARD1'); assert.equal(sub.paymentsCompleted, 1);
  assert.equal(sub.nextChargeOn, '2027-02-05'); assert.equal(sub.orders[0].owedIfEarly, 800); assert.equal(sub.address.postal, 'V1L 1A1');
  assert.equal(sub.consent.version, '2026-11-26'); assert.ok(sub.consent.text.length >= 5);
  assert.ok(calls.every((c) => c.host === 'connect.squareupsandbox.com' && c.auth === 'Bearer SANDBOX_TOKEN'), 'sandbox only');
  assert.equal(calls.find((c) => c.path === '/orders').body.order.location_id, 'SANDLOC');
  assert.notEqual(calls.find((c) => c.path === '/orders').body.order.metadata.source, 'rewildmushrooms.com');
  assert.ok(![...mem.keys()].some((k) => /^(orders|customers|subs|order-alerts|sales)\//.test(k)), 'no live records');
  for (const c of calls) if (c.body?.idempotency_key) assert.ok(c.body.idempotency_key.length <= 45);
  const payment = calls.find((c) => c.path === '/payments').body;
  assert.equal(calls.find((c) => c.path === '/cards').body.source_id, 'PAY1');
  assert.ok(calls.findIndex((c) => c.path === '/payments') < calls.findIndex((c) => c.path === '/cards'));
  assert.equal(payment.amount_money.amount, 9200);
});
test('a changed price or date stops with a 409 and charges nothing', async () => {
  for (const o of [{ total: 100 }, { chargeOn: '2027-01-04' }, { items: [s('energy', 2)] }]) {
    await assert.rejects(go(o), (e) => e.status === 409 && e.quote.total > 0);
  }
  assert.equal(count('/orders') + count('/payments'), 0);
});
test('no consent, bad address, bad items: refused before Square is called', async () => {
  for (const o of [{ consent: false }, { consent: 'yes' }, { name: 'Solo' }, { address: { line1: 'x', city: 'y', region: 'WA', postal: 'V1L1A1' } }, { address: { line1: 'x', city: 'y', region: 'BC', postal: '98101' } }, { items: [s('nope')] }, { items: [s('energy', 21)] }, { items: [s('energy', 1.5)] }, { items: [{ id: 'energy', qty: 1 }] }, { email: 'nope' }, { token: '' }]) {
    await assert.rejects(go({ ip: Math.random(), ...o }), (e) => e.status === 400, JSON.stringify(o));
  }
  assert.equal(calls.length, 0);
});
test('sending the same checkout twice charges once', async () => {
  const a = await go(), b = await go();
  assert.deepEqual(a, b); assert.equal(count('/payments'), 1);
});
test('connection lost after the charge: the retry finishes without charging again', async () => {
  fail.lost = true;
  await assert.rejects(go());
  assert.equal(saved().status, 'pending');
  fail.lost = false;
  const out = await go({ token: 'cnon:second-token' });
  assert.equal(out.ok, true); assert.equal(count('/payments'), 1); assert.equal(saved().cardId, 'CARD1');
});
test('a declined card gives a clear message, then another card works', async () => {
  fail.pay = 'CVV_FAILURE';
  await assert.rejects(go(), (e) => e.status === 402 && /CVV/.test(e.message));
  fail.pay = null;
  await go({ token: 'cnon:other-card' });
  const keys = calls.filter((c) => c.path === '/payments').map((c) => c.body.idempotency_key);
  assert.equal(new Set(keys).size, 2); assert.equal(saved().paymentsCompleted, 1);
});
test('card could not be saved: the order stands and is flagged', async () => {
  fail.card = true;
  assert.equal((await go()).ok, true);
  assert.equal(saved().needsCard, true); assert.equal(saved().cardId, null);
});
test('if Square works out a different total (such as an added tax), nothing is charged', async () => {
  fail.tax = 460;
  await assert.rejects(go(), /mismatch/); assert.equal(count('/payments'), 0);
});
test('partner code on the first order: full-retail gap is $0 and the code is kept for commission', async () => {
  await go({ code: 'sean20', total: 8400 });
  const order = calls.find((c) => c.path === '/orders').body.order;
  assert.equal(order.metadata.promo, 'SEAN20'); assert.equal(saved().orders[0].owedIfEarly, 0); assert.equal(saved().orders[0].replacedBy, 'SEAN20'); assert.equal(saved().renewalTotal, 9200);
});
test('8 tries an hour from one address, then a pause', async () => {
  for (let i = 0; i < 8; i++) await assert.rejects(go({ total: 1 }), (e) => e.status === 409);
  await assert.rejects(go(), (e) => e.status === 429);
});
test('live mode uses live Square and records the order like any website order', async () => {
  let recorded;
  await go({}, 'live', { recordPaidOrder: async (o) => { recorded = o; } });
  assert.equal(recorded.metadata.source, 'rewildmushrooms.com'); assert.equal(saved('subs').status, 'active'); assert.equal(saved(), null);
  assert.ok(calls.every((c) => c.host === 'connect.squareup.com' && c.auth === 'Bearer LIVE_TOKEN'));
});
test('the endpoint: off by default, quote works in sandbox, internal errors stay private', async () => {
  const post = (b) => handler(new Request('https://x.test/api/sub-checkout', { method: 'POST', body: JSON.stringify(b) }), { ip: '9.9.9.9' });
  const q = await post({ action: 'quote', items: [s('energy')], freq: 'bimonthly' });
  const d = await q.json();
  assert.equal(q.status, 200); assert.equal(d.renewal.percent, 5); assert.deepEqual(d.square, { env: 'sandbox', applicationId: 'sandbox-app', locationId: 'SANDLOC' });
  assert.equal((await post({ action: 'quote', items: [s('energy')], code: 'NOPE99' })).status, 200);
  assert.equal((await post({ action: 'quote', items: [s('energy')], website: 'bot' })).status, 400);
  assert.equal((await post(null)).status, 400);
  delete process.env.SQUARE_SANDBOX_APPLICATION_ID;
  const broken = await post({ action: 'quote', items: [s('energy')] });
  assert.equal(broken.status, 500); assert.ok(!/application id/i.test((await broken.json()).error));
  process.env.SUBS_MODE = ''; assert.equal((await post({ action: 'quote', items: [s('energy')] })).status, 503);
  process.env.SUBS_MODE = 'live'; process.env.SQUARE_ENV = 'sandbox'; assert.equal((await post({ action: 'quote', items: [s('energy')] })).status, 503);
});
