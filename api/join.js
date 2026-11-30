import { randomUUID } from 'node:crypto';
import { json, env, isEmail } from './_lib.js';
import { sequence, render, CAL_INVESTOR, CAL_FOUNDER, button, shell, esc, INK, MUTED, PAGE } from './_forms-mail.js';

// The single endpoint behind the website forms (investor, founder, contact).
// One function on purpose, so adding forms does not add serverless functions.
//
//   POST {action:'upload', filename, size}  -> signed URL to upload a pitch deck
//   POST {kind, ...fields}                  -> saves to Airtable, emails everyone
//   GET/POST ?stop=<ids>                    -> cancels scheduled follow-ups
//
// History: these replace Typeform. The old investor Typeform sat closed for
// eighteen months and nobody was told. So here a failed Airtable write becomes
// an email to the owner carrying every answer, and the owner is told about
// every submission either way.
//
// Substack has no subscribe API and blocks server requests. When the visitor
// ticks the newsletter box, the popup script hands the email to Substack from
// their own browser and Substack mails them a one-click confirmation; the
// emails here keep a fallback link in case that hand-off was blocked.

// Founder pitches have their own base: the workspace is on Airtable's free plan,
// which caps each base at 1,000 rows and 1 GB of attachments.
const TABLES = {
  investor: { base: 'appLZFv8yLM6DmF4V', id: 'tbloLkPqh9WWdudee', label: 'investor signup' },
  founder: { base: 'app5l8j491jy8dUee', id: 'tbln03h086hcKeRrI', label: 'founder pitch' },
  contact: { base: 'appLZFv8yLM6DmF4V', id: 'tblKf0QICEfVSpTqS', label: 'contact message' },
};
const BUCKET = 'ci-pitch-decks';
const SITE = 'https://lists.climateinsiders.com';
const SUBSTACK = 'https://climateinsiders.substack.com/subscribe';
const DECK_TYPES = { pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', key: 'application/vnd.apple.keynote', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
export const MAX_DECK = 100 * 1024 * 1024; // the ci-pitch-decks bucket allows 100 MB (raised 30 Nov 2026)

const ALLOWED_ORIGIN = /^https:\/\/([a-z0-9-]+\.)?climateinsiders\.com$|^https:\/\/ci-lists[a-z0-9-]*\.vercel\.app$/i;
const LINKISH = /(https?:|www\.|\/|@|<|>|[a-z0-9-]+\.(com|net|org|io|ru|cn|xyz|top|info|co)\b)/i;
const HARDLINK = /(https?:|www\.|\/\/|<|>)/i;
const hits = new Map();
function limited(req, max) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > max;
}

class Bad extends Error {}
const one = (s, max = 200) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const many = (s, max = 4000) => String(s ?? '').replace(/\r/g, '').trim().slice(0, max);
const list = (a) => (Array.isArray(a) ? a.map((t) => one(t, 80)).filter(Boolean).slice(0, 20) : []);
function need(b, key, label, max = 200) { const v = one(b[key], max); if (!v) throw new Bad(`${label} is required.`); return v; }
function webUrl(v, label, required) {
  let s = one(v, 300);
  if (!s) { if (required) throw new Bad(`${label} is required.`); return ''; }
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try { const u = new URL(s); if (!u.hostname.includes('.')) throw 0; return u.href; } catch { throw new Bad(`${label} does not look like a web address.`); }
}
// "1.5m", "750k", "$2,000,000" -> number
export function money(v, label) {
  const m = String(v ?? '').toLowerCase().replace(/[$€£,\s]/g, '').match(/^(\d+(?:\.\d+)?)(k|m|mn|b|bn)?$/);
  if (!m) throw new Bad(`${label} should be a number, for example 750000 or 1.5m.`);
  return Math.round(Number(m[1]) * ({ k: 1e3, m: 1e6, mn: 1e6, b: 1e9, bn: 1e9 }[m[2]] || 1));
}

