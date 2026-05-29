import { loadBrowserRoutes, loadDocumentationSources, loadRoutes, routeKey, type BrowserRoute, type GoDaddyRoute } from "./data.js";
import { executeRoute, routeUrl } from "./http.js";
import { emitLiveMutationWarning, riskLevelForRoute } from "./risk.js";

interface ParsedArgs {
  positional: string[];
  flags: Map<string, string | boolean>;
}

export interface CommandResult {
  exitCode: number;
  output: unknown;
}

function parseArgs(args: string[]): ParsedArgs {
  const positional: string[] = [];
  const flags = new Map<string, string | boolean>();
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--") continue;
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [name, inlineValue] = arg.slice(2).split("=", 2);
    if (inlineValue !== undefined) {
      flags.set(name, inlineValue);
      continue;
    }
    const next = args[i + 1];
    if (next && !next.startsWith("--")) {
      flags.set(name, next);
      i += 1;
    } else {
      flags.set(name, true);
    }
  }
  return { positional, flags };
}

function flag(parsed: ParsedArgs, name: string): string | undefined {
  const value = parsed.flags.get(name);
  return typeof value === "string" ? value : undefined;
}

function boolFlag(parsed: ParsedArgs, name: string): boolean {
  return parsed.flags.get(name) === true;
}

function jsonOutput(parsed: ParsedArgs): boolean {
  return boolFlag(parsed, "json");
}

function filterRoutes(routes: GoDaddyRoute[], parsed: ParsedArgs): GoDaddyRoute[] {
  const api = flag(parsed, "api");
  const risk = flag(parsed, "risk");
  const method = flag(parsed, "method")?.toUpperCase();
  const search = flag(parsed, "search")?.toLowerCase();
  return routes.filter((route) =>
    (!api || route.api === api) &&
    (!risk || route.risk_class === risk) &&
    (!method || route.method.toUpperCase() === method) &&
    (!search || `${route.operationId} ${route.summary} ${route.path}`.toLowerCase().includes(search))
  );
}

function routeSelector(route: GoDaddyRoute): string {
  return `${route.api}:${route.operationId}`;
}

function summarize(routes: GoDaddyRoute[], browserRoutes: BrowserRoute[] = loadBrowserRoutes()): Record<string, unknown> {
  const byApi: Record<string, number> = {};
  const byRisk: Record<string, number> = {};
  const byMethod: Record<string, number> = {};
  for (const route of routes) {
    byApi[route.api] = (byApi[route.api] ?? 0) + 1;
    byRisk[route.risk_class] = (byRisk[route.risk_class] ?? 0) + 1;
    byMethod[route.method.toUpperCase()] = (byMethod[route.method.toUpperCase()] ?? 0) + 1;
  }
  return {
    name: "godaddy-cli",
    officialGroups: Object.keys(byApi).sort().length,
    routeCount: routes.length,
    browserObservedRouteCount: browserRoutes.length,
    documentationSourceCount: loadDocumentationSources().length,
    byApi,
    byRisk,
    byMethod,
    defaultMode: "live-capable personal CLI; request execute uses production unless --sandbox is supplied",
    writeBarrier: "none; --dry-run is available as an opt-in preview for live execution commands"
  };
}

function summarizeBrowserRoutes(routes: BrowserRoute[]): Record<string, unknown> {
  const byHost: Record<string, number> = {};
  const byMethod: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  for (const route of routes) {
    byHost[route.host] = (byHost[route.host] ?? 0) + 1;
    byMethod[route.method.toUpperCase()] = (byMethod[route.method.toUpperCase()] ?? 0) + 1;
    byStatus[String(route.status)] = (byStatus[String(route.status)] ?? 0) + 1;
  }
  return {
    captured: "2026-05-26 authenticated Chrome CDP",
    routeCount: routes.length,
    byHost,
    byMethod,
    byStatus,
    privacy: "headers, bodies, cookies, localStorage, sessionStorage, raw account URLs, and private values were not stored"
  };
}

function textLines(lines: string[]): string {
  return `${lines.join("\n")}\n`;
}

function findRoute(routes: GoDaddyRoute[], operation: string | undefined): GoDaddyRoute {
  if (!operation) throw new Error("request plan requires --operation");
  const route = routes.find((candidate) =>
    candidate.operationId === operation ||
    routeSelector(candidate) === operation ||
    routeKey(candidate) === operation
  );
  if (!route) throw new Error(`unknown operation: ${operation}`);
  return route;
}

function findOptionalRoute(routes: GoDaddyRoute[], selector: string): GoDaddyRoute | undefined {
  return routes.find((candidate) => routeSelector(candidate) === selector || candidate.operationId === selector || routeKey(candidate) === selector);
}

