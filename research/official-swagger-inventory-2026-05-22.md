# GoDaddy Official Swagger Inventory

Generated: 2026-05-22 10:25 UTC

## Source

Official developer portal:

- `https://developer.godaddy.com/doc`
- `https://developer.godaddy.com/doc/endpoint/domains`
- Swagger pattern: `https://developer.godaddy.com/swagger/swagger_<api>.json`

The developer portal's `__NEXT_DATA__` currently lists 12 public API groups, not 9:

```text
abuse
aftermarket
agreements
ans
auctions
certificates
countries
domains
orders
parking
shoppers
subscriptions
```

The raw portal API-list proof is `godaddy/proofs/developer-doc-next-data-2026-05-22.json`.

## Downloaded Specs

Downloaded to `godaddy/api-map/openapi/official/*.json`.

| API | Swagger | Title | Version | Host | Paths | Operations |
|---|---:|---|---|---|---:|---:|
| abuse | 2.0 | Abuse API | 2.0.0 | api.ote-godaddy.com | 4 | 6 |
| aftermarket | 2.0 | Aftermarket API | 1.0.0 |  | 3 | 3 |
| agreements | 2.0 |  |  | api.ote-godaddy.com | 1 | 1 |
| ans | 2.0 | Agent Name Service (ANS) API | 1.0.0 | api.ote-godaddy.com | 13 | 16 |
| auctions | 2.0 | Auctions API | 1.0.0 |  | 1 | 1 |
| certificates | 2.0 |  |  | api.ote-godaddy.com | 26 | 29 |
| countries | 2.0 |  |  | api.ote-godaddy.com | 2 | 2 |
| domains | 2.0 | Domains API |  | api.ote-godaddy.com | 50 | 65 |
| orders | 2.0 |  |  | api.ote-godaddy.com | 2 | 2 |
| parking | 2.0 |  |  | api.ote-godaddy.com | 2 | 2 |
| shoppers | 2.0 |  |  | api.ote-godaddy.com | 4 | 6 |
| subscriptions | 2.0 |  |  | api.ote-godaddy.com | 3 | 5 |

Totals:

- 12 Swagger 2.0 specs
- 111 paths
- 138 operations

## Commands Run

```bash
curl -fsSL https://developer.godaddy.com/doc
curl -fsSL https://developer.godaddy.com/swagger/swagger_<api>.json
jq empty godaddy/api-map/openapi/official/*.json
```

Inventory files:

- `godaddy/proofs/swagger-inventory-2026-05-22.tsv`
- `godaddy/proofs/swagger-operations-2026-05-22.tsv`

## Early Notes

- Most specs point at OTE host `api.ote-godaddy.com`; production examples in GoDaddy get-started docs use `https://api.godaddy.com`.
- Domains is the largest surface by far: 50 paths and 65 operations.
- API groups with missing `host` in their Swagger need normalization during aggregation.
- This is a documented/public API pass only. It does not cover logged-in account portal routes, domain-control-center UI calls, billing/subscription UI calls, or undocumented internal APIs.

## Next

1. Build an aggregate route index from the 12 specs.
2. Normalize sandbox/production server metadata.
3. Decide CLI shape: one `godaddy-cli` with subcommands by API group, with code-orchestrated request planning over the full route index.
4. Add live read smoke commands that do not require credentials, such as countries/agreement metadata, before any account-auth work.
