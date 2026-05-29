import { request } from "node:https";
import type { GoDaddyRoute } from "./data.js";

export interface ExecuteOptions {
  production: boolean;
  domain?: string;
  shopperId?: string;
  pathParams?: Record<string, string>;
  query?: Record<string, string>;
  body?: unknown;
}

export function renderPath(route: GoDaddyRoute, options: ExecuteOptions): string {
  let path = route.path;
  const pathParams = {
    ...options.pathParams,
    ...(options.domain ? { domain: options.domain } : {}),
    ...(options.shopperId ? { shopperId: options.shopperId } : {})
  };
  for (const [name, value] of Object.entries(pathParams)) {
    path = path.replace(new RegExp(`\\{${name}\\}`, "g"), encodeURIComponent(value));
  }
  return path;
}

export function routeUrl(route: GoDaddyRoute, options: ExecuteOptions): string {
  const base = options.production ? route.production_base_url : route.sandbox_base_url;
  const url = new URL(renderPath(route, options), base);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

export async function executeRoute(route: GoDaddyRoute, url: string, options: Pick<ExecuteOptions, "body"> = {}): Promise<unknown> {
  const key = process.env.GODADDY_API_KEY;
  const secret = process.env.GODADDY_API_SECRET;
  if (!key || !secret) {
    throw new Error("GODADDY_API_KEY and GODADDY_API_SECRET are required for live execution");
  }
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  return await new Promise((resolvePromise, reject) => {
    const req = request(url, {
      method: route.method,
      headers: {
        Authorization: `sso-key ${key}:${secret}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body).toString() } : {})
      }
    }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => {
        if ((res.statusCode ?? 500) >= 400) {
          reject(new Error(`GoDaddy API returned HTTP ${res.statusCode} for ${route.method.toUpperCase()} ${route.path}`));
          return;
        }
        resolvePromise(body ? JSON.parse(body) : null);
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}
