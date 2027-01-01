// REWILD cart: localStorage cart, drawer UI, destination-aware shipping, promo codes, Square checkout handoff.
// Product + shipping data comes from /js/catalog.js (generated at build from catalog.mjs).
(function () {
  const C = window.REWILD_CATALOG;
  const KEY = 'rewild_cart_v1';
  // Campaign tracking: first-touch UTMs (and the landing page) kept 30 days, sent with signups and orders.
  function campaign() { try { const c = JSON.parse(localStorage.getItem('rewild_utm')); if (c && Date.now() - c.at < 30 * 86400000) return c; } catch (e) {} return null; }
  (function () {
    if (campaign()) return; // first touch wins
    const save = (c) => { try { localStorage.setItem('rewild_utm', JSON.stringify(Object.assign(c, { landing: location.pathname.slice(0, 60), at: Date.now() }))); } catch (e) {} };
    const q = new URLSearchParams(location.search);
    if (q.get('utm_source') || q.get('utm_campaign')) {
      const v = (k) => (q.get(k) || '').replace(/[^\w.\-]/g, '').slice(0, 60);
      return save({ source: v('utm_source'), medium: v('utm_medium'), campaign: v('utm_campaign'), content: v('utm_content') });
    }
    // No UTMs: fall back to the site that sent them (google / organic, instagram / referral...).
    const s = refSource(document.referrer, location.hostname);
    if (s) save({ source: s.source, medium: s.medium, campaign: '', content: '' });
  })();
  // Pure: referrer URL -> { source, medium } or null (own site, payment pages, no referrer).
  function refSource(ref, ownHost) {
    let h; try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return null; }
    const own = String(ownHost || '').toLowerCase().replace(/^www\./, '');
    if (!h || h === own || /(^|\.)(rewildmushrooms\.com|netlify\.app|squareup\.com|square\.link|square\.site|squareupsandbox\.com)$/.test(h)) return null;
    const SEARCH = { google: 1, bing: 1, duckduckgo: 1, yahoo: 1, ecosia: 1, baidu: 1, yandex: 1, startpage: 1, qwant: 1 };
    const ALIAS = { 't.co': 'twitter', 'x.com': 'twitter', 'lnkd.in': 'linkedin', 'youtu.be': 'youtube', 'linktr.ee': 'linktree', 'search.brave.com': 'brave' };
    const parts = h.split('.');
    let name = ALIAS[h] || (parts.length > 1 ? parts[parts.length - 2] : h);
    if (/^(co|com|org|net|gov|ac)$/.test(name) && parts.length > 2) name = parts[parts.length - 3]; // google.co.uk
    name = name.replace(/[^\w.\-]/g, '').slice(0, 40);
    return { source: name, medium: SEARCH[name] || name === 'brave' ? 'organic' : 'referral' };
  }
  function partnerRef() { try { const r = JSON.parse(localStorage.getItem('rewild_ref')); if (r && r.ref && Date.now() - r.at < 30 * 86400000) return r.ref; } catch (e) {} return undefined; }
  const byId = Object.fromEntries(C.products.map((p) => [p.id, p]));
  const money = (c) => '$' + (c / 100).toFixed(c % 100 === 0 ? 0 : 2);
  // GA4 ecommerce events (CAD). Does nothing if Google Analytics is not on the page.
  const gaItem = (id, qty) => ({ item_id: id, item_name: byId[id] ? byId[id].name : id, price: byId[id] ? byId[id].price / 100 : 0, quantity: qty || 1 });
  function ga(name, items, extra) {
    if (!window.gtag) return;
    const value = items.reduce((a, i) => a + i.price * i.quantity, 0);
    window.gtag('event', name, Object.assign({ currency: 'CAD', value: Math.round(value * 100) / 100, items }, extra || {}));
  }

  const store = {
    read() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.items)) return s; } catch (e) {}
      return { items: [], country: 'CA' };
    },
    write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} },
  };
  let state = store.read();
  if (state.country === 'LOCAL') state.country = 'CA'; // local pickup retired
  state.items = state.items.filter((i) => byId[i.id]);

  // Prices come from /js/pricing.js, the same engine the checkout uses.
  const P = window.REWILD_PRICING;
  const catalog = { byId, shipping: C.shipping };
  // Flash sale (see pricing.mjs SALES): the early-access key comes from sale.js; the checkout checks it again.
  const earlyKey = () => { try { return localStorage.getItem('rewild_early') || ''; } catch (e) { return ''; } };
  const sale = () => (P.activeSale ? P.activeSale(Date.now(), !!earlyKey()) : null);
  const cap = () => { const s = sale(); return s ? s.maxEach : 20; };
  // Subscribe & save: on for everyone once live; before that only after opening the site with ?subs=preview (?subs=off ends it).
  const subsOn = (() => {
    if (window.REWILD_SUBS_LIVE) return true;
    try {
      const v = new URLSearchParams(location.search).get('subs');
      if (v === 'preview') localStorage.setItem('rewild_subs', 'preview'); else if (v === 'off') localStorage.removeItem('rewild_subs');
      return localStorage.getItem('rewild_subs') === 'preview';
    } catch (e) { return false; }
  })();
  const S = P.SUBSCRIBE;
  const canSub = (id) => subsOn && state.country === 'CA' && S.ids.includes(id);
  const freq = () => (S.freqs[state.freq] ? state.freq : 'monthly');
  function quote() {
    const promo = state.promo && !state.promo.pending ? state.promo : null;
    if (subsOn) return P.priceMixed(state.items, state.country, catalog, { promo, sale: sale(), addon: !!state.addon, freq: freq() });
    return P.priceCart(state.items, state.country, catalog, promo, !!state.addon, sale());
  }
  window.addEventListener('rewild:sale', () => render());
  window.addEventListener('rewild:sale-left', () => render());
  window.addEventListener('rewild:stock', () => render());

  function save() { store.write(state); render(); }
  function count() { return state.items.reduce((a, i) => a + i.qty, 0); }

  const soldOut = (id) => !!(window.RewildStock && window.RewildStock.status(id) === 'out');
  function add(id, qty, sub) { // sub: true / false when the shopper chose; otherwise a new item starts as a subscription
    if (soldOut(id)) { toast(`${byId[id] ? byId[id].name : 'That product'} is sold out right now.`); return; }
    qty = Math.max(1, Math.min(cap(), parseInt(qty, 10) || 1));
    const ex = state.items.find((i) => i.id === id);
    if (ex) ex.qty = Math.min(cap(), ex.qty + qty); else state.items.push({ id, qty });
    if (subsOn && S.ids.includes(id) && (!ex || sub !== undefined)) state.items.find((i) => i.id === id).sub = sub !== false;
    save();
  }
  function setQty(id, qty) {
    qty = parseInt(qty, 10) || 0;
    const before = (state.items.find((i) => i.id === id) || {}).qty || 0;
    if (qty < before) ga('remove_from_cart', [gaItem(id, before - Math.max(0, qty))]);
    if (qty <= 0) state.items = state.items.filter((i) => i.id !== id);
    else { const ex = state.items.find((i) => i.id === id); if (ex) ex.qty = Math.min(cap(), qty); }
    save();
  }

  const $ = (s, r = document) => r.querySelector(s);
  const drawer = () => document.documentElement;

  function open() {
    drawer().classList.add('drawer-open');
    if (state.items.length) ga('view_cart', state.items.map((i) => gaItem(i.id, i.qty)));
    $('#cart-drawer').setAttribute('aria-hidden', 'false');
    setTimeout(() => $('#cart-close') && $('#cart-close').focus(), 50);
  }
  function close() {
    drawer().classList.remove('drawer-open');
    $('#cart-drawer').classList.remove('step-email');
    $('#cart-drawer').setAttribute('aria-hidden', 'true');
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  // Delivery choice for the subscription items in the cart.
  function freqHtml(q) {
    const now = q.replaced ? `${esc(q.discountName)} saves you more, so it replaces the subscription discount today.` : `${q.subscription.percent}% off your subscription items.`;
    const more = q.subscription.units < S.multi.minUnits ? ` Subscribe to 2 or more and get ${S.multi.percent}% more off.` : '';
    return `<fieldset class="sub-freq"><legend>Deliver my subscription</legend><div class="dest">${Object.entries(S.freqs).map(([k, f]) => `<label><input type="radio" name="sub-freq" value="${k}"${k === q.subscription.freq ? ' checked' : ''}> ${f.label}</label>`).join('')}</div>
      <p class="small">${now}${more} Then ${money(q.renewal.total)} ${S.freqs[q.subscription.freq].every}, shipping included.</p>
      <p class="small muted">${S.minPayments}-delivery minimum, then pause or skip anytime. Stay 5 deliveries and your discount goes up ${S.loyalty.percent}% for good.</p></fieldset>`;
  }

  function render() {
    document.querySelectorAll('.cart-count').forEach((el) => { el.textContent = count(); el.dataset.count = count(); });
    const body = $('#cart-lines'); if (!body) return;
    const q = quote();
    if (state.items.length === 0) {
      body.innerHTML = '<div class="empty"><p>Your cart is empty.</p><p style="margin-top:16px"><a class="btn btn-outline" href="/shop/">Shop mushrooms</a></p><p class="small muted" style="margin-top:12px">Not sure where to start? <a class="link" href="/build-your-stack/">Build your stack</a>.</p></div>';
    } else {
      const saleLine = (id) => (q.sale ? q.lines.find((l) => l.id === id && l.saleUnit != null) : null);
      const subLine = (p, i) => (canSub(p.id) ? `<label class="line-sub"><input type="checkbox" data-sub-toggle="${p.id}"${i.sub ? ' checked' : ''}> Subscribe &amp; save</label>` : '');
      const lineHtml = (p, i) => `<div class="line"><img src="${p.image}" alt="" width="72" height="72">
          <div><div class="name">${esc(p.name)}</div><div class="sub">${esc(p.format)}</div>
          <div class="row" style="gap:12px;margin-top:6px"><div class="qty" role="group" aria-label="Quantity for ${esc(p.name)}">
          <button type="button" data-dec="${p.id}" aria-label="Decrease">&minus;</button><input type="number" min="0" max="20" value="${i.qty}" data-qty="${p.id}" aria-label="Quantity"><button type="button" data-inc="${p.id}" aria-label="Increase">+</button></div>
          <button type="button" class="remove" data-remove="${p.id}">Remove</button></div>${subLine(p, i)}</div>
          <div class="price">${saleLine(p.id) ? `<s class="muted">${money(saleLine(p.id).listUnit * i.qty)}</s><br>${money(saleLine(p.id).saleUnit * i.qty)}` : money(p.price * i.qty)}</div></div>`;
      const gift = byId[P.OFFERS.freeGift.id];
      const sg = q.subscription ? null : P.suggestion(state.items, catalog, q.sale);
      body.innerHTML = state.items.map((i) => lineHtml(byId[i.id], i)).join('') +
        (q.gift ? `<div class="line gift-line"><img src="${gift.image}" alt="" width="72" height="72"><div><div class="name">Free gift: ${esc(gift.name)}</div><div class="sub">Yours free on orders of $200 or more</div></div><div class="price">Free</div></div>` : '') +
        (sg ? `<div class="sugg"><div><b>${esc(sg.text)}</b><span>${esc(sg.sub)}</span></div><button type="button" class="btn btn-outline small" data-sugg="${esc(sg.kind)}" data-sugg-add="${esc(sg.add)}" data-sugg-swap="${esc((sg.swap || []).join(','))}">${esc(sg.cta)}</button></div>` : '') + (q.subscription ? freqHtml(q) : '');
    }
    document.querySelectorAll('input[name=dest]').forEach((r) => { r.checked = r.value === state.country; });
    const prog = $('#cart-progress');
    if (prog) {
      if (state.items.length) {
        prog.hidden = false;
        const done = q.sale ? (q.sale.tierOn ? `You unlocked ${q.sale.percent}% off everything${q.quoted ? '' : ' + free shipping'}.` : q.quoted ? `${q.sale.label} prices applied.` : 'You get free shipping.') : q.quoted ? 'You get a free tincture with this order.' : 'You get free shipping and a free tincture.';
        prog.querySelector('p').textContent = !q.next ? done : q.next.kind === 'shipping' ? `${money(q.next.short)} away from free shipping in Canada.` : q.next.kind === 'tier' ? `Add ${money(q.next.short)} more (at regular prices) to get ${q.next.percent}% off your whole order.` : `${money(q.next.short)} away from a free Rewild Energy Tincture.`;
        prog.querySelector('.progress span').style.width = (q.next ? q.next.pct : 100) + '%';
      } else prog.hidden = true;
    }
    $('#cart-drawer').classList.toggle('has-sub', !!q.subscription);
    const shipTxt = !state.items.length ? 'n/a' : q.quoted ? 'Quoted by email' : state.country === 'LOCAL' ? 'Free (local)' : (q.free ? 'Free' : money(q.shipping));
    const p = state.promo;
    $('#cart-totals').innerHTML = `<span>Subtotal</span><span>${money(q.itemsTotal)}</span>` +
      (q.discounts || (q.discount ? [{ name: q.discountName, amount: q.discount }] : [])).map((d) => `<span class="disc">${esc(d.name)}</span><span class="disc">&minus;${money(d.amount)}</span>`).join('') +
      (q.addonApplied ? `<span>Tincture add-on (15% off)</span><span>${money(q.addonUnit)}</span>` : '') +
      (q.gift ? `<span class="disc">Free tincture</span><span class="disc">Free</span>` : '') +
      `<span>Shipping</span><span>${shipTxt}</span>` +
      `<span class="grand">Total</span><span class="grand">${money(q.total)}${q.quoted && state.items.length ? ' + shipping' : ''}</span>` +
      (q.savings > 0 ? `<span class="saved">You save</span><span class="saved">${money(q.savings)}</span>` : '');
    const pm = $('#promo-msg');
    if (pm) {
      pm.className = 'small';
      if (q.sale) pm.innerHTML = `<b>${q.sale.label}: ${q.sale.percent}% off everything${q.sale.tier && !q.sale.tierOn ? ` (${q.sale.tier.percent}% off orders of $${q.sale.tier.at / 100}+)` : ''}.</b> Codes are paused until it ends.${q.sale.maxEach < 99 ? ` Limit ${q.sale.maxEach} of each per order.` : ''}`;
      else if (!p) pm.innerHTML = '';
      else if (p.pending) pm.innerHTML = `${esc(p.code)} will be checked at checkout. <button type="button" class="link-btn" data-promo-remove>Remove</button>`;
      else if (q.codeNote === 'minimum') { pm.className = 'small err'; pm.innerHTML = `${esc(p.code)} needs an order of ${money(p.minimumAmount)} or more. <button type="button" class="link-btn" data-promo-remove>Remove</button>`; }
      else if (q.subscription && q.codeBeaten) pm.innerHTML = `<b>Best deal applied.</b> Your subscription savings beat ${esc(p.code)}, and codes don't stack, so we used those instead. <button type="button" class="link-btn" data-promo-remove>Remove code</button>`;
      else if (q.subscription) pm.innerHTML = `<b>${esc(p.code)} applied${q.replaced ? ' to this order in place of the subscription discount' : ' to your one-time items'}.</b> <button type="button" class="link-btn" data-promo-remove>Remove</button>`;
      else if (q.codeBeaten && q.bundleKept && !q.stockUpSaving) pm.innerHTML = `<b>Your bundle price stays.</b> Codes don't stack on the Duo or the All Four set because they're already discounted. <button type="button" class="link-btn" data-promo-remove>Remove code</button>`;
      else if (q.codeBeaten) pm.innerHTML = `<b>Best deal applied.</b> Your bundle and stock-up savings save you more than ${esc(p.code)}, so we used those instead. <button type="button" class="link-btn" data-promo-remove>Remove code</button>`;
      else pm.innerHTML = `<b>${esc(p.code)} applied: ${p.percentOff ? p.percentOff + '% off' : money(p.amountOff) + ' off'}.</b>${q.bundleKept ? ' Bundles keep their own price (codes don\'t stack on them).' : q.stockUpSaving || (q.bags >= 2) ? ' It saves you more than the stock-up savings, so we used it instead.' : ''} <button type="button" class="link-btn" data-promo-remove>Remove</button>`;
    }
    const pn = $('#cart-pay-note'); if (pn && subsOn) pn.textContent = q.subscription ? 'Secure payment by Square. Subscriptions are paid by credit or debit card.' : 'Secure payment by Square. Cards, Apple Pay and Google Pay.';
    const news = $('#cart-news'); if (news) news.checked = !!state.newsletter;
    const aw = $('#addon-wrap');
    if (aw) {
      aw.hidden = !q.addonEligible;
      const cb = $('#co-addon'); if (cb) cb.checked = !!state.addon && q.addonEligible;
      const lt = $('#addon-text'); if (lt) lt.innerHTML = `<b>Add a Rewild Energy Tincture for ${money(q.addonUnit)}</b> <s>${money(q.addonFull)}</s><br>Save 15%. Alcohol-free CordyFuel™ Cordyceps, for on the go.`;
    }
    const ct = $('#co-total'); if (ct) ct.textContent = `${count() + (q.addonApplied ? 1 : 0) + (q.gift ? 1 : 0)} item${count() === 1 && !q.addonApplied && !q.gift ? '' : 's'} · ${money(q.total)} CAD${q.quoted ? ' + shipping' : ''}${q.savings > 0 ? ` · you save ${money(q.savings)}` : ''}`;
    if (!state.items.length) $('#cart-drawer').classList.remove('step-email');
    $('#cart-ship-note').textContent = state.country === 'US' ? 'US shipping and duties vary by parcel. After you order, we email a quote you can pay online before we ship.' : state.country === 'LOCAL' ? 'Nelson and the Slocan Valley only. Pick up Wednesdays 5 to 6pm, or we deliver by arrangement. We email you after you order to set it up.' : '';
    if (subsOn && state.country === 'US' && state.items.some((i) => i.sub)) $('#cart-ship-note').textContent += ' Subscriptions ship within Canada only, so this is a one-time order.';
    // Launch party limits: per-order cap and stock left
    const err0 = $('#cart-error');
    const left = window.RewildSale && window.RewildSale.left();
    let block = '';
    if (q.sale && q.overCap && q.overCap.length) block = `${q.sale.label} limit: ${q.sale.maxEach} of each product per order (bundles count what's inside). Please lower ${q.overCap.map((id) => byId[id] ? byId[id].word || byId[id].name : id).join(', ')}.`;
    else if (q.sale && left) { const short = Object.keys(q.units || {}).find((id) => id in left && q.units[id] > left[id]); if (short) block = left[short] === 0 ? `${byId[short].word || byId[short].name} is sold out at the ${q.sale.label.toLowerCase()} price. Please remove it.` : `Only ${left[short]} ${byId[short].word || byId[short].name} left at the ${q.sale.label.toLowerCase()} price.`; }
    // Live stock: a sold-out product in the cart (added before it sold out) blocks checkout.
    if (!block) { const gone = state.items.find((i) => soldOut(i.id)); if (gone) block = `${byId[gone.id] ? byId[gone.id].name : 'One item'} is sold out right now. Please remove it to check out.`; }
    if (err0 && (block || err0.dataset.sale)) { err0.textContent = block; if (block) err0.dataset.sale = '1'; else delete err0.dataset.sale; }
    $('#checkout-btn').disabled = state.items.length === 0 || !!block;
  }

  // Step 1: email (+ optional marketing consent), then Square.
  function emailStep() {
    if (!state.items.length) return;
    if (quote().subscription) { ga('begin_checkout', state.items.map((i) => gaItem(i.id, i.qty)), { subscription: freq() }); window.location.href = '/subscribe/checkout/'; return; }
    const d = $('#cart-drawer'); d.classList.add('step-email');
    const e = $('#co-email'); if (e && !e.value) { try { e.value = localStorage.getItem('rewild_email') || ''; } catch (x) {} }
    setTimeout(() => e && e.focus(), 60);
  }
  async function checkout(btn) {
    const err = $('#cart-error'); err.textContent = '';
    const email = ($('#co-email').value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Please enter a valid email so we can send your confirmation.'; $('#co-email').focus(); return; }
    try { localStorage.setItem('rewild_email', email); } catch (x) {}
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Opening secure checkout…';
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, items: state.items, country: state.country, code: state.promo && !state.promo.pending ? state.promo.code : undefined, ref: partnerRef(), utm: campaign() || undefined, newsletter: !!state.newsletter, addon: !!state.addon && quote().addonEligible, early: earlyKey() || undefined }) });
      let data = {};
      try { data = await res.json(); } catch (x) {}
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable right now. Please try again in a minute.');
      try { localStorage.setItem('rewild_last_order', data.orderId || ''); } catch (x) {}
      ga('begin_checkout', state.items.map((i) => gaItem(i.id, i.qty)), state.promo && !state.promo.pending ? { coupon: state.promo.code } : {});
      if (window.gtag) window.gtag('event', 'checkout_email_capture', { consent: !!state.newsletter });
      window.location.href = data.url;
    } catch (e) {
      err.textContent = e.message; btn.disabled = false; btn.textContent = label;
    }
  }

  async function applyCode(code, quiet) {
    code = String(code || '').trim().toUpperCase();
    if (!code) return;
    const pm = $('#promo-msg');
    if (!state.items.length) { state.promo = { code, pending: true }; save(); return; }
    if (pm && !quiet) { pm.className = 'small'; pm.textContent = 'Checking…'; }
    try {
      const res = await fetch('/api/promo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, items: state.items, country: state.country, early: earlyKey() || undefined }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not check that code.');
      state.promo = { code: data.code, percentOff: data.percentOff, amountOff: data.amountOff, minimumAmount: data.minimumAmount };
      const inp = $('#promo-code'); if (inp) inp.value = '';
      save();
    } catch (e) {
      if (state.promo && state.promo.code === code) state.promo = null;
      save();
      if (pm) { pm.className = 'small err'; pm.textContent = e.message; }
    }
  }

  function toast(msg) {
    let t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a'); if (!t) return;
    if (t.matches('[data-open-cart]')) { e.preventDefault(); open(); }
    else if (t.matches('#cart-close') || t.matches('.drawer-backdrop')) close();
    else if (t.dataset.add) {
      const qtyEl = t.dataset.qtyFrom ? document.querySelector(t.dataset.qtyFrom) : null;
      const q = Math.max(1, Math.min(20, parseInt(qtyEl ? qtyEl.value : 1, 10) || 1));
      const box = document.querySelector(`[data-sub-box="${t.dataset.add}"]`);
      const pick = subsOn && box && canSub(t.dataset.add) ? (box.querySelector('input[type=radio]:checked') || {}).value : '';
      if (pick === 'sub') state.freq = box.querySelector('select').value;
      add(t.dataset.add, q, pick ? pick === 'sub' : undefined);
      ga('add_to_cart', [gaItem(t.dataset.add, q)]);
      open();
    }
    else if (t.dataset.addMany) {
      const ids = t.dataset.addMany.split(',').filter((id) => byId[id]);
      ids.forEach((id) => add(id, 1)); ga('add_to_cart', ids.map((id) => gaItem(id, 1))); open();
    }
    else if (t.dataset.inc) setQty(t.dataset.inc, (state.items.find((i) => i.id === t.dataset.inc)?.qty || 0) + 1);
    else if (t.dataset.dec) setQty(t.dataset.dec, (state.items.find((i) => i.id === t.dataset.dec)?.qty || 0) - 1);
    else if (t.dataset.remove) setQty(t.dataset.remove, 0);
    else if (t.id === 'checkout-btn') emailStep();
    else if (t.id === 'co-back') $('#cart-drawer').classList.remove('step-email');
    else if (t.matches('[data-promo-remove]')) { state.promo = null; save(); }
    else if (t.dataset.sugg) {
      if (t.dataset.sugg === 'all4') {
        (t.dataset.suggSwap || '').split(',').filter(Boolean).forEach((id) => setQty(id, (state.items.find((i) => i.id === id)?.qty || 0) - 1));
      }
      add(t.dataset.suggAdd, 1); ga('add_to_cart', [gaItem(t.dataset.suggAdd, 1)], { promotion_name: t.dataset.sugg === 'all4' ? 'cart_upgrade_all4' : 'cart_pairs_well' });
    }
  });
  document.addEventListener('click', (e) => { if (e.target.classList && e.target.classList.contains('drawer-backdrop')) close(); });
  document.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.qty) setQty(e.target.dataset.qty, e.target.value);
    if (e.target.name === 'dest') { state.country = e.target.value === 'US' ? 'US' : 'CA'; save(); }
    if (e.target.dataset && e.target.dataset.subToggle) { const it = state.items.find((i) => i.id === e.target.dataset.subToggle); if (it) { it.sub = e.target.checked; save(); } }
    if (e.target.name === 'sub-freq') { state.freq = e.target.value; save(); }
    if (e.target.id === 'co-addon') { state.addon = !!e.target.checked; save(); if (state.addon) ga('add_to_cart', [gaItem('tincture', 1)], { promotion_name: 'checkout_addon' }); }
    if (e.target.id === 'cart-news') { state.newsletter = e.target.checked; save(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer().classList.contains('drawer-open')) close(); });

  // Product page quantity steppers
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qty-step]'); if (!b) return;
    const input = document.querySelector(b.dataset.target); if (!input) return;
    input.value = Math.max(1, Math.min(20, (parseInt(input.value, 10) || 1) + Number(b.dataset.qtyStep)));
  });

  // Learn dropdown
  document.querySelectorAll('.nav-toggle').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation(); const g = b.closest('.nav-group'); const o = g.classList.toggle('open'); b.setAttribute('aria-expanded', o);
  }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-group')) document.querySelectorAll('.nav-group.open').forEach((g) => { g.classList.remove('open'); g.querySelector('.nav-toggle').setAttribute('aria-expanded', 'false'); }); });

  // Mobile menu
  const mb = $('#menu-btn');
  // Mobile menu: cap its height to the space below the header so long menus scroll inside.
  const fitNav = () => { const n = $('#site-nav'); if (n && n.classList.contains('open')) n.style.maxHeight = Math.max(200, innerHeight - n.getBoundingClientRect().top) + 'px'; };
  if (mb) mb.addEventListener('click', () => { const n = $('#site-nav'); const o = n.classList.toggle('open'); mb.setAttribute('aria-expanded', o); if (o) fitNav(); else n.style.maxHeight = ''; });
  addEventListener('resize', fitNav);
  // Back to top (phones): shows after about two screens of scrolling.
  const tt = $('#to-top');
  if (tt) {
    let shown = false;
    const onScroll = () => { const s = scrollY > innerHeight * 2; if (s !== shown) { shown = s; tt.classList.toggle('show', s); } };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    tt.addEventListener('click', () => { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  }

  // Newsletter forms
  document.querySelectorAll('form[data-subscribe]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = f.querySelector('[data-msg]'); const btn = f.querySelector('button');
    btn.disabled = true;
    try {
      const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign(Object.fromEntries(new FormData(f)), { utm: campaign() || undefined, page: location.pathname })) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      f.reset(); msg.textContent = 'Welcome, Rewilder. Check your inbox.';
      if (window.gtag) window.gtag('event', 'sign_up', { method: f.dataset.method || 'footer' });
    } catch (err) { msg.textContent = err.message || 'Something went wrong. Please try again.'; }
    btn.disabled = false;
  }));

  // Gallery thumbnails
  document.querySelectorAll('[data-thumb]').forEach((b) => b.addEventListener('click', () => {
    const main = document.querySelector('#gallery-main');
    main.src = b.dataset.thumb; main.alt = b.dataset.alt || main.alt;
    main.classList.toggle('contain', b.dataset.thumb.includes('/label-'));
    document.querySelectorAll('[data-thumb]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));

  const es = $('#email-step');
  if (es) es.addEventListener('submit', (e) => { e.preventDefault(); checkout($('#co-continue')); });
  const pf = $('#promo-form');
  if (pf) pf.addEventListener('submit', (e) => { e.preventDefault(); applyCode($('#promo-code').value); });
  // Partner share links like /?ref=sean credit that partner for 30 days (no discount).
  const urlRef = new URLSearchParams(location.search).get('ref');
  if (urlRef && /^[a-z0-9_-]{2,30}$/i.test(urlRef)) { try { localStorage.setItem('rewild_ref', JSON.stringify({ ref: urlRef.toLowerCase(), at: Date.now() })); } catch (e) {} }
  // Shareable links like /shop/?code=SEAN20 apply the code automatically.
  const urlCode = new URLSearchParams(location.search).get('code');
  if (urlCode) setTimeout(() => {
    applyCode(urlCode, true);
    const c = urlCode.toUpperCase();
    // Friend codes (refer a friend) get a friendlier welcome that says who sent them.
    if (/^[A-Z]{2,10}-[A-Z2-9]{4}$/.test(c)) {
      fetch('/api/refer?code=' + encodeURIComponent(c)).then((r) => (r.ok ? r.json() : null)).then((d) => {
        const who = d && d.first ? d.first : 'A friend';
        const t = $('#toast'); if (!t) return;
        t.textContent = `${who} sent you $20 off your first order of $75 or more. It's saved in your cart.`;
        t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 6000);
      }).catch(() => toast(c + ' will be applied in your cart.'));
    } else toast(c + ' will be applied in your cart.');
  }, 200);
  // Email links like /shop/?cart=energy,tincture put that stack in the cart (if not there already) and open it.
  const urlCart = new URLSearchParams(location.search).get('cart');
  if (urlCart) setTimeout(() => { urlCart.split(',').map((x) => x.trim().split(':')).forEach(([id, q]) => { if (!byId[id]) return; const ex = state.items.find((i) => i.id === id); if (!ex) add(id, q || 1); else if (Number(q) > ex.qty) setQty(id, Number(q)); }); open(); }, 150);
  // A code saved before items were added gets checked once there is something in the cart.
  const recheck = () => { if (state.promo && state.promo.pending && state.items.length) applyCode(state.promo.code, true); };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-add],[data-add-many],[data-open-cart]')) setTimeout(recheck, 50); });

  if (new URLSearchParams(location.search).get('checkout') === 'cancelled') setTimeout(() => toast('Checkout cancelled. Your cart is saved.'), 300);

  // Product page: Subscribe & save box (stays hidden until subscriptions are on).
  document.querySelectorAll('[data-sub-box]').forEach((box) => {
    if (!subsOn || !S.ids.includes(box.dataset.subBox)) return;
    const qty = $('#qty'), sel = box.querySelector('select');
    sel.value = freq();
    const paint = () => {
      const n = Math.max(1, parseInt(qty && qty.value, 10) || 1), one = byId[box.dataset.subBox].price * n;
      const s = P.priceSubscription([{ id: box.dataset.subBox, qty: n }], sel.value, catalog);
      box.querySelector('[data-sub-pct]').textContent = `Subscribe & save ${s.percent}%`;
      box.querySelector('[data-sub-price]').textContent = money(s.products);
      box.querySelector('[data-once-price]').textContent = money(one);
      box.classList.toggle('is-once', box.querySelector('input[value=once]').checked);
    };
    box.addEventListener('change', paint); if (qty) qty.addEventListener('change', paint);
    document.addEventListener('click', (e) => { if (e.target.closest('[data-qty-step]')) setTimeout(paint, 0); });
    paint(); box.hidden = false;
  });

  // Product page: view_item
  const pageAdd = document.querySelector('[data-add][data-qty-from]');
  if (pageAdd && byId[pageAdd.dataset.add]) ga('view_item', [gaItem(pageAdd.dataset.add, 1)]);

  // Welcome popup: once per visitor (14 days after "No thanks", never after signing up).
  (function () {
    const pop = $('#join-pop'); if (!pop) return;
    const KEYP = 'rewild_pop';
    let st = {}; try { st = JSON.parse(localStorage.getItem(KEYP)) || {}; } catch (e) {}
    const path = location.pathname;
    const skip = st.joined || (st.closed && Date.now() - st.closed < 14 * 86400000) || /^\/(hq|order-confirmed|build-your-stack|contact|privacy|terms|rewild)\b/.test(path) || /[?&](cart|code|checkout)=/.test(location.search) || navigator.webdriver;
    if (skip) return;
    let shown = false, last = null;
    const save = (k) => { st[k] = Date.now(); try { localStorage.setItem(KEYP, JSON.stringify(st)); } catch (e) {} };
    function show() {
      if (shown || document.documentElement.classList.contains('drawer-open')) return;
      shown = true; last = document.activeElement; pop.hidden = false;
      setTimeout(() => $('#pop-email').focus(), 80);
      if (window.gtag) window.gtag('event', 'popup_view');
    }
    function hide(record) { pop.hidden = true; if (record) save('closed'); if (last && last.focus) last.focus(); }
    pop.addEventListener('click', (e) => { if (e.target.closest('[data-pop-close]')) hide(true); });
    document.addEventListener('keydown', (e) => { if (!pop.hidden && e.key === 'Escape') hide(true); });
    const timer = setTimeout(show, 12000);
    const onScroll = () => { if (window.scrollY > (document.body.scrollHeight - innerHeight) * 0.5) { window.removeEventListener('scroll', onScroll); clearTimeout(timer); show(); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    $('#pop-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, msg = f.querySelector('.pop-msg'), btn = f.querySelector('button[type=submit]');
      const email = f.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = 'Please enter a valid email.'; return; }
      btn.disabled = true; msg.textContent = '';
      try {
        const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, website: f.website.value, source: 'popup', utm: campaign() || undefined, page: location.pathname }) });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
        save('joined'); try { localStorage.setItem('rewild_email', email); } catch (x) {}
        f.querySelector('h2').textContent = "You're in. Welcome, Rewilder.";
        f.querySelector('p:not(.eyebrow)').textContent = 'Check your inbox. Your 20% off code is on its way.';
        f.email.hidden = true; btn.hidden = true; f.querySelector('.pop-fine').hidden = true;
        if (window.gtag) window.gtag('event', 'sign_up', { method: 'popup' });
        setTimeout(() => hide(false), 3500);
      } catch (err) { msg.textContent = err.message; btn.disabled = false; }
    });
  })();

  window.RewildCart = { add, setQty, open, close, clear() { state.items = []; save(); }, state: () => state, subsOn };
  render();
})();

// Video testimonials: load the YouTube player only when someone clicks play.
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-yt]');
  if (!b || b.querySelector('iframe')) return;
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.dataset.yt) + '?autoplay=1&rel=0&modestbranding=1';
  f.title = b.getAttribute('aria-label') || 'Video';
  f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  b.replaceChildren(f);
});
