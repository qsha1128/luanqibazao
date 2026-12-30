# Kitchen. V2.0.0
Cooking-first upgrade of Family Kitchen OS. Existing URL: `https://qsha1128.github.io/luanqibazao/kitchen-os/`. Warm Linen / Graphite, phone and landscape iPad display.

## Maintenance contract
- Modify only `kitchen-os/`; never modify Family Hub, kitchen-test.html, live data or Firebase Rules without explicit authorization.
- No build step, external runtime, AI API, billing, automatic flyer scraping or appliance control. Existing Firebase REST/auth and polling (20 seconds on foreground iPad, 45 seconds on phones) remain.
- Same project and exact document `kitchenOS/home`, schema 1, same record maps / screen keys / cache and remembered login keys. Optional per-recipe fields only; no migration. Legacy timer, ratings, baby history and task records remain intact; timer and step switching are removed from UI. Ratings notes are displayed as family experience.
- Daniel and April manage shared recipes and planning; iPad reads/display only in V2 UI. Actual roles rely on owner-published V1 rules, not the front-end selection. No rules change required if V1 rules are already active. Do not publish rules automatically.
- Every live write uses currentDocument.updateTime or exists=false precondition. On conflict, sync and reapply. Offline write blocked. Local demo separate and never contacts Firebase. No test writes to production.
- Temporary imports use a replaceable inbox record, excluded from cookbook; favorite creates a permanent copy. One active recipe at a time. All steps shown; long recipes scroll. JSON import offers structured fields; plain text kept as steps for manual organization. Recipe source and photo are optional HTTPS links, not uploaded; no auto-fetch.
- Optional planning remains under 计划: lunch/dinner, manually entered verified flyer prices, shared grocery, prep and inventory. Jonas recipe category only; nutrition history remains in Family Hub; previous Kitchen baby records retained.
- ES5 JS, XMLHttpRequest and flex layout for iOS 12.5.7; real old device acceptance required. Long recipe text is bounded (50 steps, 60 ingredients); app document 250,000 JSON characters / existing collection limits. Monitor shared Spark quota. No payment activated.
- Before release: `node --check model.js && node --check app.js && node vm-test.cjs`. Browser demo and real-device acceptance are separate from mock tests. Increment VERSION and asset query strings in index.html together. Roll back only Kitchen OS paths to previous verified commit, never reset main.
- Test fixtures only in this repository; never commit private family backups or production permission rules.

## Unified acceptance
1. Open the existing URL on both phones and kitchen iPad. Check Kitchen. 2.0.0 in settings or login; refresh if old assets cached. Existing accounts unchanged.
2. Daniel phone: select phone, sign in, paste a disposable recipe from ChatGPT with name, ingredient quantities and three steps, confirm with send checked (leave favorite unchecked). Verify sync and that kitchen iPad displays the whole recipe automatically within ~20 seconds while foreground. No timer / next button. Long recipes scroll.
3. April phone: sign in, sync, view current recipe and edit its cooking note; check Daniel and iPad see the edit. Favorite only if desired; then search cookbook, check temperature and Jonas filters. Finish display from phone; iPad returns to idle.
4. Verify existing cookbook and weekly planning, shared shopping, prep, and Family Hub. Test preferences only as desired; avoid deleting real data. If permission denied, stop; verify previously supplied V1 Rules with owner, do not initialize or replace existing data. No paid service.
5. Browser compatibility on first-gen iPad must be physically checked. If login unavailable, report exact message and version. Local demo is separate from live data, and can be used before signing in.
