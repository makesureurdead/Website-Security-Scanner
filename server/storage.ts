import { db } from "./db";
import {
  scans,
  scanChecks,
  scanFindings,
  type CheckResult,
  type CreateScanRequest,
  type Finding,
  type Scan,
  type ScanSeverity,
  type ScanSummaryResponse,
} from "@shared/schema";
import { desc, eq } from "drizzle-orm";

export interface IStorage {
  listScans(limit: number): Promise<Scan[]>;
  getScanSummary(id: number): Promise<ScanSummaryResponse | undefined>;
  createScan(input: CreateScanRequest): Promise<Scan>;
  replaceScanResults(params: {
    scanId: number;
    checks: Omit<CheckResult, "id">[];
    findings: Omit<Finding, "id">[];
  }): Promise<void>;
}

function normalizeSeverity(sev: string): ScanSeverity {
  if (sev === "high" || sev === "medium" || sev === "low" || sev === "info") return sev;
  return "info";
}

export class DatabaseStorage implements IStorage {
  async listScans(limit: number): Promise<Scan[]> {
    return await db.select().from(scans).orderBy(desc(scans.createdAt)).limit(limit);
  }

  async createScan(input: CreateScanRequest): Promise<Scan> {
    const [created] = await db.insert(scans).values(input).returning();
    return created;
  }

  async replaceScanResults(params: {
    scanId: number;
    checks: Omit<CheckResult, "id">[];
    findings: Omit<Finding, "id">[];
  }): Promise<void> {
    await db.delete(scanChecks).where(eq(scanChecks.scanId, params.scanId));
    await db.delete(scanFindings).where(eq(scanFindings.scanId, params.scanId));

    if (params.checks.length) {
      await db.insert(scanChecks).values(params.checks);
    }

    if (params.findings.length) {
      await db.insert(scanFindings).values(
        params.findings.map((f) => ({
          ...f,
          severity: normalizeSeverity(f.severity),
        })),
      );
    }
  }

  async getScanSummary(id: number): Promise<ScanSummaryResponse | undefined> {
    const [scan] = await db.select().from(scans).where(eq(scans.id, id)).limit(1);
    if (!scan) return undefined;

    const checks = await db
      .select()
      .from(scanChecks)
      .where(eq(scanChecks.scanId, id))
      .orderBy(scanChecks.id);

    const findings = await db
      .select()
      .from(scanFindings)
      .where(eq(scanFindings.scanId, id))
      .orderBy(scanFindings.id);

    const total = checks.reduce((sum, c) => sum + (c.score ?? 0), 0);
    const score = Math.max(0, Math.min(100, Math.round(total / (checks.length || 1))));
    const level = score <= 40 ? "Poor" : score <= 70 ? "Average" : "Strong";

    return {
      scan,
      score,
      level,
      checks,
      findings,
    };
  }
}

export const storage = new DatabaseStorage();
