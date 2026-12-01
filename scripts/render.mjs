import { ICONS as BASE_ICONS, SMALL_ICONS } from './icons.mjs';
import { SECTOR_ICONS, SECTOR_TONES } from './sector-icons.mjs';
import { readFileSync } from 'node:fs';

const ICONS = { ...BASE_ICONS, ...SECTOR_ICONS };

const SITE = 'https://lists.climateinsiders.com';
const UPSELL = 390;
const UPSELL_INVESTORS = 2426; // same as UNIQUE_INVESTORS: every unique investor across the 10 lists
const BUNDLE = 690; // keep in sync with BUNDLE_PRICE_CENTS in api/_lib.js
const UNIQUE_INVESTORS = 2426; // unique across all lists; keep in sync with api/_lib.js
const AS = 'https://allstar-ci.vercel.app/p';

// Google's Merchant listings report asks every Offer for a return policy.
// Ours is in /terms and is unambiguous: "Because the product is digital
// content delivered immediately and cannot be returned, all sales are final".
// So this is a statement of the real policy, not markup written to satisfy
// the report. shippingDetails is deliberately NOT set: nothing is shipped,
// and describing a download as a shipment to clear a warning would be false.
//
// applicableCountry: the policy itself is worldwide and uniform. There is no
// geographic restriction at checkout and no wildcard value in Google's spec,
// which caps this at 50 ISO 3166-1 alpha-2 codes. So this lists the markets
// we actually sell into (the EEA, where the seller is established, plus the
// geographies our own lists cover) rather than pretending to enumerate every
// country. It bounds where Google can surface the policy, not the policy.
const RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
  merchantReturnLink: `${SITE}/terms`,
  applicableCountry: [
    // EU 27
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR',
    'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK',
    'SI', 'ES', 'SE',
    // Rest of the EEA, plus Switzerland and the UK
    'IS', 'LI', 'NO', 'CH', 'GB',
    // North America, APAC and Oceania, matching our regional lists
    'US', 'CA', 'AU', 'NZ', 'SG', 'JP',
  ],
};
const WF = 'https://cdn.prod.website-files.com/657b1ee1812a034008e87de8';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (x) => Number(x || 0).toLocaleString('en-US');
const pad = (i) => String(i).padStart(2, '0');
const usd = (c) => `$${Math.round(c / 100)}`;

// Each list has its own colour wash and ink.
const TONES = {
  'europe-500': ['#d9e6f2', '#2f5da8'],
  'usa-500': ['#ffe3cc', '#c2410c'],
  'uk-200': ['#e6e0f2', '#4c3a8a'],
  'dach-150': ['#e2e8e4', '#2f4f3f'],
  'nordics-150': ['#dcebe9', '#1f6f66'],
  'france-benelux-150': ['#ffe0e6', '#b3263f'],
  'apac-200': ['#fff1c2', '#9a6b00'],
  'latam-canada-150': ['#e3f0d8', '#2e7d32'],
  'lps-366': ['#efe5d2', '#6b4f1d'],
  'climate-vcs-474': ['#d8efe0', '#1b7a4a'],
  ...SECTOR_TONES,
  // stage lists: one hue that deepens from pre-seed to growth
  'preseed-500': ['#e6f4dc', '#3f7d20'],
  'seed-500': ['#d9f0e6', '#1b7a4a'],
  'series-a-500': ['#dcebf7', '#1f5a9c'],
  'series-b-500': ['#e7e2f7', '#4c3a8a'],
  'growth-500': ['#f6e0ea', '#9c2a5c'],
};


// Flags: lipis/flag-icons SVGs (MIT), pinned version, served by jsDelivr. Round crops, no emoji (those do not render on Windows).
const FLAG = (code) => `https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${code}.svg`;
const LIST_FLAGS = {
  'europe-500': ['eu'],
  'usa-500': ['us'],
  'uk-200': ['gb'],
  'dach-150': ['de', 'at', 'ch'],
  'nordics-150': ['se', 'dk', 'no', 'fi', 'is'],
  'france-benelux-150': ['fr', 'be', 'nl', 'lu'],
  'apac-200': ['sg', 'hk', 'au'],
  'latam-canada-150': ['ca', 'br', 'ar'],
};
const COUNTRY_ISO = Object.fromEntries(Object.entries({
  be: 'belgium', fr: 'france', de: 'germany', ch: 'switzerland', at: 'austria', nl: 'netherlands|the netherlands|holland', lu: 'luxembourg',
  gb: 'united kingdom|uk|england|scotland|wales|great britain', ie: 'ireland', es: 'spain', pt: 'portugal', it: 'italy',
  se: 'sweden', dk: 'denmark', no: 'norway', fi: 'finland', is: 'iceland', pl: 'poland', cz: 'czech republic|czechia', sk: 'slovakia',
  hu: 'hungary', ro: 'romania', bg: 'bulgaria', gr: 'greece', tr: 'turkey|türkiye', ee: 'estonia', lv: 'latvia', lt: 'lithuania',
  hr: 'croatia', si: 'slovenia', rs: 'serbia', mt: 'malta', cy: 'cyprus', mc: 'monaco', li: 'liechtenstein', ua: 'ukraine', ru: 'russia',
  je: 'jersey', gg: 'guernsey', im: 'isle of man',
  us: 'united states|usa|us|united states of america', ca: 'canada', mx: 'mexico', br: 'brazil', ar: 'argentina', cl: 'chile', co: 'colombia',
  pe: 'peru', uy: 'uruguay', bo: 'bolivia', pa: 'panama', cr: 'costa rica', do: 'dominican republic', ky: 'cayman islands', bm: 'bermuda', bs: 'bahamas',
  sg: 'singapore', hk: 'hong kong', au: 'australia', nz: 'new zealand', jp: 'japan', cn: 'china', kr: 'south korea|korea', in: 'india',
  id: 'indonesia', my: 'malaysia', th: 'thailand', vn: 'vietnam', ph: 'philippines', tw: 'taiwan',
  ae: 'united arab emirates|uae', sa: 'saudi arabia', qa: 'qatar', kw: 'kuwait', bh: 'bahrain', il: 'israel', eg: 'egypt', za: 'south africa', ke: 'kenya', ng: 'nigeria',
}).flatMap(([code, names]) => names.split('|').map((nm) => [nm, code])));
const isoFor = (country) => COUNTRY_ISO[String(country || '').trim().toLowerCase()] || null;

const flagImg = (code, cls = 'fl') => `<img class="${cls}" src="${FLAG(code)}" alt="" width="40" height="40" decoding="async" onerror="this.remove()">`;
const flagStack = (codes, cls = 'flags') => `<span class="${cls}" aria-hidden="true">${codes.map((c) => flagImg(c)).join('')}</span>`;

// Social proof from climateinsiders.com/all-star-yoann (Yoann's own page).
const PROOF = {
  logos: [
    ['Entocycle', `${WF}/6ab7e72f6c51a06a273a06ed_allstar-logo-entocycle.png`],
    ['Anodyne Chemistries', `${WF}/6ab7e730e48381cd33966297_allstar-logo-anodyne.png`],
    ['New Iridium', `${WF}/6ab7e7303df629b7afbaed3a_allstar-logo-newiridium.png`],
    ['Strong By Form', `${WF}/6ab7e7303df629b7afbaed58_allstar-logo-strongbyform.png`],
    ['Hephaestus', `${WF}/6ab7e730e5d9f17124f7be42_allstar-logo-hephaestus.png`],
    ['Novobiom', `${WF}/6ab7e73043a1ff6008c7103a_allstar-logo-novobiom.png`],
  ],
  quotes: [
    { who: 'Keiran Whitaker', role: 'Founder, Entocycle', round: '$5M Series A', photo: `${AS}/f-keiran-160.webp`, text: "I don't think we would have been able to close our Series A without Yoann. His network in the climate sector is unparalleled." },
    { who: 'Jack Zamattio', role: 'Founder, Hephaestus Fusion', round: 'Pre-seed closed', photo: `${AS}/f-jack-160.webp`, text: 'His extensive network in the climate sector is like a golden ticket to all major funds.' },
    { who: 'Chern-Hooi Lim', role: 'CEO, New Iridium', round: '$2.65M Seed', photo: `${AS}/f-chern-160.webp`, text: 'Our seed success story is closely tied to Climate Insiders and his exceptional network within the climate tech domain.' },
    { who: 'Andres Mitnik', role: 'Founder, Strong By Form', round: 'Seed, 10 investors', photo: `${AS}/f-andres-160.webp`, text: 'Within less than two months he connected us with some of the top investors in the industry.' },
  ],
};

function domainOf(e) {
  const w = (e.website || '').replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  if (w && w.includes('.')) return w.toLowerCase();
  if (e.email && e.email.includes('@')) {
    const d = e.email.split('@')[1].toLowerCase();
    if (!/gmail|outlook|hotmail|yahoo|icloud|protonmail|me\.com/.test(d)) return d;
  }
  return null;
}

