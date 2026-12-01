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

## Enrichment
Rows with an unverified email or no LinkedIn were matched in Apollo (`people/bulk_match` with waterfall email).
About one in four of them had moved firm or left venture. Those rows are dropped or moved to their new firm and the
list is backfilled from the pool.

## Funnel
`site_events` gets `list_click` (slug = the list clicked from a tile, chip, map region or stage step) and `hub_click`
(slug = the hub opened from a home door), next to `view`, `sheet_open`, `faq_open`, `checkout_start`.
Purchases per list come from `list_purchases`.

## Publish (writes to production)
1. Regenerate `data/stages.json` from the final entries.
2. `update paid_lists set active = true where slug in (...)`.
3. Merge and redeploy. The pages, `/stages`, the nav toggle, the home door and the sitemap pick them up.