const sbUrl = () => `${env('SUPABASE_URL')}/storage/v1`;
async function storage(path, body, method = 'POST') {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || env('SUPABASE_SECRET_KEY');
  const res = await fetch(sbUrl() + path, { method, headers: { apikey: key, Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(`storage ${path.split('?')[0]} -> ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function uploadTicket(b) {
  const raw = one(b.filename, 160);
  const ext = (raw.split('.').pop() || '').toLowerCase();
  if (!DECK_TYPES[ext]) throw new Bad('Upload your deck as PDF, PowerPoint, Keynote or Word.');
  const size = Number(b.size);
  if (!Number.isFinite(size) || size <= 0) throw new Bad('That file looks empty.');
  if (size > MAX_DECK) throw new Bad('That file is over 100 MB. Export a smaller PDF and try again.');
  const safe = raw.normalize('NFKD').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').slice(-90) || `deck.${ext}`;
  const path = `web/${randomUUID()}/${safe}`;
  const out = await storage(`/object/upload/sign/${BUCKET}/${path}`, {});
  return { path, uploadUrl: sbUrl() + out.url, contentType: DECK_TYPES[ext] };
}

async function deckLink(path) {
  if (!/^web\/[0-9a-f-]{36}\/[\w.\-]{1,100}$/.test(path)) throw new Bad('Please attach your deck again.');
  try {
    // Long lived: this is the link kept on the Airtable row. The bucket is private.
    const out = await storage(`/object/sign/${BUCKET}/${path}`, { expiresIn: 60 * 60 * 24 * 365 * 10 });
    const filename = path.split('/').pop();
    return { filename, url: `${sbUrl()}${out.signedURL}&download=${encodeURIComponent(filename)}` };
  } catch (e) {
    console.error('[join] deck not found:', e.message);
    throw new Bad('Your deck did not finish uploading. Please attach it again.');
  }
}

// Turns the posted form into Airtable fields plus what the emails need.
async function parse(kind, b) {
  const email = one(b.email).toLowerCase();
  if (!isEmail(email) || !/\.[^@\s]{2,}$/.test(email)) throw new Bad('Enter a valid email address.');
  if (b.gdpr !== true) throw new Bad('Please accept the terms to continue.');
  const newsletter = b.newsletter === true;
  const now = new Date().toISOString();
  const source = one(b.source) || `website ${kind} form`;

  if (kind === 'contact') {
    const name = need(b, 'name', 'Your name', 120);
    if (LINKISH.test(name)) throw new Bad('Please enter just your name.');
    const message = many(b.message);
    if (!message) throw new Bad('Please write your message.');
    return { email, newsletter, firstName: name.split(' ')[0], who: name, fields: {
      Name: name, Email: email, Category: need(b, 'category', 'A category', 40), Location: one(b.location, 80),
      LinkedIn: webUrl(b.linkedin, 'LinkedIn', false), 'Company URL': webUrl(b.company_url, 'Company website', false),
      'Partnership type': list(b.partnership_type), 'Investor type': list(b.investor_type), 'Investment stages': list(b.stages),
      Industries: list(b.industries), 'Investment thesis': one(b.thesis, 400), Role: list(b.role), Message: message,
      'Newsletter consent': newsletter, Source: source, 'Submitted at': now,
    } };
  }

  const firstName = need(b, 'first_name', 'First name', 100);
  const lastName = need(b, 'last_name', 'Last name', 100);
  if (LINKISH.test(firstName) || LINKISH.test(lastName)) throw new Bad('Please enter just your name.');

  if (kind === 'investor') {
    return { email, newsletter, firstName, who: `${firstName} ${lastName}`, fields: {
      'First Name': firstName, 'Last Name': lastName, Email: email, Country: one(b.country, 100), Phone: one(b.phone, 40),
      'How much capital do you want to commit?': one(b.ticket, 80), 'Other amount': one(b.ticket_other, 80),
      'What would be your ideal investing format?': one(b.format, 80),
      'Main motivation to invest in Climate Tech Startup': list(b.motivations),
      'Investment targets': list(b.targets), 'Open to secondaries': one(b.secondaries, 40),
      'Newsletter consent': newsletter, 'GDPR consent': true, Source: source, 'Submitted at': now,
    } };
  }

  const startup = need(b, 'startup', 'Startup name', 120);
  if (HARDLINK.test(startup)) throw new Bad('Please enter just the startup name.');
  const trl = Number(b.trl);
  if (!Number.isInteger(trl) || trl < 1 || trl > 9) throw new Bad('Pick a technology readiness level from 1 to 9.');
  const closing = one(b.closing_date, 10);
  const coaching = b.coaching === 'Yes';
  const fields = {
    Startup: startup, 'First Name': firstName, 'Last Name': lastName, Email: email, Country: need(b, 'country', 'Country', 100),
    'LinkedIn page': webUrl(b.linkedin, 'LinkedIn page', true), Website: webUrl(b.website, 'Website', true),
    Sector: need(b, 'sector', 'Sector', 120), Stage: need(b, 'stage', 'Stage', 40), TRL: trl,
    'Valuation (USD)': money(b.valuation, 'Valuation'), 'Raising (USD)': money(b.raising, 'Amount raising'),
    'Other investors': many(b.investors, 1500), 'Closing date': /^\d{4}-\d{2}-\d{2}$/.test(closing) ? closing : '',
    WhatsApp: one(b.whatsapp, 40), 'Wants pitch coaching': b.coaching === 'Yes' ? 'Yes' : 'No',
    'Agreed to terms': true, 'Newsletter consent': newsletter, Source: source, 'Submitted at': now,
  };
  const deck = await deckLink(one(b.deck_path, 220));
  fields['Pitch deck'] = [deck];
  fields['Deck link'] = deck.url;
  fields['Deck storage path'] = one(b.deck_path, 220);
  return { email, newsletter, firstName, startup, coaching, deck, who: `${startup} (${firstName} ${lastName})`, fields };
}

async function airtableCreate({ base, id }, fields) {
  const key = env('AIRTABLE_API_KEY', '');
  if (!key) throw new Error('AIRTABLE_API_KEY missing');
  let payload = { ...fields };
  // A single unknown column makes Airtable reject the whole row, so drop it and
  // retry: schema drift can cost a column, never the lead.
  for (let i = 0; i < 8; i++) {
    const res = await fetch(`https://api.airtable.com/v0/${base}/${id}`, {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: [{ fields: payload }], typecast: true }),
    });
    if (res.ok) {
      const out = await res.json().catch(() => ({}));
      return { dropped: Object.keys(fields).filter((k) => !(k in payload)), id: out.records?.[0]?.id || '' };
    }
    const body = await res.text();
    const miss = body.match(/Unknown field name:\s*\\?"([^"\\]+)/i);
    if (res.status === 422 && miss && miss[1] in payload) { delete payload[miss[1]]; continue; }
    // If the attachment is what Airtable refuses (storage cap), keep the row: the
    // deck link on it still works.
    if ((res.status === 422 || res.status === 413) && 'Pitch deck' in payload && /attach/i.test(body)) { delete payload['Pitch deck']; continue; }
    throw new Error(`airtable ${res.status}: ${body.slice(0, 300)}`);
  }
  throw new Error('airtable: too many unknown fields');
}

