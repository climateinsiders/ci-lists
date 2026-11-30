// Emails sent by the website forms. Underscore prefix: a module, not a function.
//
// Positioning since 30 Nov 2026: the SPV community is paused. Investor signups
// get resources and the newsletter; the owner decides who gets a call, so the
// emails carry no booking links at all (30 Nov 2026: founders too).
const SUBSTACK = 'https://climateinsiders.substack.com';
export const CAL_INVESTOR = 'https://calendly.com/yoann-climate/15monboardingcall';
export const CAL_FOUNDER = 'https://calendly.com/yoann-climate/boost-your-pitch';
export const PAID_URL = `${SUBSTACK}/subscribe?utm_source=website&utm_medium=email&utm_campaign=form-welcome`;
const RISK = 'Investing in unlisted companies carries a high risk of losing all the money you invest. Nothing in this email is an offer or financial advice.';

const R = {
  // Paid newsletter posts: the paywall doubles as the upgrade prompt.
  family: ['2,656 European family offices (paid members)', `${SUBSTACK}/p/2656-fully-curated-european-family`],
  us1039: ['1,039 US funds and family offices (paid members)', `${SUBSTACK}/p/1039-fully-curated-us-investors-and`],
  euFunds: ['1,383 European venture funds (paid members)', `${SUBSTACK}/p/1383-fully-curated-european-venture`],
  writers: ['The investors who actually write cheques in 2026 (paid members)', `${SUBSTACK}/p/the-investors-who-actually-write`],
  familyUs: ['The investor list no one talks about: family offices (paid members)', `${SUBSTACK}/p/the-investor-list-no-one-talks-about-ba4`],
  guide: ['The startup fundraising guide (paid members)', `${SUBSTACK}/p/the-only-startup-fundraising-guide`],
  decks40: ['40 pitch decks that built unicorns (paid members)', `${SUBSTACK}/p/40-pitch-decks-that-built-unicorns`],
  decks50: ['50 pitch decks that raised billions (paid members)', `${SUBSTACK}/p/the-ultimate-repository-of-killer`],
  vc12k: ['12,000+ VCs and angels, one investor list (paid members)', `${SUBSTACK}/p/12000-vcs-and-angels-your-ultimate`],
  // Most-read free issues.
  notOnList: ['The best climate investors are not on any climate list', `${SUBSTACK}/p/never-call-themselves-climate-investors`],
  minerals: ['Finnish company cracked critical mineral problem', `${SUBSTACK}/p/europe-might-actually-have-something`],
  oil: ['Oil states are abandoning oil', `${SUBSTACK}/p/oil-states-are-abandoning-oil`],
  trl: ['Why TRL 5 to 7 is the sweet spot for climate tech investors', `${SUBSTACK}/p/why-trl-5-7-is-the-sweet-spot-for`],
  raise: ['I ran a $2M raise through Claude. Here is what happened', `${SUBSTACK}/p/i-ran-a-2m-raise-through-claude-here`],
  latest: ['Every new issue, newest first', `${SUBSTACK}/archive?sort=new`],
  // One-time downloads on lists.climateinsiders.com.
  lps: ['366 LPs who back climate funds', 'https://lists.climateinsiders.com/lps-366'],
  vcs: ['474 climate VCs, with the stage and cheque size each one writes', 'https://lists.climateinsiders.com/climate-vcs-474'],
};

