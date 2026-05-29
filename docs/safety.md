# Safety

The GoDaddy surface includes account, DNS, domain purchase, transfer, renewal, cancellation, certificate revoke, and billing-adjacent operations. The route map labels each operation with a conservative risk class.

Runtime barriers:

- `request plan` is always a preview.
- `request execute` sends real GoDaddy requests against production by default.
- `--sandbox` uses OTE instead of production.
- `--dry-run` previews a `request execute` call without sending it.
- Risky writes are live-capable by default. They emit a `[WRITES TO LIVE GODADDY]` warning to stderr before sending. Use `--dry-run` whenever you want to preview without sending.
