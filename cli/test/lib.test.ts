import { describe, expect, it } from "vitest";
import { loadRoutes } from "../src/data.js";
import { runGoDaddy } from "../src/lib.js";

describe("godaddy cli", () => {
  it("loads the 12-spec official route map", () => {
    const routes = loadRoutes();
    expect(routes.length).toBe(138);
    expect(new Set(routes.map((route) => route.api)).size).toBe(12);
  });

  it("summarizes the official api map", async () => {
    const result = await runGoDaddy(["api-map", "summary", "--json"]);
    expect(result.exitCode).toBe(0);
    expect((result.output as { routeCount: number }).routeCount).toBe(138);
  });

  it("plans read requests without credentials", async () => {
    const result = await runGoDaddy(["request", "plan", "--operation", "domains:list", "--json"]);
    expect(result.exitCode).toBe(0);
    expect((result.output as { execute: boolean }).execute).toBe(false);
  });

  it("dry-runs risky execution without an env gate", async () => {
    const previous = process.env.GODADDY_ALLOW_WRITES;
    delete process.env.GODADDY_ALLOW_WRITES;
    const result = await runGoDaddy(["request", "execute", "--operation", "domains:recordReplace", "--domain", "example.com", "--dry-run", "--json"]);
    process.env.GODADDY_ALLOW_WRITES = previous;
    expect(result.exitCode).toBe(0);
    expect((result.output as { dryRun: boolean }).dryRun).toBe(true);
    expect((result.output as { barrier: string }).barrier).toBe("none_personal_live_capable");
    expect((result.output as { url: string }).url).toContain("https://api.godaddy.com/");
  });

  it("classifies purchase routes as write-destructive", async () => {
    const result = await runGoDaddy(["request", "plan", "--operation", "domains:purchase", "--domain", "example.com", "--json"]);
    expect(result.exitCode).toBe(0);
    expect((result.output as { riskLevel: string }).riskLevel).toBe("write-destructive");
  });
});
