// Dialogs, hover effects, buy button, rotating testimonials, post-purchase upsell, attribution. No framework.
(function () {
  var q = new URLSearchParams(location.search);
  // Attribution: this URL first, then the previous page on our own site (people hop from the
  // LinkedIn landing page to another list), then the last tagged visit in the past 30 days.
  var pick = function (p) { return { utm_source: p.get('utm_source') || '', utm_campaign: p.get('utm_campaign') || '', utm_content: p.get('utm_content') || '' }; };
  var attribution = pick(q);
  attribution.ref = q.get('ref') || document.referrer || '';
  if (!attribution.utm_source && !attribution.utm_campaign && document.referrer) {
    try {
      var r = new URL(document.referrer);
      if (r.hostname === location.hostname) { var fromRef = pick(r.searchParams); if (fromRef.utm_source || fromRef.utm_campaign) { fromRef.ref = attribution.ref; attribution = fromRef; } }
    } catch (e) {}
  }
  try {
    var saved = JSON.parse(localStorage.getItem('ci_attr') || sessionStorage.getItem('ci_attr') || 'null');
    var fresh = saved && saved.t && Date.now() - saved.t < 30 * 864e5;
    if (attribution.utm_source || attribution.utm_campaign) {
      attribution.t = Date.now();
      localStorage.setItem('ci_attr', JSON.stringify(attribution));
    } else if (fresh) {
      attribution = { utm_source: saved.utm_source, utm_campaign: saved.utm_campaign, utm_content: saved.utm_content, ref: saved.ref || attribution.ref };
    }
  } catch (e) {}
  delete attribution.t;

  // Count the visit for Mission Control (page + LinkedIn tag only, no cookies).
  try {
    if (!/^\/(dashboard|thanks|welcome)/.test(location.pathname)) {
      fetch('/api/dash?op=visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: location.pathname.replace(/\/$/, '') || '/', utm_source: attribution.utm_source, utm_campaign: attribution.utm_campaign }) }).catch(function () {});
    }
  } catch (e) {}

  // First-party funnel (site_events): view, sheet opened, FAQ opened, checkout started. Random visitor id, no cookies.
  var vid = '';
  try { vid = localStorage.getItem('ci_v') || ''; if (!vid) { vid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('ci_v', vid); } } catch (e) {}
  var slugHere = (location.pathname.split('/')[1] || '');
  function trackEv(name, slug) {
    try {
      if (/^\/(dashboard)/.test(location.pathname) || location.hostname === 'localhost') return;
      fetch('/api/track', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: name, path: location.pathname.replace(/\/$/, '') || '/', slug: slug || slugHere || null, utm_source: attribution.utm_source, utm_campaign: attribution.utm_campaign, utm_content: attribution.utm_content, ref: document.referrer, device: matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop', v: vid }) }).catch(function () {});
    } catch (e) {}
  }
  if (!/^\/(thanks|welcome)/.test(location.pathname)) trackEv('view');
  // Which list gets clicked from the hubs (home doors, region/sector/stage tiles, chips, the stage ladder).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.tile, a.chip, a.stagestep, a.rg, a.door');
    if (!a) return;
    var to = (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0].split('/')[1] || '';
    if (to) trackEv(a.classList.contains('door') ? 'hub_click' : 'list_click', to);
  }, true);
  document.addEventListener('toggle', function (e) { if (e.target.tagName === 'DETAILS' && e.target.open && e.target.closest('.faq')) trackEv('faq_open'); }, true);

  var toast = document.getElementById('toast');
  function say(msg, ms) {
    if (!toast) return alert(msg);
    toast.textContent = msg;
    toast.style.display = 'block';
    clearTimeout(say.t);
    say.t = setTimeout(function () { toast.style.display = 'none'; }, ms || 4000);
  }

  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      return r.text().then(function (t) {
        var j;
        try { j = JSON.parse(t); } catch (e) { throw new Error('Checkout is not available on this server (no API). Use the deployed site, or run "npm run dev:api" locally.'); }
        if (!r.ok) throw new Error(j.error || 'Something went wrong');
        return j;
      });
    });
  }

  // ---- keep the value stack inside its box: only if a list has long text, shrink the bullets a little (spacing never changes) ----
  function fitValue() {
    var v = document.querySelector('.offer.main:not(.after) .valueCol');
    if (!v) return;
    var items = v.querySelectorAll('.checks li');
    items.forEach(function (li) { li.style.fontSize = ''; });
    if (innerWidth < 901) return;
    var fs = 15.5;
    while (v.scrollHeight > v.clientHeight + 1 && fs > 12) {
      fs -= 0.5;
      items.forEach(function (li) { li.style.fontSize = fs + 'px'; });
    }
  }
  fitValue();
  window.addEventListener('resize', fitValue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitValue);

  // ---- mobile: a buy bar stays at the bottom until the real buy button is on screen ----
  var stickyBar = document.getElementById('stickybuy'), buyTarget = document.querySelector('.offer.main .valueCol .buy');
  if (stickyBar && buyTarget && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { stickyBar.classList.toggle('show', !es[0].isIntersecting); }).observe(buyTarget);
  }

  // ---- dialogs: other lists + the spreadsheet ----
  var openDialog = null;
  function openD(d) {
    if (!d) return;
    if (openDialog && openDialog !== d) openDialog.close();
    openDialog = d;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    var sc = d.querySelector('.grid-wrap, .offer'); if (sc) sc.scrollTop = 0;
  }
  function closeD() { if (openDialog) { openDialog.close(); openDialog = null; } }
  document.addEventListener('click', function (ev) {
    var o = ev.target.closest('[data-open]');
    if (o) { ev.preventDefault(); openD(document.getElementById('p-' + o.getAttribute('data-open'))); return; }
    if (ev.target.closest('[data-sheet]')) { ev.preventDefault(); openD(document.getElementById('sheet')); trackEv('sheet_open'); return; }
    if (ev.target.closest('[data-close]')) { ev.preventDefault(); closeD(); return; }
    if (ev.target.tagName === 'DIALOG' && ev.target.id !== 'pay') closeD(); // backdrop click (never while paying)
  });
  document.addEventListener('cancel', function (ev) { if (ev.target.tagName === 'DIALOG') { ev.preventDefault(); closeD(); } }, true);

  // ---- main offer follows the cursor: soft tilt ----
  var main = document.querySelector('.offer.main:not(.allcard)');
  if (main && window.matchMedia('(hover: hover) and (min-width: 901px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    main.addEventListener('mousemove', function (e) {
      var r = main.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      main.style.setProperty('--ry', ((x - 0.5) * 2.2).toFixed(2) + 'deg');
      main.style.setProperty('--rx', ((0.5 - y) * 1.6).toFixed(2) + 'deg');
      main.style.setProperty('--ry-n', ((x - 0.5) * 2).toFixed(2));
      main.style.setProperty('--rx-n', ((0.5 - y) * 2).toFixed(2));
    });
    main.addEventListener('mouseleave', function () {
      ['--rx', '--ry', '--rx-n', '--ry-n'].forEach(function (k) { main.style.setProperty(k, k.indexOf('-n') > 0 ? '0' : '0deg'); });
    });
  }

  // ---- rotating testimonials ----
  var rq = document.querySelectorAll('.rq');
  if (rq.length > 1) {
    var qi = 0;
    setInterval(function () { rq[qi].classList.remove('on'); qi = (qi + 1) % rq.length; rq[qi].classList.add('on'); }, 5500);
  }

  // ---- upgrade pricing on /all?u=<token> (from the follow-up emails) ----
  var upgrade = q.get('u') || '';
  if (upgrade && /^[a-f0-9]{16,64}$/.test(upgrade)) {
    fetch('/api/upgrade-quote?t=' + upgrade).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      (d.owned || []).forEach(function (slug) {
        document.querySelectorAll('[data-slug="' + slug + '"]').forEach(function (e) { e.classList.add('is-owned'); });
      });
      var kicker = document.getElementById('all-kicker');
      var credit = document.getElementById('all-credit');
      if (d.bundleOwned) {
        if (kicker) kicker.textContent = 'you have all ten. nice.';
        return;
      }
      if (d.active) {
        var days = Math.max(1, Math.ceil((new Date(d.expiresAt) - Date.now()) / 86400000));
        var price = '$' + Math.round(d.price / 100);
        document.querySelectorAll('.js-price').forEach(function (e) { e.textContent = price; });
        var tally = document.querySelector('.tally'), save = document.getElementById('all-save');
        if (tally && save) save.textContent = 'You save $' + (Number(tally.getAttribute('data-full')) - Math.round(d.price / 100)) + ' compared to buying each list on its own.';
        if (credit) { credit.hidden = false; credit.textContent = 'What you paid counts toward this. Offer open ' + days + ' more day' + (days > 1 ? 's' : '') + '.'; }
        if (kicker) kicker.textContent = 'your earlier purchase counts toward the bundle';
        if (typeof fitStack === 'function') setTimeout(fitStack, 0);
      }
    }).catch(function () {});
  }

  // ---- /all: the "stack everything you get" column grows with the window height (never past its box) ----
  var fitStack = function () {
    var box = document.querySelector('.offer.allcard');
    var v = box && box.querySelector('.valueCol'), st = v && v.querySelector('.vstack');
    if (!st) return;
    var reset = function () { st.style.zoom = ''; st.style.flex = ''; box.style.removeProperty('--z'); };
    reset();
    if (innerWidth < 901) return;
    var cs = getComputedStyle(v);
    var avail = v.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // the column also gets wider as it grows, so the names stay readable; measure again after each step
    var z = 1;
    for (var i = 0; i < 3; i++) {
      st.style.flex = 'none';
      var natural = st.offsetHeight; // layout height without the zoom, already reflowed at the current width
      st.style.flex = '';
      var next = Math.max(1, Math.min(1.28, (avail - 2) / natural));
      if (Math.abs(next - z) < 0.005) break;
      z = next;
      st.style.zoom = z > 1.01 ? z.toFixed(3) : '';
      box.style.setProperty('--z', z.toFixed(3));
    }
    if (z <= 1.01) reset();
  };
  if (document.querySelector('.allcard')) {
    window.addEventListener('resize', fitStack);
    window.addEventListener('load', fitStack);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitStack);
    setTimeout(fitStack, 0);
  }

  // ---- /regions: pointing at a region on the map lights its tile, and the other way round ----
  document.querySelectorAll('.regionhub').forEach(function (hub) {
    var scope = hub.parentElement;
    var light = function (slug, on) {
      scope.querySelectorAll('[data-region="' + slug + '"]').forEach(function (e) { e.classList.toggle('hl', on); });
    };
    ['mouseover', 'focusin'].forEach(function (evn) {
      hub.addEventListener(evn, function (ev) { var t = ev.target.closest('[data-region]'); if (t) light(t.getAttribute('data-region'), true); });
    });
    ['mouseout', 'focusout'].forEach(function (evn) {
      hub.addEventListener(evn, function (ev) { var t = ev.target.closest('[data-region]'); if (t && !t.contains(ev.relatedTarget)) light(t.getAttribute('data-region'), false); });
    });
  });

  // ---- /all: point at a card (or a row) and its top 10 shows under the deck; click opens the full list ----
  var allCard = document.querySelector('.offer.allcard');
  if (allCard) {
    var deck = document.getElementById('deck');
    var panel = document.getElementById('peekpanel');
    // the panel keeps the last list you pointed at, so you can move down and click it
    var showPeek = function (slug) {
      if (!panel) return;
      panel.querySelectorAll('.pp').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-for') === slug); });
      allCard.querySelectorAll('.dcard').forEach(function (c) { c.classList.toggle('sel', c.getAttribute('data-slug') === slug); });
    };
    var light = function (slug) {
      allCard.querySelectorAll('[data-slug]').forEach(function (e) { e.classList.toggle('hl', !!slug && e.getAttribute('data-slug') === slug); });
      if (deck) deck.classList.toggle('open', !!slug);
      if (slug) showPeek(slug);
    };
    showPeek('europe-500');
    allCard.addEventListener('mouseover', function (ev) { var t = ev.target.closest('[data-slug]'); if (t) light(t.getAttribute('data-slug')); });
    allCard.addEventListener('mouseout', function (ev) { var t = ev.target.closest('[data-slug]'); if (t && !t.contains(ev.relatedTarget)) light(''); });
    allCard.addEventListener('focusin', function (ev) { var t = ev.target.closest('[data-slug]'); if (t) showPeek(t.getAttribute('data-slug')); });

    // Fluid scrubbing: on a mouse device the cards stop catching the pointer. The card under the pointer is worked out
    // from its horizontal position over the fan, so lifting a card can never knock the hover off it (no flicker).
    var cards = deck ? [].slice.call(deck.querySelectorAll('.dcard')) : [];
    var scrub = !!deck && cards.length > 0 && window.matchMedia('(hover: hover) and (min-width: 901px)').matches;
    var rawIndex = function (x) {
      var r = deck.getBoundingClientRect(), cw = cards[0].offsetWidth;
      var sp = Math.min(56, (r.width - cw - 40) / 9);            // same spread as the CSS fan
      return (x - (r.left + r.width / 2 - 4.5 * sp - cw / 2)) / sp; // 0..9, the left edge of card i sits at i
    };
    var active = -1;
    var pickAt = function (x) {
      var t = rawIndex(x);
      // a little hysteresis at the edge of a strip, so the pointer never "chatters" between two cards
      if (active >= 0 && t > active - 0.12 && t < (active === 9 ? 99 : active + 1.12)) return active;
      return t >= 9 ? 9 : Math.max(0, Math.min(8, Math.floor(t)));
    };
    if (scrub) {
      deck.classList.add('scrub');
      var inside = false;
      deck.addEventListener('mouseenter', function () { inside = true; deck.classList.add('open'); });
      deck.addEventListener('mousemove', function (ev) {
        if (!inside) { inside = true; deck.classList.add('open'); }
        var i = pickAt(ev.clientX);
        if (i === active) return;                 // nothing to do until the pointer crosses into another card
        active = i;
        light(cards[i].getAttribute('data-slug'));
      });
      deck.addEventListener('mouseleave', function () { inside = false; active = -1; light(''); });
    }

    // the full list: the blurred sheet of that list's own page, fetched the first time and kept
    var openSheet = function (slug) {
      var id = 'sheet-' + slug, ready = document.getElementById(id);
      if (ready) { openD(ready); return; }
      document.body.style.cursor = 'progress';
      fetch('/' + slug).then(function (r) { if (!r.ok) throw new Error('no page'); return r.text(); }).then(function (html) {
        var src = new DOMParser().parseFromString(html, 'text/html').getElementById('sheet');
        if (!src) throw new Error('no sheet');
        var d = document.importNode(src, true);
        d.id = id;
        var foot = d.querySelector('.pvfoot');
        if (foot) {
          var cur = document.querySelector('.js-price');
          var all = document.createElement('button');
          all.type = 'button'; all.className = 'btn ghost'; all.setAttribute('data-buy', 'all');
          all.textContent = 'Or all 10 lists · ' + (cur ? cur.textContent : '$690');
          foot.appendChild(all);
        }
        document.body.appendChild(d);
        openD(d);
      }).catch(function () { location.href = '/' + slug; }).then(function () { document.body.style.cursor = ''; });
    };
    allCard.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-open]');
      var pp = ev.target.closest('.pp');
      var slug = t ? t.getAttribute('data-open') : pp ? pp.getAttribute('data-for') : '';
      if (!slug && scrub && deck.contains(ev.target)) slug = cards[pickAt(ev.clientX)].getAttribute('data-slug');
      if (!slug) return;
      ev.preventDefault(); ev.stopPropagation();
      openSheet(slug);
    }, true);
    allCard.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var pp = ev.target.closest('.pp');
      if (pp) { ev.preventDefault(); openSheet(pp.getAttribute('data-for')); }
    });
  }

  // ---- checkout: Stripe Embedded Checkout in a dialog, no page change ----
  var payDlg = document.getElementById('pay'), embedded = null, stripeJs = null;
  function loadStripe() {
    if (window.Stripe) return Promise.resolve();
    return stripeJs || (stripeJs = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = 'https://js.stripe.com/v3/';
      sc.onload = resolve;
      sc.onerror = function () { stripeJs = null; reject(new Error('Could not load the payment form. Check your connection and try again.')); };
      document.head.appendChild(sc);
    }));
  }
  function destroyEmbedded() {
    if (embedded) { try { embedded.destroy(); } catch (e) {} embedded = null; }
    var m = document.getElementById('checkout'); if (m) m.innerHTML = '';
  }
  if (payDlg) payDlg.addEventListener('close', function () { destroyEmbedded(); openDialog = null; });

  function track(name, params) { try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {} }
  function trackPurchase(id, j) {
    if (!id || !j || !j.amount) return;
    var key = 'ga_purchase_' + id;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
    track('purchase', { transaction_id: id, value: j.amount / 100, currency: (j.currency || 'usd').toUpperCase(), items: (j.lists || []).map(function (l) { return { item_id: l.slug, item_name: l.name }; }).concat(j.upsell ? [{ item_id: 'all-investors', item_name: 'All investors upgrade' }] : []) });
  }
  function startCheckout(payload, btn) {
    var item = payload.upsell ? 'all-investors' : (payload.bundle ? 'all' : payload.sectorBundle ? 'all-sectors' : payload.slug);
    track('begin_checkout', { currency: 'USD', items: [{ item_id: item }] });
    trackEv('checkout_start', item);
    // The label never changes (a longer text made the button grow past its box); a spinner shows progress.
    if (btn) { btn.disabled = true; btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true'); }
    var done = function () { if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); } };
    post('/api/checkout', Object.assign({ embedded: !!payDlg, attribution: attribution }, payload))
      .then(function (j) {
        if (j.url || !j.client_secret) { location.href = j.url; return; } // hosted fallback
        var sessionId = j.client_secret.split('_secret_')[0];
        return loadStripe().then(function () {
          return window.Stripe(j.publish_key).initEmbeddedCheckout({
            clientSecret: j.client_secret,
            onComplete: function () { location.href = '/' + (payload.upsell ? 'welcome' : 'thanks') + '?session_id=' + encodeURIComponent(sessionId); },
          });
        }).then(function (c) {
          destroyEmbedded();
          embedded = c;
          openD(payDlg);
          var pb = payDlg.querySelector('.paybody'); if (pb) pb.scrollTop = 0;
          c.mount('#checkout');
          done();
        });
      })
      .catch(function (e) { say(e.message, 7000); done(); });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-buy]');
    if (!b) return;
    ev.preventDefault();
    var slug = b.getAttribute('data-buy');
    startCheckout(slug === 'all' ? { bundle: true, upgrade: upgrade } : slug === 'sectors' ? { sectorBundle: true } : { slug: slug }, b);
  });

  // ---- confetti: one or two seconds across the whole page ----
  function confetti() {
    var cv = document.getElementById('confetti');
    if (!cv || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    var W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
    var colors = ['#ff7a1a', '#1f1b16', '#ffc878', '#1b7a4a', '#2f5da8', '#e8690f', '#b3263f'];
    var ps = [];
    for (var i = 0; i < 220; i++) {
      var fromLeft = i % 2 === 0;
      ps.push({
        x: (fromLeft ? 0.1 : 0.9) * W + (Math.random() - 0.5) * W * 0.2, y: H * (0.75 + Math.random() * 0.1),
        vx: (fromLeft ? 1 : -1) * (Math.random() * 9 + 3) * dpr, vy: -(Math.random() * 18 + 8) * dpr,
        w: (Math.random() * 8 + 5) * dpr, h: (Math.random() * 5 + 3) * dpr,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length],
      });
    }
    var t0 = performance.now(), DUR = 2400;
    setTimeout(function () { ctx.clearRect(0, 0, W, H); cv.style.display = 'none'; }, DUR + 400);
    (function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      var fade = t > DUR - 700 ? Math.max(0, (DUR - t) / 700) : 1;
      ps.forEach(function (p) {
        p.vy += 0.45 * dpr; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (t < DUR) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    })(t0);
  }

  // ---- after the $390 offer: direct access to everything ----
  var welcome = document.getElementById('welcome');
  if (welcome) {
    var wsid = q.get('session_id') || '';
    var rowFor = function (name, sub, url, label, primary) {
      var li = document.createElement('li');
      var nm = document.createElement('span'); nm.className = 'nm';
      nm.textContent = name;
      if (sub) { var sm = document.createElement('small'); sm.textContent = sub; nm.appendChild(sm); }
      li.appendChild(nm);
      var acts = document.createElement('span'); acts.className = 'acts';
      if (url) {
        var a = document.createElement('a'); a.className = 'btn' + (primary ? '' : ' ghost'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label; acts.appendChild(a);
      } else {
        var w = document.createElement('span'); w.className = 'soon'; w.textContent = 'link arriving by email'; acts.appendChild(w);
      }
      li.appendChild(acts);
      return li;
    };
    var renderWelcome = function (j) {
      trackPurchase(wsid, j);
      confetti();
      var ul = document.getElementById('access');
      ul.innerHTML = '';
      var a = j.access || {};
      ul.appendChild(rowFor('All ' + (welcome.getAttribute('data-investors') || '') + ' investors, from everywhere', 'Direct access, yours for good', a.database_url, 'Open the database ↗', true));
      ul.appendChild(rowFor('Cold outreach kit', '', a.outreach_kit_url, 'Open the kit ↗'));
      ul.appendChild(rowFor('Fundraising kit', '', a.fundraising_kit_url, 'Open the kit ↗'));
      ul.appendChild(rowFor('Climate Insiders newsletter', '1 year, 22,000+ readers', a.newsletter_url, 'Open ↗'));
      (j.lists || []).forEach(function (l) {
        ul.appendChild(rowFor(l.name, 'Your first list', l.airtable_url, 'Airtable ↗'));
      });
      if (j.email) document.getElementById('sentto').textContent = 'also emailed to ' + j.email;
    };
    // On localhost there is no API, so the design can be previewed with sample data.
    var wdemo = { email: 'you@company.com', upsell: true, access: { database_url: '#', outreach_kit_url: '#', fundraising_kit_url: null, newsletter_url: null }, lists: [{ slug: 'europe-500', name: '500 European family office contacts', airtable_url: '#' }] };
    (/^cs_/.test(wsid) ? fetch('/api/session?session_id=' + encodeURIComponent(wsid)).then(function (r) { return r.ok ? r.json() : Promise.reject(); }) : Promise.reject())
      .catch(function () { if (location.hostname === 'localhost') return wdemo; throw 0; })
      .then(renderWelcome)
      .catch(function () { document.getElementById('access').innerHTML = '<li class="ph">We could not load your access here. Check your inbox, or reply to your receipt email.</li>'; });
  }

  // ---- after purchase: your list + the one-time offer ----
  var after = document.getElementById('after');
  if (after) {
    var sid = q.get('session_id') || '';
    var clocks = document.querySelectorAll('[data-clock]');
    var deadline = 0, timer = null;
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

    function tick() {
      var left = Math.max(0, deadline - Date.now());
      var h = Math.floor(left / 3600000), m = Math.floor(left / 60000) % 60, s = Math.floor(left / 1000) % 60;
      clocks.forEach(function (c) {
        c.querySelector('[data-h]').textContent = pad2(h);
        c.querySelector('[data-m]').textContent = pad2(m);
        c.querySelector('[data-s]').textContent = pad2(s);
      });
      if (!left) {
        clearInterval(timer);
        document.querySelectorAll('.slam [data-upsell]').forEach(function (b) { b.hidden = true; });
        document.querySelectorAll('.slam [data-expired]').forEach(function (b) { b.hidden = false; });
      }
      return left;
    }

    function render(j) {
      confetti();
      trackPurchase(sid, j);
      var ul = document.getElementById('mylists');
      ul.innerHTML = '';
      (j.lists || []).forEach(function (l) {
        var li = document.createElement('li');
        var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = l.name; li.appendChild(nm);
        var acts = document.createElement('span'); acts.className = 'acts';
        if (l.airtable_url) {
          var a = document.createElement('a'); a.className = 'btn'; a.href = l.airtable_url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open in Airtable ↗'; acts.appendChild(a);
        }
        var d = document.createElement('a'); d.className = 'btn ghost'; d.href = '/api/download?session_id=' + encodeURIComponent(sid) + '&slug=' + encodeURIComponent(l.slug); d.textContent = 'Download Excel ↓'; acts.appendChild(d);
        li.appendChild(acts); ul.appendChild(li);
      });
      if (j.email) document.getElementById('sentto').textContent = 'also emailed to ' + j.email;
      if (j.upsell || !j.created) { after.classList.add('done'); return; }
      deadline = j.created * 1000 + 24 * 3600 * 1000;
      timer = setInterval(tick, 1000);
      tick();
    }

    // On localhost there is no API, so the design can be previewed with sample data.
    var demo = { email: 'you@company.com', upsell: false, created: Math.floor(Date.now() / 1000) - 1800, lists: [{ slug: 'europe-500', name: '500 European family office contacts', airtable_url: '#' }] };
    (/^cs_/.test(sid) ? fetch('/api/session?session_id=' + encodeURIComponent(sid)).then(function (r) { return r.ok ? r.json() : Promise.reject(); }) : Promise.reject())
      .catch(function () { if (location.hostname === 'localhost') return demo; throw 0; })
      .then(render)
      .catch(function () { document.getElementById('mylists').innerHTML = '<li class="ph">We could not load your list here. It is in your inbox, or reply to your receipt email.</li>'; });

    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-upsell]');
      if (!b) return;
      ev.preventDefault();
      startCheckout({ upsell: true, session_id: sid }, b);
    });
  }
})();