async function resend(message) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('EMAIL_FROM', 'Yoann Berno <yoann@climateinsiders.com>'), reply_to: env('EMAIL_REPLY_TO', 'yoann@climateinsiders.com'), ...message }),
  });
  if (!res.ok) throw new Error(`Resend -> ${res.status} ${await res.text()}`);
  return res.json();
}

// The owner's notification: readable on a phone, key facts first, one answer
// per row, and the two actions that matter (invite to a call, open the row).
// Hitting reply writes to the person who signed up.
const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|web|mail|yandex|zoho|hey|fastmail|tutanota|orange|free|libero|t-online)\./i;
const LABELS = {
  'How much capital do you want to commit?': 'Ticket per year', 'Other amount': 'Amount (other)',
  'What would be your ideal investing format?': 'Format', 'Main motivation to invest in Climate Tech Startup': 'Motivation',
  'Investment targets': 'Sectors', 'Open to secondaries': 'Open to secondaries', 'Newsletter consent': 'Wants the newsletter',
  'GDPR consent': 'Accepted terms', 'Agreed to terms': 'Accepted terms', 'Valuation (USD)': 'Valuation', 'Raising (USD)': 'Raising',
  'Wants pitch coaching': 'Wants pitch coaching', 'Other investors': 'Other investors', 'LinkedIn page': 'LinkedIn',
};
const LATE = new Set(['Series A', 'Series B', 'Series C', 'Growth']);
const SEEDISH = new Set(['Seed', 'Late seed', 'Bridge round']);
const HIDE = new Set(['First Name', 'Last Name', 'Name', 'Email', 'Phone', 'WhatsApp', 'Pitch deck', 'Deck link', 'Deck storage path', 'Submitted at', 'Source', 'GDPR consent', 'Agreed to terms']);
const day = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : v; };
const usd = (n) => `$${Number(n).toLocaleString('en-US')}`;
const when = (iso) => { try { return `${new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))} Lisbon time`; } catch { return iso; } };
function show(k, v) {
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.join(', ');
  if (k === 'Valuation (USD)' || k === 'Raising (USD)') return usd(v);
  if (k === 'Closing date') return day(v);
  return String(v);
}

