# GoDaddy API Map Status

Generated: 2026-05-22 10:34 UTC
Updated: 2026-05-26 21:25 UTC

## Current Status

GoDaddy has now moved past the original public-docs-only pass. The map combines official public Swagger, official documentation pages, community package/code searches, and sanitized authenticated account-browser routes.

Official public API aggregation is complete enough for the next planning decision:

- 12 Swagger 2.0 specs downloaded
- 111 paths
- 138 operations
- API groups: `abuse`, `aftermarket`, `agreements`, `ans`, `auctions`, `certificates`, `countries`, `domains`, `orders`, `parking`, `shoppers`, `subscriptions`
- Normalized official route index generated under `godaddy/api-map/normalized/`
- First-pass operation barriers assigned: 61 read, 8 validation, 27 write, 17 destructive, 25 purchase/billing
- Community coverage inventory completed: existing tools cover slices, not the full target surface
- TypeScript CLI built over the combined route index, locally verified
- MCP surface uses code orchestration: `godaddy_search` + `godaddy_execute` cover the full documented surface while raw endpoint mirrors stay hidden from MCP.
- Route-risk warning pass applied: high-risk endpoint commands now expose `risk` class and `warning` annotations in `agent-context`, plus visible `Risk warning:` help text.
- 2026-05-26 official doc refresh rechecked the 12 Swagger groups live; counts still match the bundled route map.
- 2026-05-26 reseller docs scan added `Websites API` as a tracked official adjacent source not yet in the public developer Swagger set.
- 2026-05-26 Help article scan added current domain API access/usage-limit rules and Valuation API as a separate follow-up source.
- 2026-05-26 authenticated Chrome CDP capture added 61 sanitized account-portal routes across products, renewals/billing, subscriptions, domain portfolio, domain-control, cart, notifications, and internal domain APIs.
- Personal TypeScript CLI is now live read/write capable by default on `request execute`; `--dry-run` is available as an opt-in preview and mutating routes warn to stderr.

The older goal-doc estimate of 7-9 Swagger files was stale. Do not codegen from one partial GoDaddy spec and call it the venue.

## Evidence

- Swagger inventory: `research/official-swagger-inventory-2026-05-22.md`
- Downloaded specs: `api-map/openapi/official/*.json`
- Human-readable route table: `api-map/markdown/godaddy-official-routes.md`
- Normalized route index: `api-map/normalized/official-routes.json`
- Risk model: `docs/operation-risk-model.md`
- Community inventory: `research/community-sdks.md`
- Documentation source inventory: `api-map/documentation-sources-2026-05-26.json`
- Authenticated browser route map: `api-map/browser-cdp-routes-2026-05-26.json`
- Documentation/community sweep: `research/documentation-and-community-sweep-2026-05-26.md`

## Reproduce

```bash
curl -fsSL https://developer.godaddy.com/doc
curl -fsSL https://developer.godaddy.com/swagger/swagger_<api>.json
jq empty api-map/openapi/official/*.json
```

The public developer portal's `__NEXT_DATA__` is currently the fastest way to find the full API group list.

## Notes

- Most specs point at `api.ote-godaddy.com`; production examples use `https://api.godaddy.com`. Normalize base URLs before codegen.
- Some specs have missing `host` metadata. Treat server normalization as a real preprocessing step, not a cosmetic cleanup.
- `domains` dominates the official surface with 50 paths and 65 operations.
- DNS/account actions are now explicitly labeled in CLI help and agent annotations. For example, official `PATCH /v1/domains/{domain}/records` adds records, while official `PUT /v1/domains/{domain}/records` replaces matching records.
- This pass does not cover GoDaddy account portal internals, managed WordPress, M365 mailbox management, billing UI calls, support tickets, or Domain Investor/Auctions internals beyond the public specs.
- Account portal internals are now route-mapped at the URL-template level, but responses are intentionally not stored. Reseller `Websites API` and Valuation API still need structured endpoint extraction.

## Next

1. Add low-risk live read smokes after credentials are intentionally sourced.
2. Extract reseller `Websites API` and Valuation docs into normalized source maps.
3. Mutations are live-capable and warning-only by design; keep `--dry-run` as the preview path.
