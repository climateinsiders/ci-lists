import { selectRows, stripe } from './_lib.js';

// GET /api/invoice?t=<purchase token>
// Sends the buyer to their Stripe invoice (hosted page with a PDF download). Checkout creates one for every
// purchase (invoice_creation in api/checkout.js). Older purchases without an invoice fall back to the Stripe receipt.
// The token is the same per-purchase secret the unsubscribe link uses, so the link is safe to put in emails.
export default async function handler(req, res) {
  const t = new URL(req.url, 'http://x').searchParams.get('t') || '';
  let url = null;
  try {
    if (/^[a-f0-9]{16,64}$/.test(t)) {
      const [p] = await selectRows('list_purchases', `token=eq.${t}&select=stripe_session_id,stripe_payment_intent`);
      if (p?.stripe_session_id) {
        const s = await stripe(`checkout/sessions/${encodeURIComponent(p.stripe_session_id)}?expand[]=invoice&expand[]=payment_intent.latest_charge`);
        url = s.invoice?.hosted_invoice_url || s.payment_intent?.latest_charge?.receipt_url || null;
      }
    }
  } catch (err) {
    console.error(err);
  }
  if (url) {
    res.statusCode = 302;
    res.setHeader('Location', url);
    res.setHeader('Cache-Control', 'no-store');
    return res.end();
  }
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><link rel="icon" href="https://cdn.prod.website-files.com/657b1ee1812a034008e87de8/658538a0538bd8c8a8da2e34_fav-sm.jpg" type="image/jpeg"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><body style="font-family:Georgia,serif;background:#fbf5ea;color:#1f1b16;display:grid;place-items:center;min-height:90vh;margin:0;padding:24px;text-align:center"><div><h1 style="font-size:32px;margin:0 0 8px">That invoice link did not work.</h1><p style="font-size:17px">Reply to the email with your lists and I'll send the invoice by hand.</p></div></body>`);
}
