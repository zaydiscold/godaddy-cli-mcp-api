import type { GoDaddyRoute } from "./data.js";

export type RiskLevel = "read" | "write-safe" | "write-mutate" | "write-destructive";

export function riskLevelForRoute(route: GoDaddyRoute): RiskLevel {
  switch (route.risk_class) {
    case "read":
      return "read";
    case "validation":
      return "write-safe";
    case "destructive":
    case "purchase_or_billing":
      return "write-destructive";
    case "write":
      return "write-mutate";
    default:
      return "write-mutate";
  }
}

export function isWriteRisk(level: RiskLevel): boolean {
  return level !== "read";
}

export function shouldWarnForLiveMutation(level: RiskLevel): boolean {
  return level === "write-mutate" || level === "write-destructive";
}

export function emitLiveMutationWarning(route: GoDaddyRoute): void {
  const level = riskLevelForRoute(route);
  if (!shouldWarnForLiveMutation(level)) return;
  process.stderr.write(
    `[WRITES TO LIVE GODADDY] this will modify your GoDaddy account: ${level} ${route.method.toUpperCase()} ${route.path} (${route.operationId})\n`
  );
}

export function mcpAnnotationsForRoute(route: GoDaddyRoute): Record<string, string | boolean> {
  const level = riskLevelForRoute(route);
  return {
    "mcp:read-only": level === "read",
    "mcp:risk": level,
    "godaddy:risk-class": route.risk_class
  };
}
