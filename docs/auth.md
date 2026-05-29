# Auth

GoDaddy documented APIs use an `Authorization` header in this shape:

```text
Authorization: sso-key GODADDY_API_KEY:GODADDY_API_SECRET
```

The CLI reads:

- `GODADDY_API_KEY`
- `GODADDY_API_SECRET`

Credentials are not required for route lookup, request planning, domain snapshot planning, or portfolio planning.

`request execute` is the live path. It sends to production by default and uses OTE only when `--sandbox` is supplied.