export function ownerMail(kind, d, saved, reason, recordId) {
  const f = d.fields, t = TABLES[kind];
  const airtable = `https://airtable.com/${t.base}/${t.id}${recordId ? `/${recordId}` : ''}`;
  const first = d.firstName;
  const domain = d.email.split('@')[1] || '';
  const org = domain && !FREE_MAIL.test(domain) ? domain : '';
  const ticket = f['How much capital do you want to commit?'] === 'Other' ? (f['Other amount'] || 'Other') : f['How much capital do you want to commit?'];
  // [label, value, source fields shown here instead of under the answers]
  const facts = (kind === 'investor' ? [['Ticket per year', ticket, ['How much capital do you want to commit?', 'Other amount']], ['Format', String(f['What would be your ideal investing format?'] || '').split(':')[0], ['What would be your ideal investing format?']], ['Country', f.Country, ['Country']]]
    : kind === 'founder' ? [['Raising', f['Raising (USD)'] && usd(f['Raising (USD)']), ['Raising (USD)']], ['Valuation', f['Valuation (USD)'] && usd(f['Valuation (USD)']), ['Valuation (USD)']], ['Stage', f.Stage, ['Stage']], ['TRL', f.TRL && `${f.TRL} of 9`, ['TRL']]]
      : [['Category', f.Category, ['Category']], ['Location', f.Location, ['Location']]]).filter(([, v]) => v);
  const shown = new Set(facts.flatMap(([, , keys]) => keys).filter((k) => !(kind === 'investor' && k === 'What would be your ideal investing format?')));
  // Priority pitch: Series A and later, or a seed round of $2M or more.
  const raising = Number(f['Raising (USD)']) || 0;
  const priority = kind === 'founder' && (LATE.has(f.Stage) || (SEEDISH.has(f.Stage) && raising >= 2e6));
  const heading = kind === 'investor' ? 'New investor signup' : kind === 'founder' ? (priority ? 'Priority pitch' : 'New founder pitch') : 'New contact message';
  const subject = `${saved ? '' : 'Add to Airtable: '}${kind === 'investor' ? `New investor: ${d.who}${ticket ? `, ${ticket}` : ''}`
    : kind === 'founder' ? `${priority ? 'Priority pitch' : 'New pitch'}: ${d.who}, ${f.Stage}${raising ? `, raising ${usd(raising)}` : ''}`
      : `New message: ${d.who}${f.Category ? ` (${f.Category})` : ''}`}`;
  const cal = kind === 'founder' ? CAL_FOUNDER : CAL_INVESTOR;
  const invite = kind === 'contact' ? '' : `mailto:${d.email}?subject=${encodeURIComponent(kind === 'founder' ? `Your pitch: ${d.startup}` : 'Climate Insiders: a quick call?')}&body=${encodeURIComponent(kind === 'founder'
    ? `Hi ${first},\n\nThanks for sending us the deck for ${d.startup}. I would like to learn more about your round and whether we can help you raise it. Do you have 15 minutes? Pick any time that suits you here: ${cal}\n\nBest,\nYoann`
    : `Hi ${first},\n\nThanks for joining the Climate Insiders investor list. I would like to learn more about what you invest in. Do you have 15 minutes? Pick any time that suits you here: ${cal}\n\nBest,\nYoann`)}`;
  const rows = Object.entries(f).filter(([k, v]) => !HIDE.has(k) && !shown.has(k) && v !== '' && v !== undefined && !(Array.isArray(v) && !v.length));
  // Two key facts per row: four in a row is too wide for a phone.
  const tile = ([k, v]) => `<td width="50%" valign="top" bgcolor="${PAGE}" style="background:${PAGE};border-radius:12px;padding:12px 14px;border:4px solid #ffffff"><span style="display:block;font-size:12px;color:${MUTED}">${esc(k)}</span><span style="display:block;margin-top:3px;font-size:17px;line-height:1.3;font-weight:700;color:${INK}">${esc(v)}</span></td>`;
  const pairs = []; for (let i = 0; i < facts.length; i += 2) pairs.push(facts.slice(i, i + 2));
  const link = (k, v) => /^https?:\/\//.test(String(v)) ? `<a href="${esc(v)}" target="_blank" style="color:${INK}">${esc(String(v).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : esc(show(k, v));

  const html = shell(`
${saved ? '' : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td bgcolor="#fdecea" style="background:#fdecea;border-radius:12px;padding:14px 16px;color:#8a1c12;font-size:14px;line-height:1.5"><b>Not saved to Airtable.</b> Add it by hand. Nothing is lost: every answer is below.<br>Cause: ${esc(reason)}</td></tr></table>`}
${priority ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td bgcolor="#fff1e0" style="background:#fff1e0;border-radius:12px;padding:14px 16px;color:${INK};font-size:14px;line-height:1.5"><b>Priority pitch:</b> ${esc(f.Stage)}${raising ? `, raising ${esc(usd(raising))}` : ''}. Worth offering a call?</td></tr></table>` : ''}
<p style="margin:0 0 6px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${MUTED}">${heading}</p>
<p style="margin:0;font-size:24px;line-height:1.25;font-weight:700;color:${INK}">${esc(d.who)}</p>
<p style="margin:6px 0 0;font-size:15px;line-height:1.6;color:${INK};word-break:break-word"><a href="mailto:${esc(d.email)}" style="color:${INK}">${esc(d.email)}</a>${org ? ` · <a href="https://${esc(org)}" target="_blank" style="color:${INK}">${esc(org)}</a>` : ''}${f.Phone || f.WhatsApp ? ` · ${esc(f.Phone || f.WhatsApp)}` : ''}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px -4px 4px;table-layout:fixed">${pairs.map((r) => `<tr>${r.map(tile).join('')}${r.length < 2 ? '<td width="50%" style="border:4px solid #ffffff"></td>' : ''}</tr>`).join('')}</table>
${invite ? button(`Invite ${first} to a call`, invite) : ''}
<p style="margin:${invite ? '4px' : '18px'} 0 0;font-size:14px;color:${MUTED}">Or just hit reply: it goes to ${esc(first)}. <a href="${esc(airtable)}" target="_blank" style="color:${MUTED}">Open in Airtable</a>${d.deck ? ` · <a href="${esc(d.deck.url)}" target="_blank" style="color:${MUTED}">Download the deck</a> (private link, do not forward)` : ''}</p>
<p style="margin:30px 0 4px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${MUTED}">Their answers</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.map(([k, v]) => `<tr><td style="padding:13px 0;border-top:1px solid #ececf0"><span style="display:block;font-size:13px;color:${MUTED}">${esc(LABELS[k] || k)}</span><span style="display:block;margin-top:3px;font-size:16px;line-height:1.5;color:${INK};white-space:pre-line;word-break:break-word">${link(k, v)}</span></td></tr>`).join('')}</table>
<p style="margin:22px 0 0;font-size:13px;line-height:1.5;color:${MUTED}">Submitted ${esc(when(f['Submitted at']))} from ${esc(f.Source || 'the website')}.</p>`, `${heading}: ${d.who}`);

  const text = [
    saved ? '' : `NOT SAVED TO AIRTABLE. Add it by hand. Cause: ${reason}\n`,
    heading.toUpperCase(), d.who, d.email + (org ? ` (${org})` : ''), '',
    ...facts.map(([k, v]) => `${k}: ${v}`), '',
    ...(invite ? [`Invite to a call: reply with your Calendly link, ${cal}`, ''] : []),
    `Open in Airtable: ${airtable}`, ...(d.deck ? [`Deck (private link, do not forward): ${d.deck.url}`] : []), '',
    'ALL ANSWERS', '', ...rows.flatMap(([k, v]) => [`${LABELS[k] || k}`, `${show(k, v)}`, '']),
    `Submitted ${when(f['Submitted at'])} from ${f.Source || 'the website'}.`,
  ].filter((l, i) => l !== '' || i > 0).join('\n');
  return { subject, html, text };
}

