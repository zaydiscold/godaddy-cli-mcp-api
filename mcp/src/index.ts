#!/usr/bin/env node
import { runGoDaddy } from "@zaydiscold/godaddy-cli";
import { createInterface } from "node:readline";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    name?: string;
    arguments?: Record<string, unknown>;
  };
}

function respond(id: JsonRpcRequest["id"], result: unknown): void {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

function error(id: JsonRpcRequest["id"], message: string): void {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message } })}\n`);
}

function argString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

async function callCli(cliArgs: string[]): Promise<string> {
  const result = await runGoDaddy(cliArgs);
  return JSON.stringify(result.output, null, 2);
}

async function handle(req: JsonRpcRequest): Promise<void> {
  if (req.method === "initialize") {
    respond(req.id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "godaddy-cli-mcp", version: "0.1.0" }
    });
    return;
  }

  if (req.method === "tools/list") {
    respond(req.id, {
      tools: [
        { name: "godaddy_api_map_summary", description: "Summarize the bundled GoDaddy official API map.", annotations: { "mcp:read-only": true, "mcp:risk": "read" }, inputSchema: { type: "object", properties: {} } },
        { name: "godaddy_routes", description: "List official GoDaddy routes by api, method, risk, or search text.", annotations: { "mcp:read-only": true, "mcp:risk": "read" }, inputSchema: { type: "object", properties: { api: { type: "string" }, risk: { type: "string" }, method: { type: "string" }, search: { type: "string" } } } },
        { name: "godaddy_request_plan", description: "Build a dry-run GoDaddy request plan by operation id.", annotations: { "mcp:read-only": true, "mcp:risk": "read" }, inputSchema: { type: "object", properties: { operation: { type: "string" }, domain: { type: "string" }, production: { type: "boolean" } }, required: ["operation"] } },
        { name: "godaddy_request_execute", description: "Execute a live GoDaddy request. Personal repo has no env write gate; use dryRun to preview.", annotations: { "mcp:read-only": false, "mcp:risk": "write-mutate" }, inputSchema: { type: "object", properties: { operation: { type: "string" }, domain: { type: "string" }, sandbox: { type: "boolean" }, dryRun: { type: "boolean" }, bodyJson: { type: "string" } }, required: ["operation"] } },
        { name: "godaddy_domain_snapshot_plan", description: "Build a dry-run domain snapshot plan.", annotations: { "mcp:read-only": true, "mcp:risk": "read" }, inputSchema: { type: "object", properties: { domain: { type: "string" } }, required: ["domain"] } }
      ]
    });
    return;
  }

  if (req.method === "tools/call") {
    const name = req.params?.name;
    const args = req.params?.arguments ?? {};
    if (name === "godaddy_api_map_summary") {
      respond(req.id, { content: [{ type: "text", text: await callCli(["api-map", "summary", "--json"]) }] });
      return;
    }
    if (name === "godaddy_routes") {
      const cliArgs = ["api-map", "routes", "--json"];
      for (const key of ["api", "risk", "method", "search"] as const) {
        const value = argString(args[key]);
        if (value) cliArgs.push(`--${key}`, value);
      }
      respond(req.id, { content: [{ type: "text", text: await callCli(cliArgs) }] });
      return;
    }
    if (name === "godaddy_request_plan") {
      const operation = argString(args.operation);
      if (!operation) throw new Error("operation is required");
      const cliArgs = ["request", "plan", "--operation", operation, "--json"];
      const domain = argString(args.domain);
      if (domain) cliArgs.push("--domain", domain);
      if (args.production === true) cliArgs.push("--production");
      respond(req.id, { content: [{ type: "text", text: await callCli(cliArgs) }] });
      return;
    }
    if (name === "godaddy_request_execute") {
      const operation = argString(args.operation);
      if (!operation) throw new Error("operation is required");
      const cliArgs = ["request", "execute", "--operation", operation, "--json"];
      const domain = argString(args.domain);
      if (domain) cliArgs.push("--domain", domain);
      if (args.sandbox === true) cliArgs.push("--sandbox");
      if (args.dryRun === true) cliArgs.push("--dry-run");
      const bodyJson = argString(args.bodyJson);
      if (bodyJson) cliArgs.push("--body-json", bodyJson);
      respond(req.id, { content: [{ type: "text", text: await callCli(cliArgs) }] });
      return;
    }
    if (name === "godaddy_domain_snapshot_plan") {
      const domain = argString(args.domain);
      if (!domain) throw new Error("domain is required");
      respond(req.id, { content: [{ type: "text", text: await callCli(["domain", "snapshot", domain, "--json"]) }] });
      return;
    }
    throw new Error(`unknown tool: ${name}`);
  }

  if (req.method === "notifications/initialized") return;
  error(req.id, `unsupported method: ${req.method}`);
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (!line.trim()) return;
  void handle(JSON.parse(line) as JsonRpcRequest).catch((err: unknown) => {
    error(null, err instanceof Error ? err.message : String(err));
  });
});
