// Subscribe & save: mode, dates, consent wording and saved records. Prices live in pricing.mjs (SUBSCRIBE).
//   SUBS_MODE = 'sandbox'  Square sandbox only (SQUARE_SANDBOX_*), saved in the "subs-sandbox" store. No stock, HQ, email or Telegram.
//   SUBS_MODE = 'live'     Real charges, saved in the "subs" store.
//   anything else          Off: the checkout refuses.
import crypto from 'node:crypto';
import { getJSON, setJSON } from './store.mjs';
import { SUBSCRIBE } from './pricing.mjs';

export const CONSENT_VERSION = '2026-11-26';
export const TRIES_PER_HOUR = 8;
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const sha = (s, n = 32) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, n);
const money = (c) => '$' + (c / 100).toFixed(2);

export function subsMode() {
  const m = (process.env.SUBS_MODE || '').trim().toLowerCase();
  return m === 'sandbox' || m === 'live' ? m : 'off';
}
export const subsStore = (mode) => (mode === 'live' ? 'subs' : 'subs-sandbox');
export const applicationId = (mode) => (mode === 'live' ? process.env.SQUARE_APPLICATION_ID : process.env.SQUARE_SANDBOX_APPLICATION_ID) || '';

// ---- dates (BC is UTC-7 all year) ----
export const pacificDay = (now = Date.now()) => new Date(now - 7 * 3600000).toISOString().slice(0, 10);
// The day of payment number n (1 = signup day). Signups on the 29th to 31st bill on the 28th.
export function chargeDate(signup, freq, n) {
  if (n <= 1) return signup;
  const [y, m, d] = signup.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + SUBSCRIBE.freqs[freq].months * (n - 1), Math.min(d, 28)));
  return t.toISOString().slice(0, 10);
}
export const niceDate = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-CA', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });

// What the customer agrees to. Built on the server from the real prices, shown next to the tick box and saved with the subscription.
export function consentText(q, signup) {
  const { freq } = q.renewal;
  const f = SUBSCRIBE.freqs[freq];
  const on = (n) => niceDate(chargeDate(signup, freq, n));
  const loyal = q.loyal.total < q.renewal.total ? ` From payment 6 it drops to ${money(q.loyal.total)}.` : '';
  const gap = q.renewal.retail - q.renewal.products;
  const owedToday = q.replaced ? 0 : q.subscription.discount;
  return [
    `I agree to a REWILD subscription and to REWILD Mushrooms saving my card with Square and charging it automatically ${f.every}.`,
    `Charges (CAD, shipping included): ${money(q.total)} today, then ${money(q.renewal.total)} on ${on(2)}, ${money(q.renewal.total)} on ${on(3)}, and ${money(q.renewal.total)} ${f.every} after that on the same day of the month, until I cancel.${loyal}`,
    `There is a minimum of ${SUBSCRIBE.minPayments} payments. If I cancel before the third payment, I owe the difference between the subscription price and full retail on the orders I have received. For this subscription that is ${money(owedToday)} for today's order and ${money(gap)} for the second order.`,
    'My first order is covered by the Risk-Free Guarantee. If I use it, the subscription ends and I owe nothing.',
    'To cancel, I contact REWILD by replying to any email or through the contact page.',
  ];
}

// ---- records ----
export const subId = (checkoutId) => 'sub_' + sha(`rewild-sub:${checkoutId}`, 24);
export const key = (...parts) => sha(parts.join('|'), 40); // Square idempotency keys (45 characters at most)
export const getSub = (mode, id) => getJSON(subsStore(mode), id);
export async function saveSub(mode, sub) {
  sub.updatedAt = new Date().toISOString();
  await setJSON(subsStore(mode), sub.id, sub);
  if (sub.status === 'pending') return sub;
  const idx = (await getJSON(subsStore(mode), 'index')) || {};
  idx[sub.id] = { email: sub.email, status: sub.status, freq: sub.freq, nextChargeOn: sub.nextChargeOn, paymentsCompleted: sub.paymentsCompleted, needsCard: !!sub.needsCard };
  await setJSON(subsStore(mode), 'index', idx);
  return sub;
}

// 8 tries per IP per hour. The address is stored hashed.
export async function countTry(mode, ip, now = Date.now()) {
  const k = 'tries-' + sha(`ip:${ip || 'unknown'}`, 24);
  const recent = ((await getJSON(subsStore(mode), k))?.at || []).filter((t) => now - t < 3600000);
  if (recent.length >= TRIES_PER_HOUR) throw bad('Too many tries. Please wait an hour, or email us and we will help.', 429);
  await setJSON(subsStore(mode), k, { at: [...recent, now] });
}