function planFor(route: GoDaddyRoute, parsed: ParsedArgs): Record<string, unknown> {
  const isExecuteCommand = parsed.positional[0] === "request" && parsed.positional[1] === "execute";
  const production = boolFlag(parsed, "production") || (!boolFlag(parsed, "sandbox") && (boolFlag(parsed, "execute") || isExecuteCommand));
  const pathParams = pathParamsFor(route, parsed);
  const query = queryParamsFor(route, parsed);
  const url = routeUrl(route, { production, pathParams, query });
  const missingPathParams = pathPlaceholders(route).filter((name) => !pathParams[name]);
  return {
    execute: false,
    operationId: route.operationId,
    selector: routeSelector(route),
    api: route.api,
    method: route.method,
    path: route.path,
    url,
    risk: route.risk_class,
    riskLevel: riskLevelForRoute(route),
    barrier: "none_personal_live_capable",
    riskReason: route.risk_reason,
    requiredPathParams: pathPlaceholders(route),
    missingPathParams,
    credentials: "GODADDY_API_KEY:GODADDY_API_SECRET via sso-key header",
    liveDefault: "request execute uses production unless --sandbox is supplied",
    dryRun: "use --dry-run on request execute to preview instead of sending"
  };
}

function pathPlaceholders(route: GoDaddyRoute): string[] {
  return Array.from(route.path.matchAll(/\{([^}]+)\}/g), (match) => match[1]);
}