function initials(s) {
  return (s || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');
}

// Photo first, then the firm logo, then the firm favicon, then initials.
const https = (u) => String(u).replace(/^http:\/\//i, 'https://');
function face(e, size) {
  const fallback = `this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${esc(initials(e.name || e.firm))}'}))`;
  if (e.photo_url) return `<img src="${esc(https(e.photo_url))}" alt="" loading="lazy" onerror="${fallback}">`;
  if (e.logo_url) return `<img class="logo" src="${esc(https(e.logo_url))}" alt="" loading="lazy" onerror="${fallback}">`;
  const d = domainOf(e);
  if (d) return `<img class="logo" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=${size}" alt="" loading="lazy" onerror="${fallback}">`;
  return `<span>${esc(initials(e.firm || e.name))}</span>`;
}

function maskEmail(e) {
  if (!e) return '';
  const [u, d] = e.split('@');
  return `${u.slice(0, 2)}${'•'.repeat(Math.max(3, Math.min(6, u.length - 2)))}@${d}`;
}

const GA_ID = 'G-REVK9GPTEP';

export function shell({ title, description, body, canonical, ogTitle, ogImage, jsonld, extraHead = '', compactNav = false, nav = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:title" content="${esc(ogTitle || title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage || `${SITE}/og.png`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:site_name" content="Climate Insiders">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(ogImage || `${SITE}/og.png`)}">${jsonld ? `\n<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="icon" href="https://cdn.prod.website-files.com/657b1ee1812a034008e87de8/658538a0538bd8c8a8da2e34_fav-sm.jpg" type="image/jpeg">
<link rel="apple-touch-icon" href="https://cdn.prod.website-files.com/657b1ee1812a034008e87de8/6585389a7f43d48ed7b3c851_fav-md.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Fraunces:opsz,wght@9..144,900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script src="https://analytics.ahrefs.com/analytics.js" data-key="G7QiDKhhAXMOKkDKGLql0A" async></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());(function(){var u=new URL(location.href);['session_id','u','t'].forEach(function(k){u.searchParams.delete(k);});gtag('config','${GA_ID}',{page_location:u.href});})();</script>
${extraHead}
</head>
<body>
<div class="wrap">
${nav ? topnav(nav) : ''}
${body}
${footer(compactNav)}
</div>
<dialog class="preview paydlg" id="pay" aria-label="Secure checkout">
  <div class="pvhead"><span class="script">secure checkout</span><h2>Pay with Stripe</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>
  <div class="paybody"><div id="checkout"><p class="loading">Opening secure checkout…</p></div></div>
</dialog>
<div id="toast" class="toast" role="status"></div>
<script src="/app.js" defer></script>
</body>
</html>`;
}

function brand() {
  return `<a class="brand" href="/"><img src="/yoann.jpg" alt="" width="44" height="44"><span>Climate Insiders</span></a>`;
}

let NAV = [];
let GEO = [];
let SECTORS = [];
let STAGES = [];
let SECTOR_BUNDLE = { price_cents: 149000, unique_investors: 0 };
let BUYERS = 0; // distinct paying buyers, counted from list_purchases at build time
export function setBuyers(count) { BUYERS = Number(count) || 0; }
export function setNav(lists) { NAV = lists.map((l) => ({ slug: l.slug, name: l.name })); GEO = lists; }
export function setSectors(lists, bundle) { SECTORS = lists; if (bundle) SECTOR_BUNDLE = bundle; }
export function setStages(lists) { STAGES = lists; }

function topnav(active) {
  const item = (key, href, label) => `<a href="${href}"${active === key ? ' class="on" aria-current="page"' : ''}>${label}</a>`;
  return `<nav class="topnav" aria-label="Browse the lists">${item('regions', '/regions', 'By region')}${SECTORS.length ? item('sectors', '/sectors', 'By sector') : ''}${STAGES.length ? item('stages', '/stages', 'By stage') : ''}${item('bundles', '/bundles', 'Bundles')}</nav>`;
}

function footer() {
  return `<footer class="foot">
  <span>© Climate Insiders</span>
  <span><a href="/regions">Regions</a> · ${SECTORS.length ? '<a href="/sectors">Sectors</a> · ' : ''}${STAGES.length ? '<a href="/stages">Stages</a> · ' : ''}<a href="/bundles">Bundles</a> · <a href="/terms">Terms and privacy</a> · <a href="https://climateinsiders.com">climateinsiders.com</a></span>
</footer>`;
}

function toneAttr(list) {
  const [bg, ink] = TONES[list.slug] || ['#e8dcc6', '#1f1b16'];
  return `style="--tone:${bg};--tone-ink:${ink}"`;
}

// stage lists (pre-seed to growth) are people lists built like the sector lists, so they share the sector layout
const isSector = (list) => list.kind === 'sector' || list.kind === 'stage';
const isStage = (list) => list.kind === 'stage';
const poolNote = (l) => (l.pool > l.stats.rows ? `Top ${n(l.stats.rows)} of ${n(l.pool)}` : `All ${n(l.stats.rows)}`);
const sectorMeta = (e) => [e.extra?.stage, e.extra?.check].filter(Boolean).join(' · ');

function picks(list, { compact = false } = {}) {
  const isFund = list.slug === 'climate-vcs-474';
  return (list.sample || [])
    .slice(0, 10)
    .map((e) => {
      const x = e.extra || {};
      const sec = isSector(list);
      const line2 = isFund ? [e.region, x.stage].filter(Boolean).join(' · ') : sec && compact ? [e.firm, x.check || x.stage].filter(Boolean).join(' · ') : sec ? [e.firm, e.country].filter(Boolean).join(' · ') : [e.title, e.firm].filter(Boolean).join(' · ');
      const line3 = isFund ? x.sector || '' : sec ? esc(sectorMeta(e)) : e.email ? `<code>${esc(maskEmail(e.email))}</code>` : [e.city, e.country].filter(Boolean).join(', ');
      const iso = isFund ? null : isoFor(e.country);
      return `<li class="pick"><span class="avwrap"><span class="avatar">${face(e, 64)}</span>${iso ? flagImg(iso, 'flagb') : ''}</span><span class="who"><b>${esc(isFund ? e.firm : e.name)}</b><span>${esc(line2)}</span>${compact && sec ? '' : `<span>${line3}</span>`}</span></li>`;
    })
    .join('');
}

function valuePoints(list) {
  const pts = list.value_points || [];
  return `<ul class="checks">${pts.map((t) => `<li>${SMALL_ICONS.check}<span>${esc(t.replace('CSV + Airtable', 'Airtable + Excel'))}</span></li>`).join('')}</ul>`;
}

function quote(i) {
  const q = PROOF.quotes[i % PROOF.quotes.length];
  return `<figure class="quote"><img src="${q.photo}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><blockquote>“${esc(q.text)}”</blockquote><figcaption><b>${esc(q.who)}</b> · ${esc(q.role)} · <em>${esc(q.round)}</em></figcaption></figure>`;
}

const WORDMARKS = `
  <span class="wm g"><b style="color:#4285F4">G</b><b style="color:#EA4335">o</b><b style="color:#FBBC04">o</b><b style="color:#4285F4">g</b><b style="color:#34A853">l</b><b style="color:#EA4335">e</b></span>
  <span class="wm ms"><i class="sq"><i style="background:#F25022"></i><i style="background:#7FBA00"></i><i style="background:#00A4EF"></i><i style="background:#FFB900"></i></i>Microsoft</span>
  <span class="wm accel">Accel</span>
  <span class="wm yc"><i>Y</i>Combinator</span>
  <span class="wm seq">Sequoia</span>`;

function proofStrip() {
  const faces = PROOF.quotes.map((q) => `<img src="${q.photo}" alt="" loading="lazy" onerror="this.remove()">`).join('');
  const quotes = PROOF.quotes
    .map((q, i) => `<figure class="rq${i === 0 ? ' on' : ''}"><blockquote>“${esc(q.text)}”</blockquote><figcaption><b>${esc(q.who)}</b>, ${esc(q.role)} · <em>${esc(q.round)}</em></figcaption></figure>`)
    .join('');
  return `<section class="proof">
  <div class="left">
    <div class="stat"><span class="faces">${faces}</span><span><b>1,654 founders · $148M+ raised</b><small>with the investor data behind these lists</small></span></div>
    <div class="raised"><small>They raised from</small><span class="wms">${WORDMARKS}</span></div>
  </div>
  <div class="rotator" aria-live="polite">${quotes}</div>
</section>`;
}

// How the list is named in "you asked for ..." (the database short name reads badly for two lists).
const KICKER_NAME = { 'lps-366': 'LPs', 'climate-vcs-474': 'Climate VCs' };

const CHIP_NAME = { 'usa-500': 'US', 'uk-200': 'UK', 'france-benelux-150': 'France + Benelux', 'apac-200': 'APAC', 'latam-canada-150': 'Canada + LatAm', 'lps-366': 'LPs', 'climate-vcs-474': 'Climate VCs' };

function chip(list) {
  const flags = LIST_FLAGS[list.slug];
  const label = list.name;
  if (flags) {
    return `<a class="chip flagchip" href="/${esc(list.slug)}" ${toneAttr(list)} aria-label="${esc(label)}" title="${esc(list.card_name)}">${flagStack(flags.slice(0, 4), 'flags sm')}<span class="t"><b>${esc(list.count_label)}</b></span></a>`;
  }
  return `<a class="chip" href="/${esc(list.slug)}" ${toneAttr(list)} aria-label="${esc(label)}"><span class="dot">${ICONS[list.icon] || ICONS.globe}</span><span class="t"><b>${esc(list.count_label)}</b> ${esc(CHIP_NAME[list.slug] || list.short_name)}</span></a>`;
}

function statRow(list) {
  const st = list.stats || {};
  const isFund = list.slug === 'climate-vcs-474';
  const items = [
    [n(st.rows), isFund ? 'funds' : 'names'],
    st.emails && !isFund ? [n(st.emails), 'direct emails'] : null,
    st.firms ? [n(st.firms), isFund ? 'firms' : 'firms and offices'] : null,
    st.countries ? [n(st.countries), 'countries'] : null,
  ].filter(Boolean);
  return `<ul class="stats">${items.map(([v, l]) => `<li><b>${v}</b> ${l}</li>`).join('')}</ul>`;
}

// Who is behind the list, right under the value stack. Facts only: Yoann's own track record and the real buyer count.
function builtBy() {
  return `<div class="builtby"><img src="/yoann.jpg" alt="Yoann Berno" width="40" height="40" loading="lazy"><p><b>Built by hand by Yoann Berno.</b> 8 years in climate tech and VC, 47 investments.${BUYERS >= 10 ? ` ${n(BUYERS)} founders and fund managers have bought a list since October.` : ''}</p></div>`;
}

// The questions buyers ask in the DMs before paying, answered on the page.
function faq(list) {
  const sec = isSector(list);
  const isFund = list.slug === 'climate-vcs-474';
  const cols = isFund ? 'fund name, stage, region, sector, ticket size and whether they lead' : sec ? 'name, firm, country, stage, cheque size, email and LinkedIn' : 'name, title, firm, city, country, email and LinkedIn';
  const items = [
    ['What exactly do I get?', `An Excel file and an Airtable view by email, about 2 minutes after you pay. Every row has the ${cols}. The ${n(list.stats.rows)} rows are yours to keep.`],
    ['How fresh is the data?', 'Checked by hand and refreshed every month. If a row is wrong, reply to the delivery email and I fix it, for free.'],
    ['Is it a subscription?', `No. ${usd(list.price_cents)} once, and the list is yours for good. Receipt and invoice come with the payment.`],
    ['Can I email these people?', 'Yes, one by one. Write a short personal note to each person, never a mass blast. That is also what gets replies.'],
    isStage(list)
      ? ['Which stage list is mine?', `Pick the round you are raising now. Every investor sits in one list only, placed by the cheque they usually write. ${STAGE_BANDS.map((b) => `${b.label}: ${b.band}.`).join(' ')}`]
      : sec
      ? [`What if I need more than one sector?`, `All ${SECTORS.length || 20} sector lists come as one set for $${n((SECTOR_BUNDLE.price_cents || 149000) / 100)}. See the bundle below.`]
      : ['What if I need more than one region?', `All 10 region lists are $${n(BUNDLE)}. Buy this one now and, if you upgrade within 10 days, what you paid counts towards the set. The link is in your follow-up email.`],
  ];
  return `<section class="faq" aria-label="Questions"><span class="script">before you buy</span><h2>Questions people ask me</h2>${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
}

// The offer: top 10 on the left, the value stack and the buy button on the right.
function offerBlock(list, { sheet = false } = {}) {
  const isFund = list.slug === 'climate-vcs-474';
  return `<div class="picksCol">
    <div class="head"><h3>Top 10 picks<span class="script">straight from the sheet</span></h3>${sheet ? `<button class="viewall" type="button" data-sheet>View all ${n(list.stats.rows)} <span aria-hidden="true">↗</span></button>` : `<small>${n(list.stats.rows)} in the full list</small>`}</div>
    <ul class="picks">${picks(list)}</ul>
    <p class="more">… and ${n(Math.max(0, list.stats.rows - 10))} more with the full ${isFund ? 'details' : (list.stats.emails || 0) / Math.max(1, list.stats.rows || 1) >= 0.4 ? 'emails and LinkedIn' : 'names, firms and roles'}.</p>
  </div>
  <div class="valueCol">
    <div class="buy">
      <div class="bigprice">${usd(list.price_cents)}<small>one time · yours forever</small></div>
      <button class="btn big" data-buy="${esc(list.slug)}">Get the list</button>
    </div>
    <p class="fine">Stripe checkout. Card, Apple Pay, Google Pay. Airtable + Excel by email in 2 minutes, receipt and invoice included.</p>
    <span class="script">what you get</span>
    ${valuePoints(list)}
    ${sheet ? builtBy() : ''}
  </div>`;
}

function preview(list) {
  return `<dialog class="preview" id="p-${esc(list.slug)}" aria-label="${esc(list.name)}">
  <div class="pvhead"><span class="script">${esc(list.short_name)}</span><h2>${esc(list.name)}</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>
  <section class="offer" ${toneAttr(list)}>${offerBlock(list)}</section>
  <div class="pvfoot pvbuy"><span><b>${usd(list.price_cents)}</b> one time · yours forever</span><button class="btn" data-buy="${esc(list.slug)}">Get the list</button></div>
</dialog>`;
}

// Spreadsheet preview. The first OPEN_ROWS rows show real name, photo, title, firm and country.
// After that, surname and firm are replaced by blurred placeholders, so the page can't be scraped
// into the product. Email and LinkedIn are always placeholders, never the data.
const OPEN_ROWS = 20;
const SHEET_ROWS = 60; // rows rendered in the preview; the rest is one closing line (500 full rows made a 7,000-node page)
const moreRow = (list, cols) => list.stats.rows > SHEET_ROWS ? `<tr class="morerow"><td colspan="${cols}">+ ${n(list.stats.rows - SHEET_ROWS)} more rows, unlocked when you buy</td></tr>` : '';
const FREE_ROWS = 10; // the first ten rows are free in full: email and LinkedIn included
const BLUR = {
  email: ['firstname@familyoffice.com', 'name@capitalpartners.eu', 'info.direct@holdings.com', 'first.last@wealth.com'],
  linkedin: ['linkedin.com/in/firstname-lastname', 'linkedin.com/in/name-surname-42'],
  surname: ['Lastname', 'Surname', 'Familyname', 'Name'],
  sector: ['Energy, Mobility, Industry', 'Food and agritech, Materials', 'Climate software, Energy'],
  ticket: ['€1–8m', '€2–10m', '€0.5–5m'],
  lead: ['Yes', 'No'],
  stage: ['Seed', 'Pre-seed · Seed', 'Seed · Series A'],
  firm: ['Family Office Holding', 'Capital Partners AG', 'Private Investments SA', 'Family Capital Ltd', 'Heritage Holdings'],
};
const bl = (k, i) => `<span class="blur">${BLUR[k][i % BLUR[k].length]}</span>`;

function fundSheetDialog(list) {
  const rows = (list.rows || []).slice(0, SHEET_ROWS).map((r, i) => {
    const x = r.extra || {};
    const open = i < OPEN_ROWS;
    const name = r.firm || r.name || '';
    const nameCell = open ? esc(name) : bl('firm', i);
    const avatar = open ? face({ ...r, name }, 48) : face({ name }, 48);
    // min/max come as plain numbers (millions of EUR) for most funds, as free text ("$30m - $50m") for some.
    const isNum = (v) => /^\d+(\.\d+)?$/.test(String(v ?? '').trim());
    const ticket = isNum(x.min) && isNum(x.max) ? `€${esc(x.min)}–${esc(x.max)}m` : esc([x.min, x.max].find((v) => v && !isNum(v)) || (x.min ? `from €${x.min}m` : x.max ? `up to €${x.max}m` : ''));
    return `<tr><td class="ix">${i + 1}</td><td class="nm"><span class="av">${avatar}</span>${nameCell}</td><td>${esc(x.stage || '')}</td><td>${esc(r.region || '')}</td><td>${open ? esc(x.sector || '') : bl('sector', i)}</td><td>${open ? ticket : bl('ticket', i)}</td><td>${open ? esc(x.lead || '') : bl('lead', i)}</td></tr>`;
  });
  return `<dialog class="preview sheetdlg" id="sheet" aria-label="All ${n(list.stats.rows)} funds">
  <div class="pvhead"><span class="script">the full list</span><h2>${n(list.stats.rows)} funds. The first ${OPEN_ROWS} in full, the rest unlock when you buy.</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>
  <div class="grid-wrap"><table class="sheettbl funds"><thead><tr><th class="ix">#</th><th>Fund</th><th>Stage</th><th>Region</th><th>Sector</th><th>Ticket</th><th>Leads rounds</th></tr></thead><tbody>${rows.join('')}${moreRow(list, 7)}</tbody></table></div>
  <div class="pvfoot"><span>Fund names, sectors, ticket sizes and who leads unlock when you buy.</span><button class="btn" data-buy="${esc(list.slug)}">Unlock all ${n(list.stats.rows)} for ${usd(list.price_cents)}</button></div>
</dialog>`;
}

// Sector lists: the repo only holds the ten public rows, so the sheet shows those and then blurred placeholders.
function sectorSheetDialog(list) {
  const SHOW = Math.min(100, list.stats.rows);
  const real = (list.rows || []).slice(0, FREE_ROWS);
  const cell = (k, i) => bl(k, i);
  const rows = [];
  for (let i = 0; i < SHOW; i++) {
    const r = real[i];
    if (r) {
      const x = r.extra || {};
      const mail = r.email ? `<a class="free" href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : esc(r.email_masked || '');
      rows.push(`<tr><td class="ix">${i + 1}</td><td class="nm"><span class="av">${face(r, 48)}</span>${esc(r.name)}</td><td>${esc(r.firm || '')}</td><td class="ct">${isoFor(r.country) ? flagImg(isoFor(r.country), 'flagc') : ''}${esc(r.country || '')}</td><td>${esc(x.stage || '')}</td><td>${esc(x.check || '')}</td><td>${mail}</td><td>${r.linkedin_url ? `<a class="free" href="${esc(r.linkedin_url)}" target="_blank" rel="noopener">View profile</a>` : cell('linkedin', i)}</td></tr>`);
    } else {
      rows.push(`<tr><td class="ix">${i + 1}</td><td class="nm"><span class="av"><span>?</span></span>${bl('firm', i)}</td><td>${bl('firm', i + 2)}</td><td class="ct">${bl('surname', i)}</td><td>${bl('stage', i)}</td><td>${bl('ticket', i)}</td><td>${bl('email', i)}</td><td>${bl('linkedin', i)}</td></tr>`);
    }
  }
  return `<dialog class="preview sheetdlg" id="sheet" aria-label="All ${n(list.stats.rows)} rows">
  <div class="pvhead"><span class="script">the full list</span><h2>${esc(poolNote(list))}${list.pool > list.stats.rows ? ` ${esc(list.short_name)} investors` : ' investors'}. The first ${FREE_ROWS} are free, in full. The rest unlock when you buy.</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>
  <div class="grid-wrap"><table class="sheettbl"><thead><tr><th class="ix">#</th><th>Name</th><th>Firm</th><th>Country</th><th>Stage</th><th>Cheque size</th><th>Email</th><th>LinkedIn</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <div class="pvfoot"><span>The first ${FREE_ROWS} are yours. The other ${n(Math.max(0, list.stats.rows - FREE_ROWS))} unlock when you buy, with ${(list.stats.verified || 0) >= list.stats.rows ? 'a verified email' : 'an email'} on every row and stage, cheque size and LinkedIn where we have them.</span><button class="btn" data-buy="${esc(list.slug)}">Unlock all ${n(list.stats.rows)} for ${usd(list.price_cents)}</button></div>
</dialog>`;
}

function sheetDialog(list) {
  if (list.slug === 'climate-vcs-474') return fundSheetDialog(list);
  if (isSector(list)) return sectorSheetDialog(list);
  const rows = (list.rows || []).slice(0, SHEET_ROWS).map((r, i) => {
    const label = r.name || r.firm || '';
    const x = r.extra || {};
    const open = i < OPEN_ROWS;
    const first = String(label).split(/\s+/)[0] || '';
    const nameCell = open ? esc(label) : r.name ? `${esc(first)} ${bl('surname', i)}` : bl('firm', i);
    const avatar = open ? face({ ...r, name: label }, 48) : face({ name: label }, 48);
    const firmCell = r.name ? (open ? esc(r.firm || '') : bl('firm', i)) : '';
    return `<tr><td class="ix">${i + 1}</td><td class="nm"><span class="av">${avatar}</span>${nameCell}</td><td>${esc(r.title || x.stage || '')}</td><td>${firmCell}</td><td class="ct">${isoFor(r.country) ? flagImg(isoFor(r.country), 'flagc') : ''}${esc(r.country || r.region || '')}</td><td>${i < FREE_ROWS && r.email ? `<a class="free" href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : bl('email', i)}</td><td>${i < FREE_ROWS && r.linkedin_url ? `<a class="free" href="${esc(r.linkedin_url)}" target="_blank" rel="noopener">View profile</a>` : bl('linkedin', i)}</td></tr>`;
  });
  return `<dialog class="preview sheetdlg" id="sheet" aria-label="All ${n(list.stats.rows)} rows">
  <div class="pvhead"><span class="script">the full list</span><h2>${n(list.stats.rows)} rows. The first ${FREE_ROWS} are free, in full. The rest unlock when you buy.</h2><button class="close" type="button" data-close aria-label="Close">×</button></div>
  <div class="grid-wrap"><table class="sheettbl"><thead><tr><th class="ix">#</th><th>Name</th><th>Title</th><th>Firm</th><th>Country</th><th>Email</th><th>LinkedIn</th></tr></thead><tbody>${rows.join('')}${moreRow(list, 7)}</tbody></table></div>
  <div class="pvfoot"><span>The first ${FREE_ROWS} are yours, emails and LinkedIn included. The other ${n(Math.max(0, list.stats.rows - FREE_ROWS))} unlock when you buy.</span><button class="btn" data-buy="${esc(list.slug)}">Unlock all ${n(list.stats.rows)} for ${usd(list.price_cents)}</button></div>
</dialog>`;
}

// One page, one offer: the featured list ($130). The other lists are chips that open the same offer in a dialog.
export function page(lists, featured) {
  const f = lists.find((l) => l.slug === featured) || lists[0];
  const others = lists.filter((l) => l !== f);
  const body = `
<header class="hero" ${toneAttr(f)}>
  <div class="title">
    ${brand()}
    ${featured ? crumbs(f) : ''}
    <div class="kick"><span class="script">${featured ? `you asked for ${esc(KICKER_NAME[f.slug] || f.short_name)}. here it is.` : 'hey, founders and fund managers'}</span></div>
    <div class="h1row">${LIST_FLAGS[f.slug] ? flagStack(LIST_FLAGS[f.slug], 'flags lg') : `<span class="flags lg" aria-hidden="true"><span class="fl iconfl">${ICONS[f.icon] || ICONS.globe}</span></span>`}<h1><span class="hl">${esc(f.name)}</span></h1></div>
    ${isSector(f) && f.pool ? `<p class="sub">${esc(poolNote(f))} ${esc(f.topic)} investors in our database, ranked by how well they fit, with ${(f.stats.verified || 0) >= f.stats.rows ? 'a verified email' : 'an email'} on every row.</p>` : ''}
  </div>
</header>

<section class="offer main" id="offer" ${toneAttr(f)}>${offerBlock(f, { sheet: true })}</section>
<div class="stickybuy" id="stickybuy"><span class="sp"><b>${usd(f.price_cents)}</b><small>one time · yours forever</small></span><button class="btn" data-buy="${esc(f.slug)}">Get the list</button></div>

${faq(f)}
${isStage(f) ? stageLadder(f.slug) : bundleBanner(isSector(f) ? 'sectors' : 'regions')}
${proofStrip()}
${sheetDialog(f)}`;
  const fit = (t) => (t.length <= 60 ? t : t.replace(/ · Climate Insiders$/, '').replace(/ · Investor list$/, ''));
  const title = featured ? fit(fit(`${f.name}${isSector(f) ? ' · Investor list' : ''} · Climate Insiders`)) : 'Investor lists for founders and funds · Climate Insiders';
  const baseDescription = featured
    ? `${f.tagline} ${n(f.stats.rows)} rows${isSector(f) ? '' : ', checked by hand'}. ${usd(f.price_cents)} one time.`
    : `Hand-checked investor lists for founders and fund managers: family offices in Europe, the US, UK, DACH, the Nordics, APAC and LatAm, plus LPs and climate VCs.`;
  // A short tagline can leave a list page near 105 characters, which both
  // Google and Ahrefs flag as thin. Short ones get the delivery promise,
  // which is true of every list, rather than producing a weak snippet.
  const description =
    featured && baseDescription.length < 125
      ? `${baseDescription} Delivered by email in minutes, one payment.`
      : baseDescription;
  const url = featured ? `${SITE}/${f.slug}` : `${SITE}/`;
  const ogImage = f.image_url || (featured && !isSector(f) ? `${SITE}/og/${f.slug}.png` : `${SITE}/og.png`);
  const org = { '@type': 'Organization', name: 'Climate Insiders', url: 'https://climateinsiders.com', logo: 'https://cdn.prod.website-files.com/657b1ee1812a034008e87de8/6585389a7f43d48ed7b3c851_fav-md.jpg' };
  const jsonld = featured
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: f.name,
        description: f.tagline,
        image: ogImage,
        url,
        sku: f.slug,
        category: 'Investor database',
        brand: { '@type': 'Brand', name: 'Climate Insiders' },
        offers: { '@type': 'Offer', price: (f.price_cents / 100).toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url, seller: org, hasMerchantReturnPolicy: RETURN_POLICY },
      }
    : { '@context': 'https://schema.org', '@graph': [{ ...org, '@id': 'https://climateinsiders.com/#org' }, { '@type': 'WebSite', name: 'Climate Insiders Investor Lists', url: `${SITE}/`, publisher: { '@id': 'https://climateinsiders.com/#org' } }] };
  return shell({ title, description, canonical: url, ogImage, jsonld, body, nav: isStage(f) ? 'stages' : isSector(f) ? 'sectors' : 'regions' });
}

// The grand slam offer: a stack of what they get, then one button.
function slamCard() {
  const item = (name, sub) => `<li><span class="ck">${SMALL_ICONS.check}</span><span><b>${name}</b><small>${sub}</small></span><em>included</em></li>`;
  return `<div class="slam">
  <span class="tag">buyers only · one-time offer</span>
  <h2>Get <span class="hl">all ${n(UPSELL_INVESTORS)} investors</span> from everywhere.</h2>
  <ul class="stack">
    ${item(`All ${n(UPSELL_INVESTORS)} investors`, `Every region, hand-checked and deduplicated.`)}
    ${item('Cold outreach kit', 'Everything you need to write to them.')}
    ${item('Fundraising kit', 'Everything you need to run the raise.')}
    ${item('Airtable + Excel, free fixes', 'Delivered like your first list. Wrong row? Reply, I fix it.')}
    ${item('1 year of the Climate Insiders newsletter', 'Read by 22,000+ readers.')}
  </ul>
  <div class="clock" data-clock><span class="digits"><b data-h>24</b>:<b data-m>00</b>:<b data-s>00</b></span><small>left to claim this. Buyers only, shown once, then it is gone.</small></div>
  <button class="btn big" data-upsell>Yes, give me everything · $${UPSELL}</button>
  <p class="fine" data-expired hidden>This offer has closed.</p>
</div>`;
}

// ---------- /all: the whole offer as a value ladder ----------
// Left: ten cards stacked like a deck (hover to fan them out). Right: price, then every list with its value, then the total.
const UNIQUE_EMAILS = 1363; // keep in sync with api/_lib.js
const DECK_NAME = { 'europe-500': 'Europe', 'usa-500': 'United States', 'uk-200': 'United Kingdom', 'dach-150': 'DACH', 'nordics-150': 'Nordics', 'france-benelux-150': 'France + Benelux', 'apac-200': 'Asia-Pacific', 'latam-canada-150': 'Canada + LatAm', 'lps-366': 'LPs and allocators', 'climate-vcs-474': 'Climate VCs' };
const DECK_KIND = { 'lps-366': 'LPs, funds of funds', 'climate-vcs-474': 'climate VC funds' };
const ALL_FLAGS = ['eu', 'us', 'gb', 'de', 'se', 'fr', 'sg', 'ca'];

const toneVars = (list) => { const [bg, ink] = TONES[list.slug] || ['#e8dcc6', '#1f1b16']; return `--tone:${bg};--tone-ink:${ink}`; };
const listFlags = (list, cls) => {
  const f = LIST_FLAGS[list.slug];
  return f ? flagStack(f.slice(0, 3), cls) : `<span class="${cls}" aria-hidden="true"><span class="fl iconfl">${ICONS[list.icon] || ICONS.globe}</span></span>`;
};
function rowMeta(list) {
  const st = list.stats || {};
  if (list.slug === 'climate-vcs-474') return `${n(st.rows)} funds · stage, ticket, sector`;
  const ratio = (st.emails || 0) / Math.max(1, st.rows || 1);
  return ratio >= 0.4 ? `${n(st.rows)} names · ${n(st.emails)} direct emails` : `${n(st.rows)} names · firms and roles`;
}

// The top 10 of a list, rendered inside its deck card (shown on hover, three styles: burst / drawer / inside).
function peekRows(list) {
  const isFund = list.slug === 'climate-vcs-474';
  return (list.sample || []).slice(0, 10).map((e, k) => {
    const x = e.extra || {};
    const iso = isFund ? null : isoFor(e.country);
    const name = isFund ? e.firm : e.name;
    const role = isFund ? [e.region, x.stage].filter(Boolean).join(' · ') : [e.title, e.firm].filter(Boolean).join(' · ');
    const third = !isFund && e.email ? maskEmail(e.email) : isFund ? String(x.sector || '').split(',')[0] : [e.city, e.country].filter(Boolean).join(', ');
    return `<span class="pi" style="--k:${k};--row:${k % 5};--col:${Math.floor(k / 5)}"><span class="pa">${face(e, 64)}${iso ? flagImg(iso, 'flagb') : ''}</span><span class="pw"><b>${esc(name)}</b><small>${esc(role)}</small><code>${esc(third)}</code></span></span>`;
  }).join('');
}

function deckCard(list, i) {
  return `<button class="dcard" type="button" data-slug="${esc(list.slug)}" data-open="${esc(list.slug)}" style="--i:${i};${toneVars(list)}" aria-label="${esc(list.name)}, ${usd(list.price_cents)} value">
  <span class="in">
    <span class="top">${listFlags(list, 'flags md')}<i class="vl">${usd(list.price_cents)}</i></span>
    <b class="ct">${esc(list.count_label)}</b>
    <span class="nm">${esc(DECK_NAME[list.slug] || list.short_name)}</span>
    <span class="kd">${esc(DECK_KIND[list.slug] || 'family offices')}</span>
    <i class="no">${pad(i + 1)}</i>
  </span>
  <span class="own">yours</span>
</button>`;
}

// The top 10 of a list, shown in the panel under the deck (the deck itself stays fully visible).
function peekPanel(list, i) {
  return `<div class="pp${i === 0 ? ' on' : ''}" data-for="${esc(list.slug)}" style="${toneVars(list)}" role="button" tabindex="0" aria-label="Open the full ${esc(list.name)} list">
  <div class="pph">${listFlags(list, 'flags sm')}<b>Top 10 · ${esc(DECK_NAME[list.slug] || list.short_name)}</b><span class="pn">${n(list.stats.rows)} ${list.slug === 'climate-vcs-474' ? 'funds' : 'names'}</span><button class="open" type="button" data-open="${esc(list.slug)}">Open the full list ↗</button></div>
  <div class="ppl">${peekRows(list)}</div>
</div>`;
}

function ladderRow(list, maxRows) {
  const pct = Math.max(6, Math.round(((list.stats.rows || 0) / maxRows) * 100));
  const name = DECK_NAME[list.slug] || list.short_name;
  return `<li><button class="lrow" type="button" data-slug="${esc(list.slug)}" data-open="${esc(list.slug)}" style="${toneVars(list)};--w:${pct}%" title="${esc(list.count_label + ' ' + list.card_name + ' · ' + rowMeta(list))}">
  ${listFlags(list, 'flags sm')}
  <span class="lt"><b>${esc(list.count_label)}</b><small>${esc(name)}</small></span>
  <em>${usd(list.price_cents)}</em>
  <span class="bar" aria-hidden="true"></span>
</button></li>`;
}

// /all: the bundle. Upsell emails land here (?u=<token> turns on upgrade pricing, see public/app.js).
export function allPage(lists) {
  const full = lists.reduce((a, l) => a + l.price_cents / 100, 0);
  const totalRows = lists.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const maxRows = Math.max(...lists.map((l) => l.stats.rows || 0));
  const perList = Math.round(BUNDLE / lists.length);
  const body = `
<header class="hero" style="--tone:#ffe3cc;--tone-ink:#c2410c">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script" id="all-kicker">all ten lists. one payment.</span></div>
    <div class="h1row">${flagStack(ALL_FLAGS, 'flags lg')}<h1>Every <span class="hl">investor list</span>.</h1></div>
  </div>
</header>

<section class="offer main allcard" id="offer">
  <div class="picksCol deckCol">
    <div class="head"><h3>All ${lists.length} lists<span class="script">one deck</span></h3><small>${n(totalRows)} rows · ${n(UNIQUE_INVESTORS)} unique investors</small></div>
    <div class="deck" id="deck">${lists.map(deckCard).join('\n')}</div>
    <div class="peekpanel" id="peekpanel" aria-live="polite">${lists.map(peekPanel).join('')}</div>
    <p class="more">Tap a card for its top 10.</p>
  </div>
  <div class="valueCol"><div class="vstack">
    <div class="buy">
      <div class="bigprice"><s class="was">$${full}</s><span class="js-price">$${BUNDLE}</span><small>one payment · yours forever</small></div>
      <button class="btn big" data-buy="all">Get all ${lists.length}</button>
    </div>
    <p class="fine">Card, Apple Pay, Google Pay · Airtable + Excel in 2 minutes</p>
    <p class="credit" id="all-credit" hidden></p>
    <span class="script">stack everything you get</span>
    <ul class="ladder">${lists.map((l) => ladderRow(l, maxRows)).join('')}</ul>
    <div class="tally" data-full="${full}">
      <div class="tl was"><span>Total value</span><b>$${full}</b></div>
      <div class="tl pay"><span>You pay today</span><b class="js-price">$${BUNDLE}</b></div>
      <p class="save" id="all-save">You save $${full - BUNDLE}. That is $${perList} a list instead of $${Math.round(full / lists.length)}.</p>
    </div></div>
  </div>
</section>
<div class="stickybuy" id="stickybuy"><span class="sp"><b class="js-price">$${BUNDLE}</b><small>all ${lists.length} lists · one payment</small></span><button class="btn" data-buy="all">Get all ${lists.length}</button></div>
${proofStrip()}`;
  return shell({
    title: 'All 10 investor lists · Climate Insiders',
    description: `${n(UNIQUE_INVESTORS)} investors across all 10 hand-checked lists: family offices in every region, LPs and climate VC funds. $${BUNDLE} once, delivered by email in minutes.`,
    canonical: `${SITE}/all`,
    ogImage: `${SITE}/og/all.png`,
    jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: 'All 10 Climate Insiders investor lists', description: `${n(UNIQUE_INVESTORS)} investors across 10 hand-checked lists.`, image: `${SITE}/og/all.png`, url: `${SITE}/all`, sku: 'all', brand: { '@type': 'Brand', name: 'Climate Insiders' }, offers: { '@type': 'Offer', price: String(BUNDLE) + '.00', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${SITE}/all`, hasMerchantReturnPolicy: RETURN_POLICY } },
    body,
    extraHead: '<meta name="x-page" content="all">',
    compactNav: true,
    nav: 'bundles',
  });
}

export function thanksPage() {
  const body = `
<header class="hero">
  <div class="title">
    ${brand()}
    <span class="script">paid. thank you.</span>
    <h1><span class="hl">You're in.</span></h1>
  </div>
</header>

<section class="offer main after" id="after">
  <div class="picksCol">
    <div class="head"><h3>Your list is ready<span class="script">yours for good</span></h3><small id="sentto">also emailed to you</small></div>
    <ul class="mylists" id="mylists"><li class="ph">Loading your list…</li></ul>
    <div class="next">
      <span class="script">three rules before you write to anyone</span>
      <ol>
        <li><b>Filter first.</b> Pick the twelve that fit your sector and stage. Twelve well-matched names beat five hundred cold ones.</li>
        <li><b>One email per person,</b> under 110 words, one specific line about them. A short second note 4 to 5 days later.</li>
        <li><b>Track it.</b> Use the Status column in the Excel file so you always know who replied and who to chase.</li>
      </ol>
    </div>
    <div class="proofs"><div class="raised"><small>They raised from</small><span class="wms">${WORDMARKS}</span></div><div class="pair">${quote(0)}${quote(2)}</div></div>
  </div>
  <div class="valueCol slamCol" id="slamcol">${slamCard()}</div>
</section>

<p class="thanks-small small">Nothing after ten minutes? Email <a href="mailto:yoann@climateinsiders.com">yoann@climateinsiders.com</a> with your receipt.</p>
<canvas id="confetti" aria-hidden="true"></canvas>`;
  return shell({ title: 'You are in · Climate Insiders Investor Lists', description: 'Your list is ready.', canonical: `${SITE}/thanks`, body });
}

// After the $390 grand slam offer: confirmation and direct access to everything they bought.
export function welcomePage() {
  const body = `
<header class="hero">
  <div class="title">
    ${brand()}
    <span class="script">paid. thank you.</span>
    <h1><span class="hl">You have everything.</span></h1>
  </div>
</header>

<section class="offer main after" id="welcome" data-investors="${n(UPSELL_INVESTORS)}">
  <div class="picksCol">
    <div class="head"><h3>Your full access<span class="script">yours for good</span></h3><small id="sentto">also emailed to you</small></div>
    <ul class="mylists" id="access"><li class="ph">Loading your access…</li></ul>
    <div class="proofs"><div class="raised"><small>They raised from</small><span class="wms">${WORDMARKS}</span></div><div class="pair">${quote(0)}${quote(2)}</div></div>
  </div>
  <div class="valueCol slamCol">
    <div class="slam">
      <span class="tag">offer unlocked</span>
      <h2>All <span class="hl">${n(UPSELL_INVESTORS)} investors</span> from everywhere are yours.</h2>
      <ul class="stack">
        <li><span class="ck">${SMALL_ICONS.check}</span><span><b>All ${n(UPSELL_INVESTORS)} investors</b><small>Every region. Open it on the left.</small></span><em>yours</em></li>
        <li><span class="ck">${SMALL_ICONS.check}</span><span><b>Cold outreach kit</b><small>Everything you need to write to them.</small></span><em>yours</em></li>
        <li><span class="ck">${SMALL_ICONS.check}</span><span><b>Fundraising kit</b><small>Everything you need to run the raise.</small></span><em>yours</em></li>
        <li><span class="ck">${SMALL_ICONS.check}</span><span><b>1 year of the newsletter</b><small>Read by 22,000+ readers.</small></span><em>yours</em></li>
      </ul>
      <div class="next start">
        <span class="script">start here</span>
        <ol>
          <li><b>Open the database</b> and filter by your sector and stage before anything else.</li>
          <li><b>Write to twelve, not five hundred.</b> One email per person, one specific line about them.</li>
          <li><b>Wrong row?</b> Reply to any email from me and I fix it. Free, forever.</li>
        </ol>
      </div>
    </div>
  </div>
</section>

<p class="thanks-small small">Anything missing? Email <a href="mailto:yoann@climateinsiders.com">yoann@climateinsiders.com</a> with your receipt.</p>
<canvas id="confetti" aria-hidden="true"></canvas>`;
  return shell({ title: 'You have everything · Climate Insiders Investor Lists', description: 'Your full access.', canonical: `${SITE}/welcome`, body });
}

// ---------- one tile for every list (regions and sectors look the same) ----------
const tileName = (l) => (isSector(l) ? l.short_name : DECK_NAME[l.slug] || l.short_name);
function tileFacts(l) {
  const st = l.stats || {};
  if (isSector(l)) return [`${n(st.verified || 0)} verified emails`, `${n(st.firms || 0)} funds`, `${n(st.countries || 0)} ${st.countries === 1 ? 'country' : 'countries'}`];
  if (l.slug === 'climate-vcs-474') return [`${n(st.rows)} funds`, 'stage, sector, ticket size'];
  if (l.slug === 'lps-366') return [`${n(st.rows)} names`, 'firms and roles'];
  const ratio = (st.emails || 0) / Math.max(1, st.rows || 1);
  return [ratio >= 0.4 ? `${n(st.emails)} direct emails` : `${n(st.rows)} named people`, `${n(st.firms || 0)} firms`, `${n(st.countries || 0)} ${st.countries === 1 ? 'country' : 'countries'}`];
}
function tile(l) {
  const band = isStage(l) && STAGE_BANDS.find((b) => b.slug === l.slug);
  const sub = band ? band.band : isSector(l) ? poolNote(l) : DECK_KIND[l.slug] || 'family offices';
  const faces = (l.sample || []).slice(0, 4).map((e) => `<span class="av">${face(e, 48)}</span>`).join('');
  return `<a class="tile" href="/${esc(l.slug)}" data-region="${esc(l.slug)}" ${toneAttr(l)}>
  <span class="tt">${listFlags(l, 'flags md')}<i class="tp">${usd(l.price_cents)}</i></span>
  <b class="tc">${esc(l.count_label)}</b>
  <span class="tn">${esc(tileName(l))}</span>
  <small class="ts">${esc(sub)}</small>
  <span class="tfaces" aria-hidden="true">${faces}</span>
  <ul class="tf">${tileFacts(l).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
  <span class="tg">See the list <b aria-hidden="true">→</b></span>
</a>`;
}

function crumbs(l) {
  const sec = isSector(l);
  const [href, label] = isStage(l) ? ['/stages', 'By stage'] : sec ? ['/sectors', 'By sector'] : ['/regions', 'By region'];
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="${href}">${label}</a><span aria-hidden="true">›</span><span>${esc(tileName(l))}</span></nav>`;
}

// "Want them all?" banner under every list, and on the browse pages.
function bundleBanner(kind) {
  const sec = kind === 'sectors';
  const lists = sec ? SECTORS : GEO;
  if (!lists.length) return '';
  const price = sec ? SECTOR_BUNDLE.price_cents / 100 : BUNDLE;
  const full = lists.reduce((a, l) => a + l.price_cents / 100, 0);
  const unique = sec ? SECTOR_BUNDLE.unique_investors : UNIQUE_INVESTORS;
  const href = sec ? '/all-sectors' : '/all';
  const facts = sec
    ? [`${n(unique)} unique investors`, `${lists.length} sectors, ${n(lists.reduce((a, l) => a + (l.stats.rows || 0), 0))} rows`, 'Stage and cheque size where we have them']
    : [`${n(unique)} unique investors`, `${lists.length} lists: 8 regions, LPs and climate VCs`, `${n(UNIQUE_EMAILS_PAGE)} direct emails`];
  return `<section class="bundle" aria-label="${sec ? 'All sector lists' : 'All region lists'}">
  <div class="bl"><span class="script">want them all?</span><h3>All ${lists.length} ${sec ? 'sector' : 'region'} lists</h3><ul>${facts.map((f) => `<li>${SMALL_ICONS.check}<span>${esc(f)}</span></li>`).join('')}</ul></div>
  <div class="br"><div class="bp"><s>$${n(full)}</s><b>$${n(price)}</b><small>one payment · yours forever · $${Math.round(price / lists.length)} a list</small></div>
  <div class="bb"><a class="btn ghost" href="${href}">See what's inside</a><button class="btn" data-buy="${sec ? 'sectors' : 'all'}">Get all ${lists.length} · $${n(price)}</button></div></div>
</section>`;
}
const UNIQUE_EMAILS_PAGE = 1363; // keep in sync with api/_lib.js UNIQUE_EMAILS

// ---------- / : two doors ----------
export function homePage() {
  const geoRows = GEO.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const secRows = SECTORS.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const geoFlags = ['eu', 'us', 'gb', 'de', 'se', 'fr', 'sg', 'ca'];
  const door = ({ href, label, big, text, stats, chips, cta, bundle }) => `<a class="door" href="${href}">
    <span class="dlabel">${label}</span>
    <b class="dbig">${big}</b>
    <p>${text}</p>
    <span class="dchips" aria-hidden="true">${chips}</span>
    <ul class="dstats">${stats.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <span class="dcta">${cta} <b aria-hidden="true">→</b></span>
    <small>${bundle}</small>
  </a>`;
  const body = `
<header class="hero" style="--tone:#ffe3cc;--tone-ink:#c2410c">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script">hey, founders and fund managers</span></div>
    <div class="h1row"><h1>Find the <span class="hl">investors</span> who back your raise.</h1></div>
    <p class="sub">Hand-checked investor lists with named decision makers. Pick how you want to search.</p>
  </div>
</header>
<section class="doors${STAGES.length ? ' three' : ''}">
  ${door({ href: '/regions', label: 'By region', big: `${GEO.length} lists`, text: 'Family offices, LPs and climate VCs in Europe, the US, the UK, DACH, the Nordics, APAC and LatAm.', stats: [`${n(geoRows)} named rows`, `${n(UNIQUE_INVESTORS)} unique investors`, `from ${usd(Math.min(...GEO.map((l) => l.price_cents)))} a list`], chips: flagStack(geoFlags, 'flags lg'), cta: 'Browse regions', bundle: `Or all ${GEO.length} for $${BUNDLE}` })}
  ${SECTORS.length ? door({ href: '/sectors', label: 'By sector', big: `${SECTORS.length} lists`, text: `The funds that back AI, fintech, climate tech, real estate, defense and ${Math.max(0, SECTORS.length - 5)} more sectors. Ranked by fit.`, stats: [`${n(secRows)} investors`, 'An email on every row', `${usd(SECTORS[0].price_cents)} a list`], chips: `<span class="flags lg" aria-hidden="true">${['ai', 'fintech', 'climate', 'proptech', 'defense', 'health', 'cyber', 'energy'].map((k) => `<span class="fl iconfl">${ICONS[k]}</span>`).join('')}</span>`, cta: 'Browse sectors', bundle: `Or all ${SECTORS.length} for $${n(SECTOR_BUNDLE.price_cents / 100)}` }) : ''}
  ${STAGES.length ? door({ href: '/stages', label: 'By stage', big: `${STAGES.length} lists`, text: 'Pre-seed angels and family offices, seed and Series A funds, up to the growth funds and institutions. Placed by the cheque they write.', stats: [`${n(STAGES.reduce((a, l) => a + (l.stats.rows || 0), 0))} investors`, 'A verified email on every row', `${usd(STAGES[0].price_cents)} a list`], chips: `<span class="flags lg" aria-hidden="true">${['preseed', 'seed', 'series-a', 'series-b', 'growth'].map((k) => `<span class="fl iconfl">${ICONS[k] || ''}</span>`).join('')}</span>`, cta: 'Browse stages', bundle: 'Pick the round you are raising' }) : ''}
</section>
${proofStrip()}`;
  return shell({
    title: 'Investor lists for founders and funds · Climate Insiders',
    description: 'Hand-checked investor lists for founders and fund managers: by region (family offices, LPs, climate VCs), by sector (AI, fintech, climate tech and more) and by stage.',
    canonical: `${SITE}/`,
    jsonld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'Organization', '@id': 'https://climateinsiders.com/#org', name: 'Climate Insiders', url: 'https://climateinsiders.com', logo: 'https://cdn.prod.website-files.com/657b1ee1812a034008e87de8/6585389a7f43d48ed7b3c851_fav-md.jpg' }, { '@type': 'WebSite', name: 'Climate Insiders Investor Lists', url: `${SITE}/`, publisher: { '@id': 'https://climateinsiders.com/#org' } }] },
    body,
    nav: true,
  });
}

// ---------- /regions: a map, then one tile per list ----------
const MAP = (() => { try { return JSON.parse(readFileSync(new URL('../data/world-map.json', import.meta.url), 'utf8')); } catch { return null; } })();
function worldMap() {
  if (!MAP) return '';
  const label = { 'europe-500': 'Rest of Europe', 'uk-200': 'United Kingdom', 'dach-150': 'DACH', 'nordics-150': 'Nordics', 'france-benelux-150': 'France + Benelux', 'usa-500': 'United States', 'latam-canada-150': 'Canada + LatAm', 'apac-200': 'Asia-Pacific' };
  const groups = Object.entries(MAP.groups).map(([slug, parts]) => {
    const l = GEO.find((x) => x.slug === slug);
    if (!l) return '';
    const dots = (MAP.markers[slug] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('');
    return `<a class="rg" href="/${esc(slug)}" data-region="${esc(slug)}" style="--c:${(TONES[slug] || [])[1] || '#1f1b16'}" aria-label="${esc(label[slug] || slug)}"><title>${esc(label[slug] || slug)}</title>${parts.map((p) => `<path d="${p.d}"/>`).join('')}${dots}</a>`;
  }).join('');
  return `<svg class="wmap" viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="Map of the regions covered"><path class="land" d="${MAP.other}"/>${groups}</svg>`;
}

export function regionsPage() {
  const geo = GEO.filter((l) => LIST_FLAGS[l.slug]);
  const special = GEO.filter((l) => !LIST_FLAGS[l.slug]);
  const body = `
<header class="hero" style="--tone:#dbe8f5;--tone-ink:#1f5a9c">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script">pick where you are raising</span></div>
    <div class="h1row"><h1>Investor lists <span class="hl">by region</span></h1></div>
    <p class="sub">${GEO.length} lists, ${n(UNIQUE_INVESTORS)} unique investors. Click a region on the map or pick a list below.</p>
  </div>
</header>
<section class="mapcard regionhub"><div class="mapwrap">${worldMap()}</div><p class="maphint">Europe 500 covers every country in Europe. The regional lists go deeper on the UK, DACH, the Nordics and France + Benelux.</p></section>
<section class="tiles regionhub" aria-label="Region lists">${geo.map(tile).join('')}</section>
<h2 class="tiles-title"><span class="script">not tied to a place</span>Specialist lists</h2>
<section class="tiles two regionhub" aria-label="Specialist lists">${special.map(tile).join('')}</section>
${bundleBanner('regions')}
${proofStrip()}`;
  return shell({
    title: 'Investor lists by region · Climate Insiders',
    description: `${GEO.length} hand-checked investor lists by region: family offices in Europe, the US, the UK, DACH, the Nordics, Benelux, APAC and LatAm, plus LPs and climate VC funds.`,
    canonical: `${SITE}/regions`,
    body,
    nav: 'regions',
  });
}

// ---------- stage lists: the ladder (pre-seed to growth) and the /stages hub ----------
const STAGE_BANDS = [
  { slug: 'preseed-500', label: 'Pre-seed', band: 'angels, family offices and funds writing under about $750k' },
  { slug: 'seed-500', label: 'Seed', band: 'cheques of about $750k to $3M' },
  { slug: 'series-a-500', label: 'Series A', band: 'about $3M to $12M' },
  { slug: 'series-b-500', label: 'Series B', band: 'about $12M to $40M' },
  { slug: 'growth-500', label: 'Growth', band: 'large funds and institutions, $25M and up' },
];
function stageLadder(current) {
  const steps = STAGE_BANDS.map((b) => ({ ...b, l: STAGES.find((x) => x.slug === b.slug) })).filter((b) => b.l);
  if (steps.length < 2) return '';
  return `<section class="stageladder" aria-label="Investor lists by stage">
  <span class="script">${current ? 'raising a different round?' : 'pick your round'}</span>
  <ol>${steps.map((b, i) => `<li><a class="stagestep${b.slug === current ? ' on' : ''}" href="/${esc(b.slug)}"${b.slug === current ? ' aria-current="page"' : ''} ${toneAttr(b.l)}>
    <span class="si">${ICONS[b.l.icon] || ICONS.globe}</span><b>${esc(b.label)}</b><small>${esc(b.band)}</small><i>${esc(b.l.count_label)} investors · ${usd(b.l.price_cents)}</i></a>${i < steps.length - 1 ? '<span class="arrow" aria-hidden="true">→</span>' : ''}</li>`).join('')}</ol>
</section>`;
}

export function stagesPage() {
  const lists = STAGE_BANDS.map((b) => STAGES.find((x) => x.slug === b.slug)).filter(Boolean);
  const rows = lists.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const body = `
<header class="hero" style="--tone:#efe1fb;--tone-ink:#6b2fa3">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script">the right cheque for your round</span></div>
    <div class="h1row"><h1>Investor lists <span class="hl">by stage</span></h1></div>
    <p class="sub">${lists.length} lists, ${n(rows)} investors, ${usd(lists[0]?.price_cents || 13000)} each. From the angels who write your first cheque to the funds that lead a growth round. Every investor sits in one list only, placed by the cheque they usually write.</p>
  </div>
</header>
<section class="tiles five" aria-label="Stage lists">${lists.map(tile).join('')}</section>
<section class="stagehow" aria-label="How the stage lists are built">
  <span class="script">how they are built</span>
  <h2>One investor, one stage</h2>
  <p>A fund that says it does "seed to growth" is useless to you until you know where it actually writes cheques. So each investor is placed by the midpoint of their usual cheque, not by the stages they list on their website.</p>
  <ul class="checks">
    <li>${SMALL_ICONS.check}<span>Named decision makers only: partners, principals, angels and family office heads. No analysts, no scouts.</span></li>
    <li>${SMALL_ICONS.check}<span>A few people per fund at most, so one firm never fills the list.</span></li>
    <li>${SMALL_ICONS.check}<span>A verified email on every row, re-checked with Apollo on 1 December. Wrong row? Reply to the delivery email and I fix it, for free.</span></li>
    <li>${SMALL_ICONS.check}<span>Thesis, portfolio highlights and a line on how to approach each one, where we have them.</span></li>
  </ul>
</section>
${proofStrip()}`;
  return shell({
    title: 'Investor lists by stage · Climate Insiders',
    description: `${lists.length} investor lists by stage: pre-seed angels and family offices, seed, Series A, Series B and growth funds. A verified email on every row. ${usd(lists[0]?.price_cents || 13000)} each.`,
    canonical: `${SITE}/stages`,
    body,
    nav: 'stages',
  });
}

// ---------- /sectors: one tile per sector ----------
export function sectorsPage() {
  const lists = SECTORS;
  const rows = lists.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const body = `
<header class="hero" style="--tone:#d8efe0;--tone-ink:#1b7a4a">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script">investors who back your sector</span></div>
    <div class="h1row"><h1>Investor lists <span class="hl">by sector</span></h1></div>
    <p class="sub">${lists.length} lists, ${n(rows)} investors, ${usd(lists[0]?.price_cents || 13000)} each. Ranked by how well they fit, with a direct email on every row.</p>
  </div>
</header>
<section class="tiles quad" aria-label="Sector lists">${lists.map(tile).join('')}</section>
${bundleBanner('sectors')}
${proofStrip()}`;
  return shell({
    title: 'Investor lists by sector · Climate Insiders',
    description: `${lists.length} investor lists by sector (AI, fintech, climate tech, real estate, defense and more). Ranked by fit, with a direct email on every row. ${usd(lists[0]?.price_cents || 13000)} each.`,
    canonical: `${SITE}/sectors`,
    body,
    nav: 'sectors',
  });
}

// ---------- /bundles: the two bundles side by side ----------
export function bundlesPage() {
  const body = `
<header class="hero" style="--tone:#efe5d2;--tone-ink:#6b4f1d">
  <div class="title">
    ${brand()}
    <div class="kick"><span class="script">one payment, everything inside</span></div>
    <div class="h1row"><h1>The <span class="hl">bundles</span></h1></div>
    <p class="sub">Every list in a group, delivered as Excel in one email. Yours forever.</p>
  </div>
</header>
<div class="bundles">${bundleBanner('regions')}${SECTORS.length ? bundleBanner('sectors') : ''}</div>
${proofStrip()}`;
  return shell({ title: 'Investor list bundles · Climate Insiders', description: `Buy every list at once: all ${GEO.length} region lists for $${BUNDLE}${SECTORS.length ? `, or all ${SECTORS.length} sector lists for $${n(SECTOR_BUNDLE.price_cents / 100)}` : ''}. Hand-checked contacts, one payment, delivered by email in minutes.`, canonical: `${SITE}/bundles`, body, nav: 'bundles' });
}

// ---------- /all-sectors: the sector bundle ----------
export function allSectorsPage() {
  const lists = SECTORS;
  const price = SECTOR_BUNDLE.price_cents / 100;
  const full = lists.reduce((a, l) => a + l.price_cents / 100, 0);
  const rows = lists.reduce((a, l) => a + (l.stats.rows || 0), 0);
  const row = (l) => `<li><a class="srow" href="/${esc(l.slug)}" ${toneAttr(l)}>${listFlags(l, 'flags sm')}<span class="sn"><b>${esc(l.count_label)}</b> ${esc(l.short_name)}</span><em>${usd(l.price_cents)}</em></a></li>`;
  const body = `
<header class="hero" style="--tone:#d8efe0;--tone-ink:#1b7a4a">
  <div class="title">
    ${brand()}
    ${`<nav class="crumbs" aria-label="Breadcrumb"><a href="/bundles">Bundles</a><span aria-hidden="true">›</span><span>All sectors</span></nav>`}
    <div class="kick"><span class="script">every sector. one payment.</span></div>
    <div class="h1row"><h1>All <span class="hl">${lists.length} sector lists</span></h1></div>
  </div>
</header>
<section class="offer main sectorbundle" id="offer">
  <div class="picksCol">
    <div class="head"><h3>What is inside<span class="script">${lists.length} lists</span></h3><small>${n(rows)} rows · ${n(SECTOR_BUNDLE.unique_investors)} unique investors</small></div>
    <ul class="srows">${lists.map(row).join('')}</ul>
  </div>
  <div class="valueCol">
    <div class="buy">
      <div class="bigprice"><s class="was">$${n(full)}</s>$${n(price)}<small>one payment · yours forever</small></div>
      <button class="btn big" data-buy="sectors">Get all ${lists.length}</button>
    </div>
    <p class="fine">Stripe checkout. Card, Apple Pay, Google Pay. One Excel file per list by email in 2 minutes, receipt and invoice included.</p>
    <span class="script">what you get</span>
    <ul class="checks">
      <li>${SMALL_ICONS.check}<span>${lists.length} sector lists, ${n(rows)} rows, ${n(SECTOR_BUNDLE.unique_investors)} unique investors.</span></li>
      <li>${SMALL_ICONS.check}<span>Ranked by fit: the best matches for each sector come first.</span></li>
      <li>${SMALL_ICONS.check}<span>Stage and cheque size on most rows, a verified email on the large majority.</span></li>
      <li>${SMALL_ICONS.check}<span>Status, last touch and notes columns plus a pipeline tab, ready to work.</span></li>
      <li>${SMALL_ICONS.check}<span>Wrong row? Reply, I fix it. Free, forever.</span></li>
    </ul>
    <p class="save">You save $${n(full - price)}. That is $${Math.round(price / lists.length)} a list instead of $${Math.round(full / lists.length)}.</p>
  </div>
</section>
<div class="stickybuy" id="stickybuy"><span class="sp"><b>$${n(price)}</b><small>all ${lists.length} sector lists</small></span><button class="btn" data-buy="sectors">Get all ${lists.length}</button></div>
${proofStrip()}`;
  return shell({
    title: `All ${lists.length} investor lists by sector · Climate Insiders`,
    description: `${n(SECTOR_BUNDLE.unique_investors)} unique investors across all ${lists.length} sector lists: AI, fintech, climate tech, biotech, defense and more. $${n(price)} once, delivered by email in minutes.`,
    canonical: `${SITE}/all-sectors`,
    body,
    nav: 'bundles',
  });
}
