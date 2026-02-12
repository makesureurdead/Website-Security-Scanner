import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const scans = pgTable("scans", {
  id: serial("id").primaryKey(),
  targetUrl: text("target_url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const scanChecks = pgTable("scan_checks", {
  id: serial("id").primaryKey(),
  scanId: integer("scan_id").notNull(),
  key: varchar("key", { length: 64 }).notNull(),
  title: text("title").notNull(),
  passed: boolean("passed").notNull(),
  score: integer("score").notNull(),
  details: text("details").notNull(),
});

export const scanFindings = pgTable("scan_findings", {
  id: serial("id").primaryKey(),
  scanId: integer("scan_id").notNull(),
  severity: varchar("severity", { length: 16 }).notNull(), // info|low|medium|high
  title: text("title").notNull(),
  description: text("description").notNull(),
  recommendation: text("recommendation").notNull(),
});

export const insertScanSchema = createInsertSchema(scans).omit({
  id: true,
  createdAt: true,
});

export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;

export type CreateScanRequest = InsertScan;
export type ScanResponse = Scan;

export type CheckResult = typeof scanChecks.$inferSelect;
export type Finding = typeof scanFindings.$inferSelect;

export type ScanSeverity = "info" | "low" | "medium" | "high";

export interface ScanSummaryResponse {
  scan: ScanResponse;
  score: number; // 0-100
  level: "Poor" | "Average" | "Strong";
  checks: CheckResult[];
  findings: Finding[];
}