async function tellOwner(kind, d, saved, reason, recordId) {
  await resend({
    to: [env('LEAD_FALLBACK_EMAIL', 'yoann@climateinsiders.com')], reply_to: d.email,
    ...ownerMail(kind, d, saved, reason, recordId),
    tags: [{ name: 'type', value: `${kind}-owner` }],
  });
}

// Follow-ups are written and ready but stay off until CI_FOLLOWUPS=on.
// Latest first, so each earlier email can carry a link that cancels the later ones.
async function sendSequence(kind, d, newsletterUrl, followups = env('CI_FOLLOWUPS', 'off') === 'on') {
  const [first, ...rest] = sequence(kind, d);
  const later = [];
  if (followups) {
    for (const m of [...rest].reverse()) {
      try {
        const stopUrl = later.length ? `${SITE}/api/join?stop=${later.join('.')}` : '';
        const mail = render(m, stopUrl ? { stopUrl } : {});
        if (!stopUrl) mail.text += '\n\nReply "stop" if you would rather not hear from us.';
        const out = await resend({ to: [d.email], ...mail, scheduled_at: new Date(Date.now() + m.day * 86400000).toISOString(), tags: [{ name: 'type', value: `${kind}-followup` }] });
        later.push(out.id);
      } catch (e) { console.error('[join] follow-up not scheduled:', e.message); }
    }
  }
  const stopUrl = later.length ? `${SITE}/api/join?stop=${later.join('.')}` : '';
  await resend({ to: [d.email], ...render(first, { newsletter: d.newsletter ? 'sent' : null, newsletterUrl, stopUrl }), tags: [{ name: 'type', value: `${kind}-welcome` }],
    ...(stopUrl ? { headers: { 'List-Unsubscribe': `<${stopUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}) });
}

async function stop(req, res, ids) {
  const valid = ids.split('.').filter((i) => /^[0-9a-f-]{36}$/i.test(i)).slice(0, 4);
  const page = (h, p, form) => {
    res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h}</title><body style="font-family:-apple-system,Segoe UI,Arial,sans-serif;background:#f8f9fa;color:#1e1d30;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px;text-align:center"><div><h1>${h}</h1><p>${p}</p>${form || ''}</div></body>`);
  };
  if (!valid.length) return page('That link did not work', 'Reply "stop" to any of our emails and we will take you off by hand.');
  // A button, not an automatic action: mail scanners open links on their own.
  if (req.method !== 'POST') return page('Stop the follow-up emails?', 'You will not receive the rest of this series.', '<form method="post"><button style="background:#ff9a2b;color:#fff;border:0;border-radius:999px;padding:14px 28px;font-size:16px;font-weight:600;cursor:pointer">Yes, stop them</button></form>');
  let failed = 0;
  for (const id of valid) {
    const r = await fetch(`https://api.resend.com/emails/${id}/cancel`, { method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}` } });
    if (!r.ok) { failed++; console.warn('[join] cancel', id, r.status, (await r.text()).slice(0, 150)); }
  }
  return page('Done', failed === valid.length ? 'There was nothing left to stop.' : 'No more emails in this series.');
}

// Read-only: every email in a series, exactly as it renders, for review.
// ?preview=investor | founder | owner (the notification, with sample answers).
const SAMPLE = {
  investor: { email: 'alex@examplecapital.com', firstName: 'Alex', who: 'Alex Example', newsletter: true, fields: {
    'First Name': 'Alex', 'Last Name': 'Example', Email: 'alex@examplecapital.com', Country: 'Portugal', 'How much capital do you want to commit?': '€100,000+',
    'What would be your ideal investing format?': 'Hands-on: Pick your deals a-la-carte', 'Main motivation to invest in Climate Tech Startup': ['Financial returns'],
    'Investment targets': ['Energy & Renewables', 'Carbon Removal', 'Water'], 'Open to secondaries': 'No', 'Newsletter consent': true, 'GDPR consent': true,
    Source: 'climateinsiders.com/join-the-community', 'Submitted at': '2026-11-30T15:57:26.615Z' } },
  founder: { email: 'sam@examplestartup.com', firstName: 'Sam', startup: 'Example Startup', who: 'Example Startup (Sam Example)', newsletter: false, coaching: true,
    deck: { url: 'https://example.com/deck.pdf' }, fields: {
    Startup: 'Example Startup', 'First Name': 'Sam', 'Last Name': 'Example', Email: 'sam@examplestartup.com', Country: 'Germany', 'LinkedIn page': 'https://www.linkedin.com/company/example',
    Website: 'https://examplestartup.com/', Sector: 'Green hydrogen', Stage: 'Series A', TRL: 7, 'Valuation (USD)': 24000000, 'Raising (USD)': 6000000,
    'Other investors': 'Example Ventures (lead)\nTwo angels', 'Closing date': '2027-03-31', 'Wants pitch coaching': 'Yes', 'Agreed to terms': true, 'Newsletter consent': false,
    Source: 'climateinsiders.com/getting-financed', 'Submitted at': '2026-11-30T16:20:00.000Z' } },
};
function preview(res, kind) {
  let blocks;
  if (kind === 'owner') {
    blocks = ['investor', 'founder'].map((k) => { const m = ownerMail(k, SAMPLE[k], true, '', 'recEXAMPLE'); return `<h2 style="font:600 15px -apple-system,Arial,sans-serif;max-width:560px;margin:34px auto 8px;padding:0 14px">Notification to you: ${esc(m.subject)}</h2>${m.html}`; }).join('');
  } else {
    const k = kind === 'founder' ? 'founder' : 'investor';
    blocks = sequence(k, { firstName: k === 'founder' ? 'Sam' : 'Alex', startup: 'Example Startup', coaching: true })
      .map((m) => `<h2 style="font:600 15px -apple-system,Arial,sans-serif;max-width:560px;margin:34px auto 8px;padding:0 14px">Day ${m.day}${m.day ? ' (follow-up)' : ' (sent at once)'}: ${esc(m.subject)}</h2>${render(m, m.day === 0 ? { newsletter: 'sent', newsletterUrl: SUBSTACK } : { stopUrl: `${SITE}/api/join?stop=` }).html}`).join('');
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Email preview</title><body style="margin:0;background:#fff;color:#1e1d30;padding-bottom:40px"><p style="font:14px -apple-system,Arial,sans-serif;text-align:center;padding:18px">Email preview. <a href="?preview=investor">Investors</a> · <a href="?preview=founder">Founders</a> · <a href="?preview=owner">Your notifications</a>. Follow-ups are ${env('CI_FOLLOWUPS', 'off') === 'on' ? 'ON' : 'OFF'}.</p>${blocks}</body>`);
}

export default async function handler(req, res) {
  const params = new URL(req.url || '/', 'http://x').searchParams;
  if (params.get('stop') !== null) return stop(req, res, params.get('stop'));
  if (params.get('preview') !== null && req.method === 'GET') return preview(res, params.get('preview'));

  const origin = req.headers.origin;
  const allowed = origin && ALLOWED_ORIGIN.test(origin);
  if (allowed) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    res.statusCode = allowed ? 204 : 403; return res.end();
  }
  if (req.method !== 'POST') return json(res, 405, { error: 'POST only' });
  if (origin && !allowed) return json(res, 403, { error: 'Not allowed from this site.' });

  try {
    const b = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.body || '{}');
    // Honeypot: people never see this field, bots fill it. Report success.
    if (one(b.company_website)) return json(res, 200, { ok: true });

    if (b.action === 'upload') {
      if (limited(req, 16)) return json(res, 429, { error: 'Too many attempts. Please try again in a few minutes.' });
      return json(res, 200, await uploadTicket(b));
    }
    const kind = b.kind === undefined ? 'investor' : String(b.kind);
    if (!Object.hasOwn(TABLES, kind)) return json(res, 400, { error: 'Unknown form.' });
    if (limited(req, 16)) return json(res, 429, { error: 'Too many attempts. Please try again in a few minutes.' });
    const d = await parse(kind, b);

    for (const k of Object.keys(d.fields)) { const v = d.fields[k]; if (v === '' || (Array.isArray(v) && !v.length)) delete d.fields[k]; }
    let saved = true, reason = '', recordId = '';
    try {
      const { dropped, id } = await airtableCreate(TABLES[kind], d.fields);
      recordId = id;
      if (dropped.length) console.warn('[join] missing columns, dropped:', dropped.join(', '));
    } catch (e) { saved = false; reason = e.message; console.error('[join] airtable write failed:', e.message); }
    try { await tellOwner(kind, d, saved, reason, recordId); }
    catch (e) {
      console.error('[join] owner email failed:', e.message);
      if (!saved) throw e; // neither home took it: the visitor must know
    }

    const next = d.newsletter ? `${SUBSTACK}?email=${encodeURIComponent(d.email)}` : null;
    let emailed = false;
    try { await sendSequence(kind, d, next); emailed = true; }
    catch (e) { console.error('[join] confirmation email failed:', e.message); }

    // No self-booking links: the owner decides who gets a call.
    const calendar = null;
    return json(res, 200, { ok: true, saved: saved ? 'airtable' : 'email', emailed, next, calendar });
  } catch (err) {
    if (err instanceof Bad) return json(res, 400, { error: err.message });
    console.error('[join]', err);
    return json(res, 500, { error: 'Something went wrong saving that. Please email yoann@climateinsiders.com and we will add you by hand.' });
  }
}
