import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type GoDaddyRisk = "read" | "validation" | "write" | "destructive" | "purchase_or_billing";

export interface GoDaddyRoute {
  api: string;
  source_spec: string;
  swagger: string;
  title: string;
  version: string;
  host: string;
  basePath: string;
  production_base_url: string;
  sandbox_base_url: string;
  method: string;
  path: string;
  operationId: string;
  summary: string;
  tags: string[];
  parameter_count: number;
  has_body_parameter: boolean;
  risk_class: GoDaddyRisk;
  risk_reason: string;
  execution_barrier: string;
}

export interface BrowserRoute {
  method: string;
  status: number;
  host: string;
  path_template: string;
  query_keys: string[];
  resource_type: string;
  observed_count: number;
  statuses?: number[];
}

export interface DocumentationSource {
  source: string;
  url: string;
  captured_at: string;
  coverage: string;
}

function candidateRoutePaths(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  return [
    resolve(here, "api-map/normalized/official-routes.json"),
    resolve(here, "../api-map/normalized/official-routes.json"),
    resolve(here, "../../api-map/normalized/official-routes.json"),
    resolve(process.cwd(), "api-map/normalized/official-routes.json")
  ];
}

function candidateBrowserRoutePaths(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  return [
    resolve(here, "api-map/browser-cdp-routes-2026-05-26.json"),
    resolve(here, "../api-map/browser-cdp-routes-2026-05-26.json"),
    resolve(here, "../../api-map/browser-cdp-routes-2026-05-26.json"),
    resolve(process.cwd(), "api-map/browser-cdp-routes-2026-05-26.json")
  ];
}

function candidateDocumentationSourcePaths(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  return [
    resolve(here, "api-map/documentation-sources-2026-05-26.json"),
    resolve(here, "../api-map/documentation-sources-2026-05-26.json"),
    resolve(here, "../../api-map/documentation-sources-2026-05-26.json"),
    resolve(process.cwd(), "api-map/documentation-sources-2026-05-26.json")
  ];
}

export function loadRoutes(): GoDaddyRoute[] {
  const path = candidateRoutePaths().find((candidate) => existsSync(candidate));
  if (!path) {
    throw new Error("cannot locate api-map/normalized/official-routes.json");
  }
  return JSON.parse(readFileSync(path, "utf8")) as GoDaddyRoute[];
}

export function loadBrowserRoutes(): BrowserRoute[] {
  const path = candidateBrowserRoutePaths().find((candidate) => existsSync(candidate));
  if (!path) return [];
  return JSON.parse(readFileSync(path, "utf8")) as BrowserRoute[];
}

export function loadDocumentationSources(): DocumentationSource[] {
  const path = candidateDocumentationSourcePaths().find((candidate) => existsSync(candidate));
  if (!path) return [];
  return JSON.parse(readFileSync(path, "utf8")) as DocumentationSource[];
}

export function routeKey(route: GoDaddyRoute): string {
  return `${route.method.toUpperCase()} ${route.path}`;
}
