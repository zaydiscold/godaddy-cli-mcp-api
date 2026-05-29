---
name: godaddy
description: "Drive the godaddy TypeScript CLI for GoDaddy route lookup, live execution, dry-run previews, and API-map inspection"
author: "zaydiscold"
license: "MIT"
argument-hint: "<command> [args]"
allowed-tools: "Read Bash"
metadata:
  openclaw:
    requires:
      bins:
        - godaddy-cli
---

# godaddy

Use this skill for GoDaddy API-map lookup, dry-run planning, and personal live execution. This personal repo has no env write gate; `request execute` submits real GoDaddy API requests unless `--dry-run` is supplied.

## Prerequisites

```bash
cd ~/Desktop/godaddy-cli
pnpm install
pnpm build
pnpm cli -- doctor --json
```

## Useful Commands

```bash
pnpm cli -- api-map summary --json
pnpm cli -- api-map routes --api domains --json
pnpm cli -- request plan --operation domains:list --json
pnpm cli -- request execute --operation domains:list --json
pnpm cli -- request execute --operation domains:recordReplace --domain example.com --dry-run --body-json '[{"type":"A","name":"@","data":"203.0.113.10","ttl":600}]' --json
pnpm cli -- domain snapshot example.com --json
pnpm cli -- portfolio plan --json
pnpm cli -- undocumented gaps --json
```

## Safety

- `request plan` is always a preview.
- `request execute` is live by default against production.
- `--dry-run` previews an execution without sending.
- Mutating operations do not require `GODADDY_ALLOW_WRITES`; they emit a `[WRITES TO LIVE GODADDY]` stderr warning before sending.
- Credentials are read from `GODADDY_API_KEY` and `GODADDY_API_SECRET`; do not print them.