function flagNameForParam(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function pathParamsFor(route: GoDaddyRoute, parsed: ParsedArgs): Record<string, string> {
  const params: Record<string, string> = {};
  for (const name of pathPlaceholders(route)) {
    const value = flag(parsed, name) ?? flag(parsed, flagNameForParam(name));
    if (value) params[name] = value;
  }
  return params;
}

function queryParamsFor(route: GoDaddyRoute, parsed: ParsedArgs): Record<string, string> | undefined {
  const query: Record<string, string> = {};
  for (const [name, value] of parsed.flags.entries()) {
    if (typeof value !== "string" || !name.startsWith("query-")) continue;
    query[name.slice("query-".length)] = value;
  }
  const domain = flag(parsed, "domain");
  if (domain && !route.path.includes("{domain}") && ["available", "suggest", "getAgreement"].includes(route.operationId)) {
    query.domain = domain;
  }
  return Object.keys(query).length > 0 ? query : undefined;
}

function routeProjection(route: GoDaddyRoute): Record<string, unknown> {
  return {
    api: route.api,
    operationId: route.operationId,
    method: route.method,
    path: route.path,
    risk: route.risk_class,
    riskLevel: riskLevelForRoute(route),
    barrier: "none_personal_live_capable",
    summary: route.summary
  };
}

function bodyJsonFor(route: GoDaddyRoute, parsed: ParsedArgs): unknown {
  const raw = flag(parsed, "body-json");
  if (!raw) {
    if (route.has_body_parameter) throw new Error(`live execution for ${route.operationId} requires --body-json`);
    return undefined;
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`--body-json must be valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function executePlan(route: GoDaddyRoute, parsed: ParsedArgs): Promise<Record<string, unknown> | unknown> {
  const plan = planFor(route, parsed);
  if (boolFlag(parsed, "dry-run")) return { ...plan, execute: false, dryRun: true };
  const missingPathParams = plan.missingPathParams as string[];
  if (missingPathParams.length > 0) throw new Error(`missing path parameters for live execution: ${missingPathParams.join(", ")}`);
  emitLiveMutationWarning(route);
  return await executeRoute(route, plan.url as string, { body: bodyJsonFor(route, parsed) });
}

function domainSnapshotPlan(domain: string, routes: GoDaddyRoute[]): Record<string, unknown> {
  const wanted = [
    "domains:get",
    "domains:recordGet",
    "domains:getAgreement",
    "domains:available"
  ];
  const commands = wanted
    .map((selector) => findOptionalRoute(routes, selector))
    .filter((route): route is GoDaddyRoute => Boolean(route))
    .map((route) => {
      const pathParams: Record<string, string> = { domain };
      if (route.path.includes("{type}")) pathParams.type = "A";
      if (route.path.includes("{name}")) pathParams.name = "@";
      if (route.path.includes("{fqdn}")) pathParams.fqdn = domain;
      return {
        ...routeProjection(route),
        selector: routeSelector(route),
        url: routeUrl(route, {
          production: true,
          pathParams,
          query: !route.path.includes("{domain}") && ["available", "getAgreement"].includes(route.operationId) ? { domain } : undefined
        })
      };
    });
  return {
    execute: false,
    domain,
    risk: "sensitive-read",
    commands,
    additionalSelectorsRequiringIds: [
      "domains:domainsForwardsGet --customer-id <id> --fqdn <domain>",
      "certificates:getCustomerCertificatesByCustomerId --customer-id <id>"
    ]
  };
}

function portfolioPlan(routes: GoDaddyRoute[]): Record<string, unknown> {
  const wanted = ["domains:list", "subscriptions:list", "orders:list", "certificates:certificate_get_entitlement"];
  const commands = wanted
    .map((selector) => findOptionalRoute(routes, selector))
    .filter((route): route is GoDaddyRoute => Boolean(route))
    .map((route) => ({ ...routeProjection(route), selector: routeSelector(route), url: routeUrl(route, { production: true }) }));
  return { execute: false, risk: "sensitive-read", commands };
}

export async function runGoDaddy(args: string[]): Promise<CommandResult> {
  const parsed = parseArgs(args);
  const [group, command, positional3] = parsed.positional;
  const routes = loadRoutes();
  const browserRoutes = loadBrowserRoutes();

  try {
    if (!group || group === "help" || boolFlag(parsed, "help")) {
      return {
        exitCode: 0,
        output: textLines([
          "godaddy-cli <command>",
          "",
          "Commands:",
          "  api-map summary|routes [--json] [--api domains] [--risk read] [--method GET] [--search text]",
          "  api-map browser-routes|documentation-sources [--json]",
          "  doctor [--json]",
          "  request plan --operation <operationId> [--domain name] [--production] [--json]",
          "  request execute --operation <operationId> [--domain name] [--sandbox] [--dry-run] [--body-json JSON] [--json]",
          "  domain snapshot <domain> [--json]",
          "  portfolio plan [--json]",
          "  undocumented gaps [--json]"
        ])
      };
    }

    if (group === "api-map" && command === "summary") {
      const summary = summarize(routes, browserRoutes);
      return { exitCode: 0, output: jsonOutput(parsed) ? summary : textLines([JSON.stringify(summary, null, 2)]) };
    }

    if (group === "api-map" && command === "routes") {
      const selected = filterRoutes(routes, parsed).map(routeProjection);
      return { exitCode: 0, output: jsonOutput(parsed) ? selected : textLines(selected.map((route) => `${route.method} ${route.path}\t${route.operationId}\t${route.risk}`)) };
    }

    if (group === "api-map" && command === "browser-routes") {
      const output = boolFlag(parsed, "summary") ? summarizeBrowserRoutes(browserRoutes) : browserRoutes;
      return {
        exitCode: 0,
        output: jsonOutput(parsed) ? output : textLines([JSON.stringify(output, null, 2)])
      };
    }

    if (group === "api-map" && command === "documentation-sources") {
      const sources = loadDocumentationSources();
      return {
        exitCode: 0,
        output: jsonOutput(parsed) ? sources : textLines(sources.map((source) => `${source.source}\t${source.url}\t${source.coverage}`))
      };
    }

    if (group === "doctor") {
      const result = {
        credentials: {
          apiKeyPresent: Boolean(process.env.GODADDY_API_KEY),
          apiSecretPresent: Boolean(process.env.GODADDY_API_SECRET)
        },
        apiMap: summarize(routes, browserRoutes),
        liveExecution: "request execute sends real GoDaddy requests; mutating routes warn on stderr; --dry-run previews without sending",
        productionByDefault: true,
        writeGate: "none in personal repo"
      };
      return { exitCode: 0, output: jsonOutput(parsed) ? result : textLines([JSON.stringify(result, null, 2)]) };
    }

    if (group === "request" && command === "plan") {
      const route = findRoute(routes, flag(parsed, "operation"));
      if (!boolFlag(parsed, "execute")) return { exitCode: 0, output: planFor(route, parsed) };
      return { exitCode: 0, output: await executePlan(route, parsed) };
    }

    if (group === "request" && command === "execute") {
      const route = findRoute(routes, flag(parsed, "operation"));
      return { exitCode: 0, output: await executePlan(route, parsed) };
    }

    if (group === "domain" && command === "snapshot") {
      const domain = positional3;
      if (!domain) throw new Error("domain snapshot requires a domain name");
      return { exitCode: 0, output: domainSnapshotPlan(domain, routes) };
    }

    if (group === "portfolio" && command === "plan") {
      return { exitCode: 0, output: portfolioPlan(routes) };
    }

    if (group === "undocumented" && command === "gaps") {
      return {
        exitCode: 0,
        output: {
          knownOfficialGroups: Object.keys(summarize(routes).byApi as Record<string, number>).sort(),
          pendingBrowserSurface: ["managed-wordpress", "m365-mailbox", "domain-investor", "auctions-internals", "ticketing", "account-portal-actions"],
          evidence: "See research/community-sdks.md and docs/undocumented-surface.md",
          boundary: "No browser/account mutation submitted in this scaffold."
        }
      };
    }

    throw new Error(`unknown command: ${args.join(" ")}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 1, output: jsonOutput(parsed) ? { error: message } : `error: ${message}\n` };
  }
}

export function formatResult(result: CommandResult): string {
  return typeof result.output === "string" ? result.output : `${JSON.stringify(result.output, null, 2)}\n`;
}
