# @zaydiscold/godaddy-cli

Live-capable personal GoDaddy API-map CLI.

```bash
godaddy-cli api-map summary --json
godaddy-cli request plan --operation domains:list --json
godaddy-cli request execute --operation domains:list --json
godaddy-cli request execute --operation domains:recordReplace --domain example.com --dry-run --body-json '[{"type":"A","name":"@","data":"203.0.113.10","ttl":600}]' --json
godaddy-cli domain snapshot example.com --json
```

The package bundles `dist/api-map/`, `dist/docs/`, and `dist/research/`.
