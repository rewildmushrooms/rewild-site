// /subscribe/checkout/: shows the server's prices and terms, takes the card with Square's form, starts the subscription.
// Every price, date and line of consent wording comes from /api/sub-checkout. Nothing is worked out here.
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $('#sc-form'); if (!form) return;
  const cart = window.RewildCart;
  const money = (c) => '$' + (c / 100).toFixed(2);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const status = (html) => { const el = $('#sc-status'); el.innerHTML = html; el.hidden = !html; };
  const get = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  if (!cart || !cart.subsOn) { status('Subscriptions are not open yet. <a class="link" href="/shop/">Back to the shop</a>'); return; }

  const state = cart.state();
  // The /energy funnel links here with ?offer=energy63 (one bag of Rewild Energy, monthly). Otherwise it is the cart.
  const offer = new URLSearchParams(location.search).get('offer') === 'energy63' ? 'energy63' : '';
  const items = offer ? [{ id: 'energy', qty: 1, sub: true }] : state.items.map((i) => ({ id: i.id, qty: i.qty, sub: !!i.sub }));
  let freq = offer ? 'monthly' : state.freq || 'monthly';
  if (!offer && state.country === 'US') { status('Subscriptions ship within Canada only. Open your cart to check out with a one-time order.'); return; }
  if (!items.some((i) => i.sub)) { status('There is no subscription in your cart. <a class="link" href="/shop/">Shop mushrooms</a>'); return; }

  // One id per checkout, kept if the page reloads, so a retry can never charge twice.
  const IDKEY = 'rewild_sub_checkout';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''));
  let checkoutId; try { checkoutId = sessionStorage.getItem(IDKEY); } catch (e) {}
  if (!checkoutId) { checkoutId = newId(); try { sessionStorage.setItem(IDKEY, checkoutId); } catch (e) {} }

  const base = () => ({ items, freq, offer: offer || undefined, code: !offer && state.promo ? state.promo.code : undefined, early: get('rewild_early') || undefined });
  async function post(body) {
    const res = await fetch('/api/sub-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Checkout is unavailable right now. Please try again in a minute.'), { quote: data.quote });
    return data;
  }

  let quote = null, card = null, busy = false, asked = 0;
  function show(q) {
    quote = q;
    form.querySelectorAll('input[name=freq]').forEach((r) => { r.checked = r.value === q.freq; r.disabled = !!offer; });
    $('#sc-lines').innerHTML = q.items.map((i) => `<div class="line"><img src="${esc(i.image)}" alt="" width="72" height="72"><div><div class="name">${i.qty} × ${esc(i.name)}</div><div class="sub">${i.sub ? 'Subscription' : 'One time'} · ${esc(i.format)}</div></div><div class="price">${money(i.amount)}</div></div>`).join('') +
      (q.gift ? `<div class="line gift-line"><span></span><div class="name">${esc(q.gift)}</div><div class="price">Free</div></div>` : '');
    $('#sc-totals').innerHTML = `<span>Subtotal</span><span>${money(q.subtotal)}</span>` + q.discounts.map((d) => `<span class="disc">${esc(d.name)}</span><span class="disc">&minus;${money(d.amount)}</span>`).join('') +
      `<span>Shipping</span><span>${q.shipping ? money(q.shipping) : 'Free'}</span><span class="grand">Today</span><span class="grand">${money(q.total)} CAD</span><span>Next charge, ${esc(q.nextChargeText)}</span><span>${money(q.renewal.total)}</span>`;
    const code = state.promo && !offer ? state.promo.code : '';
    $('#sc-code').textContent = q.promoError || (code && q.codeApplied ? `${code} applied${q.replaced ? ' to this order in place of the subscription discount' : ' to your one-time items'}.` : code && q.codeBeaten ? `Your subscription savings beat ${code}, so we used those instead.` : code && q.codeNote === 'minimum' ? `${code} needs a bigger order, so it was not used.` : '');
    $('#sc-consent').innerHTML = q.consent.map((t) => `<span>${esc(t)}</span>`).join('');
    $('#sc-agree').checked = false; // new terms need a new yes
    $('#sc-pay').textContent = `Subscribe · pay ${money(q.total)} today`;
  }
  async function load() {
    const n = ++asked;
    $('#sc-pay').disabled = true;
    const q = await post({ action: 'quote', ...base() });
    if (n !== asked) return null; // a newer choice is on its way
    show(q);
    $('#sc-pay').disabled = !card;
    return q;
  }
  const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('The card form could not load. Please refresh the page.')); document.head.appendChild(s); });

  (async () => {
    try {
      const q = await load();
      form.hidden = false; status('');
      $('#sc-test').hidden = q.square.env === 'live';
      $('#sc-email').value = get('rewild_email');
      await script(q.square.env === 'live' ? 'https://web.squarecdn.com/v1/square.js' : 'https://sandbox.web.squarecdn.com/v1/square.js');
      card = await window.Square.payments(q.square.applicationId, q.square.locationId).card();
      await card.attach('#sc-card');
      $('#sc-pay').disabled = false;
    } catch (e) { if (form.hidden) status(esc(e.message)); else $('#sc-error').textContent = e.message || 'The card form could not load. Please refresh the page.'; }
  })();

  form.addEventListener('change', async (e) => {
    if (e.target.name !== 'freq' || busy) return;
    freq = e.target.value; $('#sc-error').textContent = '';
    try { await load(); } catch (x) { $('#sc-error').textContent = x.message; }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !card || !quote || $('#sc-pay').disabled) return;
    const err = $('#sc-error'); err.textContent = '';
    const v = (k) => form.elements[k].value.trim();
    const need = [['email', 'your email'], ['name', 'your name'], ['line1', 'your street address'], ['city', 'your city'], ['region', 'your province'], ['postal', 'your postal code']].find(([k]) => !v(k));
    if (need) { err.textContent = `Please enter ${need[1]}.`; form.elements[need[0]].focus(); return; }
    if (!$('#sc-agree').checked) { err.textContent = 'Please tick the box to agree to the subscription terms.'; $('#sc-agree').focus(); return; }
    busy = true; const btn = $('#sc-pay'), label = btn.textContent; btn.disabled = true; btn.textContent = 'Starting your subscription…';
    form.querySelectorAll('input[name=freq]').forEach((r) => { r.disabled = true; });
    let fresh = false;
    try {
      const [given, ...rest] = v('name').split(/\s+/);
      const r = await card.tokenize({ amount: (quote.total / 100).toFixed(2), currencyCode: 'CAD', intent: 'CHARGE_AND_STORE', customerInitiated: true, sellerKeyedIn: false, billingContact: { givenName: given, familyName: rest.join(' '), email: v('email'), countryCode: 'CA' } });
      if (r.status !== 'OK') throw new Error((r.errors && r.errors[0] && r.errors[0].message) || 'Please check your card details.');
      let ref; try { const x = JSON.parse(localStorage.getItem('rewild_ref')); if (x && Date.now() - x.at < 30 * 86400000) ref = x.ref; } catch (x) {}
      let utm; try { const x = JSON.parse(localStorage.getItem('rewild_utm')); if (x && Date.now() - x.at < 30 * 86400000) utm = x; } catch (x) {}
      const done = await post({ action: 'pay', ...base(), checkoutId, token: r.token, billingPostal: r.details && r.details.billing ? r.details.billing.postalCode : undefined, total: quote.total, chargeOn: quote.chargeOn, consent: true, website: form.elements.website.value,
        email: v('email'), name: v('name'), phone: v('phone'), address: { line1: v('line1'), line2: v('line2'), city: v('city'), region: v('region'), postal: v('postal') }, ref, utm });
      try { sessionStorage.removeItem(IDKEY); } catch (x) {}
      if (!offer) { state.promo = null; cart.clear(); }
      form.hidden = true;
      $('#sc-done-text').textContent = `Thank you. You paid ${money(done.total)} CAD today. Your next charge is ${money(done.renewalTotal)} on ${done.nextChargeText}.`;
      $('#sc-done').hidden = false; $('#sc-done').focus(); window.scrollTo(0, 0);
      return;
    } catch (x) {
      if (x.quote) { show(x.quote); fresh = true; }
      err.textContent = x.message || 'Something went wrong. Please try again.';
    }
    busy = false; btn.disabled = false; if (!fresh) btn.textContent = label;
    form.querySelectorAll('input[name=freq]').forEach((r) => { r.disabled = !!offer; });
  });
})();
