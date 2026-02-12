import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import { storage } from "./storage";
import { runAnalyzer } from "./security/analyzer";
import { generateScanPdf } from "./security/pdf";

function zodErrorToResponse(err: z.ZodError) {
  const first = err.errors[0];
  return {
    message: first?.message || "Invalid request",
    field: first?.path?.length ? first.path.join(".") : undefined,
  };
}

async function seedIfEmpty() {
  const existing = await storage.listScans(1);
  if (existing.length > 0) return;

  const scan = await storage.createScan({
    targetUrl: "https://example.com",
  });

  await storage.replaceScanResults({
    scanId: scan.id,
    checks: [
      {
        scanId: scan.id,
        key: "ssl",
        title: "SSL / HTTPS validity",
        passed: true,
        score: 100,
        details: "CN: example.com | Issuer: DigiCert | Days until expiry: 200",
      },
      {
        scanId: scan.id,
        key: "headers",
        title: "HTTP security headers",
        passed: false,
        score: 50,
        details: "Missing: Content-Security-Policy, Permissions-Policy",
      },
      {
        scanId: scan.id,
        key: "ports",
        title: "Open ports and running services",
        passed: true,
        score: 100,
        details: "80 (http), 443 (https)",
      },
      {
        scanId: scan.id,
        key: "vulns",
        title: "Common vulnerabilities",
        passed: true,
        score: 80,
        details: "Performed basic fingerprinting checks (headers/forms).",
      },
      {
        scanId: scan.id,
        key: "malware",
        title: "Malware & blacklist status",
        passed: false,
        score: 0,
        details: "Automated blacklist/malware checks require external providers and are not enabled in this build.",
      },
      {
        scanId: scan.id,
        key: "dns",
        title: "DNS and server configuration",
        passed: true,
        score: 90,
        details: "A: 93.184.216.34 | AAAA: none",
      },
      {
        scanId: scan.id,
        key: "exposures",
        title: "Basic web application flaws",
        passed: true,
        score: 100,
        details: "No common exposure paths were found.",
      },
    ],
    findings: [
      {
        scanId: scan.id,
        severity: "medium",
        title: "Missing security header: Content-Security-Policy",
        description: "Content-Security-Policy header is not present in the HTTP response.",
        recommendation: "Add a restrictive CSP and iterate using report-only mode if needed.",
      },
      {
        scanId: scan.id,
        severity: "info",
        title: "Blacklist/malware checks not enabled",
        description:
          "This analyzer build does not call external reputation providers (e.g., Google Safe Browsing) to avoid requiring API keys.",
        recommendation:
          "If you want, we can add an integration with a reputation provider and enable these checks for real.",
      },
    ],
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  await seedIfEmpty();

  app.get(api.scans.list.path, async (req, res) => {
    const input = api.scans.list.input?.parse(req.query);
    const limit = input?.limit ?? 20;
    const scans = await storage.listScans(limit);
    res.json(scans);
  });

  app.get(api.scans.get.path, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(404).json({ message: "Scan not found" });
    }

    const summary = await storage.getScanSummary(id);
    if (!summary) {
      return res.status(404).json({ message: "Scan not found" });
    }

    res.json(summary);
  });

  app.post(api.scans.create.path, async (req, res) => {
    try {
      const input = api.scans.create.input.parse(req.body);

      const scan = await storage.createScan({ targetUrl: input.targetUrl });

      const analysis = await runAnalyzer(input.targetUrl);

      await storage.replaceScanResults({
        scanId: scan.id,
        checks: analysis.checks.map((c) => ({
          scanId: scan.id,
          key: c.key,
          title: c.title,
          passed: c.passed,
          score: c.score,
          details: c.details,
        })),
        findings: analysis.findings.map((f) => ({
          scanId: scan.id,
          severity: f.severity,
          title: f.title,
          description: f.description,
          recommendation: f.recommendation,
        })),
      });

      const summary = await storage.getScanSummary(scan.id);
      res.status(201).json(summary);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorToResponse(err));
      }
      throw err;
    }
  });

  app.get(api.scans.pdf.path, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return res.status(404).json({ message: "Scan not found" });
    }

    const summary = await storage.getScanSummary(id);
    if (!summary) {
      return res.status(404).json({ message: "Scan not found" });
    }

    const pdf = await generateScanPdf(summary);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=security-report-scan-${id}.pdf`,
    );
    res.status(200).send(pdf);
  });

  return httpServer;
}
