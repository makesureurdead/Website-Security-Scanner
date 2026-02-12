import { Buffer } from "buffer";
import type { ScanSummaryResponse } from "@shared/schema";

export async function generateScanPdf(summary: ScanSummaryResponse): Promise<Buffer> {
  // Lazy import so server can start even if PDF libs are heavier.
  const { default: PDFDocument } = await import("pdfkit");

  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const chunks: Buffer[] = [];

  doc.on("data", (d: Buffer) => chunks.push(d));

  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.fontSize(18).text("Website Security Strength Analyzer Report", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor("#333333").text(`Target: ${summary.scan.targetUrl}`);
  doc.text(`Scan ID: ${summary.scan.id}`);
  doc.text(`Date: ${new Date(summary.scan.createdAt).toLocaleString()}`);
  doc.moveDown();

  doc.fontSize(14).fillColor("#000000").text("Summary");
  doc.moveDown(0.25);
  doc.fontSize(11).text(`Score: ${summary.score}/100`);
  doc.text(`Level: ${summary.level}`);
  doc.moveDown();

  doc.fontSize(14).text("Checks");
  doc.moveDown(0.25);
  for (const c of summary.checks) {
    doc
      .fontSize(11)
      .text(`${c.passed ? "PASS" : "FAIL"}  ${c.title}  (${c.score}/100)`);
    doc.fontSize(10).fillColor("#444444").text(c.details);
    doc.fillColor("#000000");
    doc.moveDown(0.5);
  }

  doc.addPage();
  doc.fontSize(14).text("Findings & Recommendations");
  doc.moveDown(0.25);

  if (!summary.findings.length) {
    doc.fontSize(11).text("No findings recorded.");
  } else {
    for (const f of summary.findings) {
      doc.fontSize(11).text(`[${f.severity.toUpperCase()}] ${f.title}`);
      doc.fontSize(10).fillColor("#444444").text(f.description);
      doc.fontSize(10).fillColor("#000000").text(`Recommendation: ${f.recommendation}`);
      doc.moveDown(0.75);
    }
  }

  doc.addPage();
  doc.fontSize(14).text("Disclaimer");
  doc.moveDown(0.25);
  doc
    .fontSize(11)
    .fillColor("#333333")
    .text(
      "Scan only websites you own or have explicit permission to test. This tool performs mostly passive checks and may initiate network requests to the target. Results are best-effort and not a guarantee of security.",
    );

  doc.end();
  return await done;
}