// m.blocks: [{ title, list }] rendered as headed link lists.
export function sequence(kind, d) {
  const first = d.firstName;
  if (kind === 'investor') {
    return [
      { day: 0, subject: 'Welcome to Climate Insiders', preheader: 'Where to start: investor lists and our most-read issues.', paras: [
        `Hi ${first},`, 'Thanks for joining the Climate Insiders investor list. I read every signup myself and reach out personally when there is a fit.', 'Until then, here is where to start.'],
        blocks: [
          { title: 'Who is writing the cheques', list: [R.family, R.us1039, R.euFunds, R.lps] },
          { title: 'Our most-read free issues', list: [R.notOnList, R.minerals, R.oil, R.latest] },
        ],
        after: ['One thing that helps: reply with what you invest in (ticket size, stage, sectors). It comes straight to me.'], news: true, risk: true },
      { day: 2, subject: 'Where climate money is going', paras: [
        `Hi ${first},`, 'The fastest way to read the climate market is to follow who writes the cheques, and how big they are.'],
        blocks: [{ list: [R.writers, R.euFunds, R.notOnList] }],
        after: ['Reply with the sectors you care about most. It helps me send you the right things.'], risk: true },
      { day: 5, subject: 'The family offices behind climate deals', paras: [
        `Hi ${first},`, 'These lists show who the family offices are, what they back and how to reach them.'],
        blocks: [{ list: [R.family, R.familyUs, R.us1039] }],
        after: ['This is the last email in this series.'], risk: true },
    ];
  }
  if (kind === 'founder') {
    return [
      { day: 0, subject: `We received your pitch: ${d.startup}`, preheader: 'Your deck arrived. Here is what helps founders raise faster.', paras: [
        `Hi ${first},`, `Your deck and details for ${d.startup} arrived. We will be in touch if there is a fit.`,
        'Please do not wait for us to run your round. These help most founders move faster:'],
        blocks: [{ list: [R.raise, R.vcs, R.guide] }], news: true },
      { day: 2, subject: 'What a deck that raises looks like', paras: [
        `Hi ${first},`, 'Investors compare your deck with every other deck they saw that week. See what the strong ones do.'],
        blocks: [{ list: [R.decks40, R.decks50, R.trl] }], after: ['Reply if you want us to look at one specific slide.'] },
      { day: 5, subject: 'Build your investor list', paras: [
        `Hi ${first},`, 'A round is won on the list: the right stage, the right sector, the right cheque size. Start from these.'],
        blocks: [{ list: [R.vcs, R.vc12k, R.family] }], after: ['This is the last email in this series.'] },
    ];
  }
  return [
    { day: 0, subject: 'We got your message', paras: [`Hi ${first},`, 'Thanks for writing to Climate Insiders. Your message arrived and we will get back to you.'], news: true },
  ];
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Shared email chrome. Explicit colours on every element, a span inside each
// button link and bgcolor on its cell: dark-mode clients repaint links blue
// and drop backgrounds otherwise.
export const INK = '#1e1d30', MUTED = '#6b6a7a', ORANGE = '#ff9a2b', PAPER = '#ffffff', PAGE = '#f4f4f6';
const FONT = "'Euclid Circular A',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
export function button(label, href, outline) {
  const bg = outline ? PAPER : ORANGE, fg = outline ? INK : PAPER;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px"><tr><td bgcolor="${bg}" style="background:${bg};border-radius:999px;${outline ? `border:1.5px solid ${INK};` : ''}"><a href="${esc(href)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1.2;color:${fg};text-decoration:none;border-radius:999px"><span style="color:${fg}">${esc(label)}</span></a></td></tr></table>`;
}
export function shell(inner, preheader = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><style>:root{color-scheme:light}a{color:${INK}}@media (max-width:480px){.card{padding:24px 20px!important}.page{padding:16px 10px!important}}</style></head>
<body style="margin:0;padding:0;background:${PAGE}">${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAGE}" style="background:${PAGE}"><tr><td class="page" align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px"><tr><td class="card" bgcolor="${PAPER}" style="background:${PAPER};border-radius:20px;padding:32px 30px;font-family:${FONT};font-size:16px;line-height:1.6;color:${INK}">
${inner}
</td></tr></table></td></tr></table></body></html>`;
}

// newsletter: 'sent' (visitor ticked the box, the browser handed the email to
// Substack, which mails its own confirmation link), or anything else (offer it).
export function render(m, { newsletter, newsletterUrl, stopUrl } = {}) {
  const news = m.news ? (newsletter === 'sent' ? 'sent' : 'offer') : null;
  const text = [
    ...m.paras.flatMap((p) => [p, '']),
    ...(m.blocks || []).flatMap((b) => [...(b.title ? [b.title.toUpperCase()] : []), ...b.list.map(([t, u]) => `- ${t}\n  ${u}`), '']),
    ...(m.button ? [`${m.button[0]}: ${m.button[1]}`, ''] : []),
    ...(m.after || []).flatMap((p) => [p, '']),
    ...(news === 'sent' ? ['THE NEWSLETTER', 'Substack sent you a separate email to confirm your free subscription. One click and you are in.', `Paid members also get every investor list and the full archive: ${PAID_URL}`, `No email from Substack? Subscribe here: ${newsletterUrl || `${SUBSTACK}/subscribe`}`, ''] : []),
    ...(news === 'offer' ? ['THE NEWSLETTER', 'Climate funding signals and investor lists, every week, for 23,000+ founders and investors. Free, with a paid plan that unlocks every investor list.', `Subscribe: ${SUBSTACK}/subscribe`, ''] : []),
    'Yoann', 'Climate Insiders',
    ...(m.risk ? ['', RISK] : []),
    ...(stopUrl ? ['', `Stop these follow-up emails: ${stopUrl}`] : []),
  ].join('\n');

  const p = (s) => `<p style="margin:0 0 16px;color:${INK}">${esc(s)}</p>`;
  const blocks = (m.blocks || []).map((b) => `${b.title ? `<p style="margin:26px 0 10px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${MUTED}">${esc(b.title)}</p>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px">${b.list.map(([t, u]) => `<tr><td style="padding:9px 0;border-top:1px solid #ececf0"><a href="${esc(u)}" target="_blank" style="color:${INK};font-weight:600;text-decoration:underline;text-underline-offset:3px">${esc(t)}</a></td></tr>`).join('')}</table>`).join('');
  const newsBox = news === 'sent'
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px"><tr><td bgcolor="${PAGE}" style="background:${PAGE};border-radius:16px;padding:20px 22px;color:${INK}"><p style="margin:0 0 6px;font-weight:700">The newsletter</p><p style="margin:0">Substack sent you a separate email to confirm your free subscription. One click and you are in.</p><p style="margin:12px 0 0">Paid members also get every investor list and the full archive.</p>${button('See the paid plan', PAID_URL)}<p style="margin:6px 0 0;font-size:13px;color:${MUTED}">No email from Substack? <a href="${esc(newsletterUrl || `${SUBSTACK}/subscribe`)}" target="_blank" style="color:${MUTED}">Subscribe here</a>.</p></td></tr></table>`
    : news === 'offer'
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px"><tr><td bgcolor="${PAGE}" style="background:${PAGE};border-radius:16px;padding:20px 22px;color:${INK}"><p style="margin:0 0 6px;font-weight:700">The newsletter</p><p style="margin:0">Climate funding signals and investor lists, every week, for 23,000+ founders and investors. Free, with a paid plan that unlocks every investor list.</p>${button('Subscribe on Substack', `${SUBSTACK}/subscribe`)}</td></tr></table>`
      : '';
  const inner = `<p style="margin:0 0 24px;font-weight:700;letter-spacing:.08em;font-size:13px;color:${INK}">CLIMATE INSIDERS</p>
${m.paras.map(p).join('')}
${blocks}
${m.button ? button(...m.button) : ''}
${(m.after || []).length ? `<div style="margin-top:22px">${m.after.map(p).join('')}</div>` : ''}
${newsBox}
<p style="margin:26px 0 0;color:${INK}">Yoann<br>Climate Insiders</p>
${m.risk ? `<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:${MUTED}">${esc(RISK)}</p>` : ''}
${stopUrl ? `<p style="margin:12px 0 0;font-size:12px;color:${MUTED}"><a href="${esc(stopUrl)}" style="color:${MUTED}">Stop these follow-up emails</a></p>` : ''}`;
  return { subject: m.subject, text, html: shell(inner, m.preheader) };
}
