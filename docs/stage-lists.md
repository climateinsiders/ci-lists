# Stage lists

Five lists by funding stage: pre-seed, seed, Series A, Series B, growth (Series C+). $130 each. Hub page: `/stages`.
Pages are built from `data/stages.json` (copy, stats, 10 public sample rows, emails masked), the same shape as
`data/sectors.json` with `kind: "stage"`. In production a stage page is built only when its slug is an active row in `paid_lists`.

They behave like the sector lists everywhere else: people rows with stage and cheque size in the Excel, never part of the
$690 region bundle (`api/_lib.js` `isSectorSlug` covers sector and stage slugs). They are not in the $1,490 sector bundle
either (`getSectorLists` reads `data/sectors.json` only). There is no stage bundle.

## Method
Source: `public.investors` (VC Boom). Working tables: `stage_list_build` (slug, rank, investor_id) and
`stage_enrich_queue` (Apollo results per investor). Both have RLS on and no anon access.

- Named people only: first name set, not a firm row, not an advisor, no junior titles (analyst, associate, scout, ...).
- Email present with status verified or catch_all.
- Each investor sits in exactly one list, placed by the midpoint of their cheque size (`check_min`/`check_max`, in $k):
  angels, and family offices writing under $1.5M at pre-seed or seed, go to pre-seed; then under $750k pre-seed,
  under $3M seed, under $12M Series A, under $40M Series B, above that growth. Growth was later topped up with
  midpoints from $25M (rows 279 to 467). With no cheque data, the stage tags decide.
- Per-firm cap: 2 people (pre-seed, seed, A), 4 (B), 10 (growth).
- Ranked by data quality and fit: verified email, LinkedIn, photo, thesis, recent deals, tier 1, senior title.

## Enrichment (1 Dec 2026)
987 rows were matched in Apollo (`people/bulk_match`, waterfall email, about 2,030 credits): every row with an
unverified email or no LinkedIn, plus every verified email that was not at the listed firm's domain. Results live in
`stage_enrich_queue`. `stage_dec` holds the decision per row:
- kept: Apollo found a verified email at the listed firm (or, for angels, any verified work email). Email, LinkedIn and title updated.
- moved: now at another investment firm we know. Kept under the new firm, firm-level context removed.
- dropped (464): changed job, left venture, or no verified email. Moved to the hidden list `_stage_dropped`, not deleted.
`stage_email_block` holds addresses the agents flagged (ZeroBounce invalid or do_not_mail, wrong person, one Apollo id
matched to two rows). Lists were refilled from `stage_pool` (verified email at the person's own firm, LinkedIn) with
`stage_backfill(slug)`. Final sizes: pre-seed, seed and Series A 500; Series B 403; growth 378 (the clean pool ran out
under the per-firm caps). Every email in the five lists is verified.

Angels (pre-seed and `angels-500`): when the email is not at the listed fund, the firm column is the angel's own company
(from the email domain) and the fund goes to `extra.Network`; the fund's About, logo and cheque size are removed.

The Supabase SQL proxy rejects queries with many `|` characters. Use `stage_fk()` (builds the pattern with chr(124)).

## Impact and Angels
`impact-500` and `angels-500` are published as sector lists (`data/sectors.json`), so they join the sector bundle
(22 lists, 5,986 unique investors). They were not re-checked with Apollo: 460 and 370 verified emails.

## Funnel
`site_events` gets `list_click` (slug = the list clicked from a tile, chip, map region or stage step) and `hub_click`
(slug = the hub opened from a home door), next to `view`, `sheet_open`, `faq_open`, `checkout_start`.
Purchases per list come from `list_purchases`.

## Publish (writes to production)
Order matters: merge first, then activate. Before the merge, production code does not know these slugs and would treat
active stage, impact or angel lists as region lists (they would join the $690 region bundle at checkout).
1. Merge this PR; Vercel deploys main.
2. `update paid_lists set active = true where slug in ('preseed-500','seed-500','series-a-500','series-b-500','growth-500','impact-500','angels-500');`
3. Redeploy (or push any commit) so the build picks up the newly active lists.

## Status
Published 1 Dec 2026: the five stage lists, impact-500 and angels-500 are active in paid_lists.
