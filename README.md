# GoDaddy CLI (MCP + API)

I keep my domains on GoDaddy, and I kept hitting the same wall: every tool out there only does DNS. The GoDaddy API is actually huge — registrar, certificates, orders, subscriptions, shoppers, the new agent-name-service stuff — but none of it was usable from a terminal or wired up for an agent. So I sat down, mapped the whole documented surface, and built this on top of the map.

It's a TypeScript CLI plus an MCP server, driven off a single route index of the full official API.

## What it does

It covers the 12 documented GoDaddy APIs end to end:

- **domains / DNS** — list, detail, availability, purchase, register, transfer, renewal, privacy, and the full records surface (add, replace, delete)
- **certificates** — issue, retrieve, manage, revoke
- **orders** — order lookup and history
- **subscriptions** — list, detail, cancel
- **shoppers** — shopper info and management
- **ANS / agents** — the Agent Name Service routes
- **parking** — parked-domain config
- **aftermarket** — listings and aftermarket flows
- **abuse** — abuse ticket reporting
- **agreements** — legal agreement metadata
- **countries** — country/market reference data
- **auctions** — domain auction routes

`request plan` previews any operation, `request execute` runs it live (production by default, `--sandbox` for OTE), and `--dry-run` shows you the exact URL, params, and risk level without sending. Mutating and destructive routes print a `[WRITES TO LIVE GODADDY]` warning to stderr before they fire.

## The map is the point

The headline artifact isn't the CLI — it's `api-map/`. That's where I reconciled all 12 Swagger specs into one place: the raw and normalized OpenAPI specs (`api-map/openapi/`), a human-readable Markdown route table (`api-map/markdown/godaddy-official-routes.md`), and a normalized route index with risk classes (`api-map/normalized/`). 111 paths, 138 operations, all classified read / validation / write / destructive / purchase. The CLI and MCP are just two ways to drive that map; the map itself is reusable on its own.

## Extending it

Every command is generated off the route index, so adding coverage means extending the index, not hand-writing handlers. The `undocumented/` notes track the account-portal and reseller surfaces (Websites API, Valuation, Domain Control Center internals) that live outside the public Swagger and are the next things I want to map.

## Credentials

Set `GODADDY_API_KEY` and `GODADDY_API_SECRET`. Read-only planning and map inspection work without them.

---

Built on the trio pattern (CLI + skill + MCP) pioneered by [Matt Van Horn's Printing Press](https://github.com/mvanhorn/cli-printing-press).

Mapped & built by Zayd Khan ([@ColdCooks](https://twitter.com/ColdCooks) / [zaydiscold](https://github.com/zaydiscold)). MIT © Zayd Khan.
