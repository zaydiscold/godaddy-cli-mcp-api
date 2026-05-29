# Write Operations

This repository is live read/write capable. There is no env-gated write barrier: mutating routes are reachable directly, and the safety layer is the runtime warning plus `--dry-run`.

## Live execution

```bash
pnpm cli -- request execute --operation <operationId> --json
```

`request execute` sends to `https://api.godaddy.com` by default. Add `--sandbox` to use OTE.

## Dry run

```bash
pnpm cli -- request execute --operation domains:recordReplace --domain example.com --dry-run --body-json '[{"type":"A","name":"@","data":"203.0.113.10","ttl":600}]' --json
```

`--dry-run` returns the URL, path parameters, query parameters, risk level, and credential source without sending the request.

## Risk levels

- `read`: normal read-only route.
- `write-safe`: validation or availability check that does not mutate account state.
- `write-mutate`: mutates DNS, contacts, shopper state, certificates, subscriptions, listings, or other account resources.
- `write-destructive`: deletion, cancellation, revoke, renewal, transfer, purchase, billing, or similarly high-impact action.

Mutating and destructive live operations print a `[WRITES TO LIVE GODADDY]` warning to stderr immediately before the request is sent.
