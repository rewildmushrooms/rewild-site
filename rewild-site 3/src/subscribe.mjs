// Subscribe & save: the product page box and the /subscribe/checkout/ page (script: public/js/subscribe.js).
// Both stay hidden until SUBS_MODE=live, or for anyone who opened the site with ?subs=preview.
import { SUBSCRIBE } from '../netlify/functions/_shared/pricing.mjs';

const freqOptions = Object.entries(SUBSCRIBE.freqs).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join('');

export const subscribeBox = (p) => (SUBSCRIBE.ids.includes(p.id) ? `<fieldset class="sub-box" data-sub-box="${p.id}" hidden>
        <legend class="sr-only">How would you like to buy?</legend>
        <label class="sub-opt"><input type="radio" name="buy-as" value="sub" checked><span data-sub-pct>Subscribe &amp; save</span><b data-sub-price></b></label>
        <div class="sub-more"><label>Deliver <select aria-label="How often">${freqOptions}</select></label>
          <p class="small">Ships monthly or every 2 months. 3-delivery minimum, then pause or skip anytime.</p>
          <p class="small muted">Stay 5 deliveries and your discount goes up 5% for good. Canada only.</p></div>
        <label class="sub-opt"><input type="radio" name="buy-as" value="once"><span>One-time purchase</span><b data-once-price></b></label>
      </fieldset>` : '');

const PROVINCES = { AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon' };
const field = (id, label, attrs, cls = '') => `<div class="sc-field ${cls}"><label for="sc-${id}">${label}</label><input id="sc-${id}" name="${id}" ${attrs}></div>`;

export const subscribeCheckoutPage = {
  path: '/subscribe/checkout/',
  title: 'Subscribe & save checkout | REWILD',
  description: 'Secure checkout for your REWILD subscription.',
  noindex: true,
  body: `
<section class="section tight"><div class="wrap">
  <h1 class="h2">Subscribe &amp; save checkout</h1>
  <p class="sc-test" id="sc-test" hidden><b>Test mode.</b> This uses Square's sandbox. No real card is charged and nothing ships.</p>
  <p class="lead" id="sc-status" role="status">Loading your subscription…</p>
  <form class="sc-grid" id="sc-form" hidden novalidate>
    <div class="stack">
      <h2 class="h3">Deliver to</h2>
      <div class="sc-fields">
        ${field('email', 'Email', 'type="email" autocomplete="email" inputmode="email" required')}
        ${field('name', 'First and last name', 'autocomplete="name" required')}
        ${field('phone', 'Phone (optional, for the courier)', 'type="tel" autocomplete="tel"')}
        ${field('line1', 'Street address', 'autocomplete="address-line1" required')}
        ${field('line2', 'Apartment or unit (optional)', 'autocomplete="address-line2"')}
        ${field('city', 'City', 'autocomplete="address-level2" required', 'half')}
        <div class="sc-field half"><label for="sc-region">Province or territory</label><select id="sc-region" name="region" autocomplete="address-level1" required><option value="">Choose</option>${Object.entries(PROVINCES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
        ${field('postal', 'Postal code', 'autocomplete="postal-code" autocapitalize="characters" required', 'half')}
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      </div>
      <p class="small muted">Subscriptions ship within Canada only.</p>
      <h2 class="h3">Card</h2>
      <div id="sc-card"></div>
      <p class="small muted">Credit or debit card. Square stores it securely. We never see your full card number.</p>
    </div>
    <div class="stack sc-side">
      <h2 class="h3">Your order</h2>
      <fieldset class="sub-freq"><legend>Deliver my subscription</legend><div class="dest">${Object.entries(SUBSCRIBE.freqs).map(([k, f]) => `<label><input type="radio" name="freq" value="${k}"> ${f.label}</label>`).join('')}</div></fieldset>
      <div id="sc-lines"></div>
      <p class="small" id="sc-code" role="status"></p>
      <div class="totals" id="sc-totals"></div>
      <label class="sc-consent"><input type="checkbox" id="sc-agree"><span id="sc-consent"></span></label>
      <p class="error-msg" id="sc-error" role="alert"></p>
      <button type="submit" class="btn btn-yellow btn-block" id="sc-pay">Subscribe</button>
      <p class="small muted"><a href="/shipping/#guarantee">Risk-Free Guarantee</a> · <a href="/terms/">Terms</a> · <a href="/privacy/">Privacy</a> · <a href="/contact/">Contact us</a></p>
    </div>
  </form>
  <div class="stack" id="sc-done" hidden tabindex="-1">
    <p class="eyebrow">Subscription started</p>
    <p class="lead" id="sc-done-text"></p>
    <p>To cancel, contact us. There is a 3-payment minimum.</p>
    <p><a class="btn btn-outline" href="/shop/">Back to the shop</a></p>
  </div>
</div></section>`,
  scripts: '<script src="/js/subscribe.js" defer></script>',
};
