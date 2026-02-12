import tls from "tls";
import dns from "dns";
import net from "net";
import { execFile } from "child_process";
import { promisify } from "util";
import { URL } from "url";

const execFileAsync = promisify(execFile);

export type Severity = "info" | "low" | "medium" | "high";

export interface AnalyzerCheck {
  key: string;
  title: string;
  passed: boolean;
  score: number; // 0-100
  details: string;
}

export interface AnalyzerFinding {
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
}

export interface AnalyzerResult {
  checks: AnalyzerCheck[];
  findings: AnalyzerFinding[];
}

function safeUrl(input: string): URL {
  const u = new URL(input);
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("Only http(s) URLs are supported");
  }
  return u;
}

function makeCheck(params: AnalyzerCheck): AnalyzerCheck {
  return {
    ...params,
    score: Math.max(0, Math.min(100, Math.round(params.score))),
  };
}

function makeFinding(f: AnalyzerFinding): AnalyzerFinding {
  return f;
}

async function fetchUrl(url: string) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "Replit-Security-Analyzer/1.0",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    const text = await res.text();
    return { res, text };
  } finally {
    clearTimeout(t);
  }
}

async function resolveHost(hostname: string): Promise<{ a: string[]; aaaa: string[] }> {
  const resolve4 = dns.promises.resolve4(hostname).catch(() => [] as string[]);
  const resolve6 = dns.promises.resolve6(hostname).catch(() => [] as string[]);
  const [a, aaaa] = await Promise.all([resolve4, resolve6]);
  return { a, aaaa };
}

async function checkSsl(u: URL): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[]; hostIp?: string }> {
  const findings: AnalyzerFinding[] = [];

  if (u.protocol !== "https:") {
    findings.push(
      makeFinding({
        severity: "high",
        title: "HTTPS is not used",
        description: "The target URL is not using HTTPS. Traffic can be intercepted or modified.",
        recommendation: "Enable HTTPS and redirect all HTTP traffic to HTTPS.",
      }),
    );

    return {
      check: makeCheck({
        key: "ssl",
        title: "SSL / HTTPS validity",
        passed: false,
        score: 0,
        details: "Target is not HTTPS.",
      }),
      findings,
    };
  }

  const host = u.hostname;
  const port = Number(u.port || 443);

  const { a } = await resolveHost(host);
  const hostIp = a[0];

  const socket = tls.connect({
    host,
    port,
    servername: host,
    timeout: 12000,
    rejectUnauthorized: false,
  });

  const cert = await new Promise<tls.PeerCertificate>((resolve, reject) => {
    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };
    const onTimeout = () => {
      cleanup();
      reject(new Error("TLS connection timed out"));
    };
    const onSecure = () => {
      try {
        const c = socket.getPeerCertificate();
        cleanup();
        resolve(c);
      } catch (e) {
        cleanup();
        reject(e);
      }
    };
    const cleanup = () => {
      socket.removeListener("error", onError);
      socket.removeListener("timeout", onTimeout);
      socket.removeListener("secureConnect", onSecure);
      socket.end();
      socket.destroy();
    };

    socket.once("error", onError);
    socket.once("timeout", onTimeout);
    socket.once("secureConnect", onSecure);
    socket.setTimeout(12000);
  });

  const validTo = cert.valid_to ? new Date(cert.valid_to) : undefined;
  const now = new Date();
  const msLeft = validTo ? validTo.getTime() - now.getTime() : undefined;
  const daysLeft = msLeft != null ? Math.floor(msLeft / (1000 * 60 * 60 * 24)) : undefined;

  const hasSubject = Boolean(cert.subject && Object.keys(cert.subject).length);
  const expired = validTo ? validTo.getTime() < now.getTime() : true;

  let score = 100;
  let passed = true;

  if (!hasSubject) {
    score -= 40;
    passed = false;
  }
  if (expired) {
    score = 0;
    passed = false;
    findings.push(
      makeFinding({
        severity: "high",
        title: "SSL certificate is expired",
        description: "The TLS certificate appears to be expired.",
        recommendation: "Renew the certificate and ensure automated renewals are configured.",
      }),
    );
  } else if (daysLeft != null && daysLeft < 14) {
    score -= 30;
    passed = false;
    findings.push(
      makeFinding({
        severity: "medium",
        title: "SSL certificate expires soon",
        description: `The TLS certificate expires in about ${daysLeft} day(s).`,
        recommendation: "Renew the certificate or confirm automated renewals.",
      }),
    );
  }

  const detailsParts: string[] = [];
  if (cert.subject?.CN) detailsParts.push(`CN: ${cert.subject.CN}`);
  if (cert.issuer?.CN) detailsParts.push(`Issuer: ${cert.issuer.CN}`);
  if (daysLeft != null) detailsParts.push(`Days until expiry: ${daysLeft}`);

  return {
    check: makeCheck({
      key: "ssl",
      title: "SSL / HTTPS validity",
      passed,
      score,
      details: detailsParts.join(" | ") || "Certificate information unavailable.",
    }),
    findings,
    hostIp,
  };
}

function getHeader(res: Response, name: string): string | null {
  return res.headers.get(name);
}

async function checkSecurityHeaders(targetUrl: string): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[] }> {
  const findings: AnalyzerFinding[] = [];

  const { res } = await fetchUrl(targetUrl);

  const required = [
    {
      name: "strict-transport-security",
      title: "HSTS (Strict-Transport-Security)",
      severity: "medium" as const,
      recommendation: "Enable HSTS with a suitable max-age and includeSubDomains if applicable.",
    },
    {
      name: "content-security-policy",
      title: "Content-Security-Policy",
      severity: "medium" as const,
      recommendation: "Add a restrictive CSP and iterate using report-only mode if needed.",
    },
    {
      name: "x-content-type-options",
      title: "X-Content-Type-Options",
      severity: "low" as const,
      recommendation: "Set X-Content-Type-Options: nosniff.",
    },
    {
      name: "x-frame-options",
      title: "X-Frame-Options",
      severity: "low" as const,
      recommendation: "Set X-Frame-Options: DENY or SAMEORIGIN (or use CSP frame-ancestors).",
    },
    {
      name: "referrer-policy",
      title: "Referrer-Policy",
      severity: "low" as const,
      recommendation: "Set Referrer-Policy to strict-origin-when-cross-origin or stricter.",
    },
    {
      name: "permissions-policy",
      title: "Permissions-Policy",
      severity: "low" as const,
      recommendation: "Restrict powerful features (camera, mic, geolocation) with Permissions-Policy.",
    },
  ];

  const missing: string[] = [];
  for (const h of required) {
    const v = getHeader(res, h.name);
    if (!v) {
      missing.push(h.title);
      findings.push(
        makeFinding({
          severity: h.severity,
          title: `Missing security header: ${h.title}`,
          description: `${h.title} header is not present in the HTTP response.`,
          recommendation: h.recommendation,
        }),
      );
    }
  }

  const score = Math.round(((required.length - missing.length) / required.length) * 100);
  return {
    check: makeCheck({
      key: "headers",
      title: "HTTP security headers",
      passed: missing.length === 0,
      score,
      details:
        missing.length === 0
          ? "All common security headers detected."
          : `Missing: ${missing.join(", ")}`,
    }),
    findings,
  };
}

async function checkDnsAndServer(u: URL): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[]; hostIp?: string }> {
  const findings: AnalyzerFinding[] = [];
  const host = u.hostname;

  const { a, aaaa } = await resolveHost(host);
  const hasA = a.length > 0;
  const hasAAAA = aaaa.length > 0;

  let score = 100;
  if (!hasA && !hasAAAA) score = 0;
  if (!hasA && hasAAAA) score -= 10;

  if (!hasAAAA) {
    findings.push(
      makeFinding({
        severity: "info",
        title: "No IPv6 (AAAA) record detected",
        description: "The domain does not appear to have an IPv6 address record.",
        recommendation: "Consider enabling IPv6 if your hosting provider supports it.",
      }),
    );
  }

  return {
    check: makeCheck({
      key: "dns",
      title: "DNS and server configuration",
      passed: hasA || hasAAAA,
      score,
      details: `A: ${a.length ? a.join(", ") : "none"} | AAAA: ${aaaa.length ? aaaa.join(", ") : "none"}`,
    }),
    findings,
    hostIp: a[0],
  };
}

async function checkCommonExposures(u: URL): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[] }> {
  const findings: AnalyzerFinding[] = [];

  const base = `${u.protocol}//${u.host}`;
  const paths = [
    { path: "/.env", title: "Exposed .env file" },
    { path: "/.git/config", title: "Exposed Git config" },
    { path: "/.DS_Store", title: "Exposed .DS_Store" },
    { path: "/server-status", title: "Apache server-status exposed" },
    { path: "/phpinfo.php", title: "phpinfo exposed" },
    { path: "/robots.txt", title: "robots.txt accessible" },
    { path: "/sitemap.xml", title: "sitemap.xml accessible" },
  ];

  let hits = 0;
  for (const p of paths) {
    const url = base + p.path;
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { "User-Agent": "Replit-Security-Analyzer/1.0" },
      });

      if (res.status >= 200 && res.status < 300) {
        if (p.path === "/robots.txt" || p.path === "/sitemap.xml") {
          // Not a vulnerability; informational.
          findings.push(
            makeFinding({
              severity: "info",
              title: p.title,
              description: `${p.path} is reachable.`,
              recommendation: "Ensure it does not reveal sensitive endpoints or internal paths.",
            }),
          );
          continue;
        }

        hits += 1;
        findings.push(
          makeFinding({
            severity: "high",
            title: p.title,
            description: `${p.path} was reachable and returned HTTP ${res.status}.`,
            recommendation: `Remove or restrict access to ${p.path} and ensure sensitive files are not publicly served.`,
          }),
        );
      }
    } catch {
      // ignore
    } finally {
      clearTimeout(t);
    }
  }

  const score = hits === 0 ? 100 : Math.max(0, 100 - hits * 40);
  return {
    check: makeCheck({
      key: "exposures",
      title: "Basic web application flaws",
      passed: hits === 0,
      score,
      details: hits === 0 ? "No common exposure paths were found." : `${hits} suspicious path(s) reachable.`,
    }),
    findings,
  };
}

async function runNmap(host: string): Promise<{ openPorts: Array<{ port: number; service?: string }>; raw: string }> {
  const args = [
    "-Pn",
    "-sS",
    "--top-ports",
    "100",
    "--open",
    "-sV",
    "--version-light",
    "-oG",
    "-",
    host,
  ];

  const { stdout } = await execFileAsync("nmap", args, { timeout: 45000, maxBuffer: 1024 * 1024 * 5 });

  const openPorts: Array<{ port: number; service?: string }> = [];
  const lines = stdout.split("\n");
  for (const line of lines) {
    if (!line.startsWith("Host:")) continue;
    const portsIdx = line.indexOf("Ports:");
    if (portsIdx === -1) continue;
    const portsStr = line.slice(portsIdx + 6).trim();
    const parts = portsStr.split(",").map((s) => s.trim());
    for (const p of parts) {
      const seg = p.split("/");
      const port = Number(seg[0]);
      const state = seg[1];
      const proto = seg[2];
      const service = seg[4];
      if (Number.isFinite(port) && state === "open" && (proto === "tcp" || proto === "udp")) {
        openPorts.push({ port, service });
      }
    }
  }

  return { openPorts, raw: stdout };
}

async function checkPorts(u: URL): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[] }> {
  const findings: AnalyzerFinding[] = [];
  const host = u.hostname;

  // Try to avoid scanning internal/private targets.
  const { a } = await resolveHost(host);
  const ip = a[0];
  if (ip && isPrivateIp(ip)) {
    return {
      check: makeCheck({
        key: "ports",
        title: "Open ports and running services",
        passed: false,
        score: 0,
        details: "Refused to scan private/internal network targets.",
      }),
      findings: [
        makeFinding({
          severity: "high",
          title: "Port scan blocked for private IP",
          description: "The host resolved to a private/internal IP address. Port scanning was skipped.",
          recommendation: "Only scan public targets you own or have explicit permission to test.",
        }),
      ],
    };
  }

  let openPorts: Array<{ port: number; service?: string }> = [];
  try {
    const out = await runNmap(host);
    openPorts = out.openPorts;
  } catch {
    // Fallback to a small TCP connect scan if nmap fails.
    const common = [21, 22, 23, 25, 53, 80, 110, 143, 443, 445, 3306, 5432, 6379, 8080, 8443];
    const results = await Promise.all(
      common.map(async (p) => ({ port: p, open: await tcpIsOpen(host, p) })),
    );
    openPorts = results.filter((r) => r.open).map((r) => ({ port: r.port }));
  }

  const risky = openPorts.filter((p) => ![80, 443].includes(p.port));
  if (risky.length) {
    findings.push(
      makeFinding({
        severity: "medium",
        title: "Non-HTTP ports are open",
        description: `Open ports detected beyond 80/443: ${risky.map((p) => p.port).join(", ")}.`,
        recommendation: "Close unnecessary ports or restrict them to trusted IP ranges.",
      }),
    );
  }

  const details = openPorts.length
    ? openPorts.map((p) => `${p.port}${p.service ? ` (${p.service})` : ""}`).join(", ")
    : "No open ports detected in the scanned set.";

  const score = Math.max(0, 100 - risky.length * 20);
  return {
    check: makeCheck({
      key: "ports",
      title: "Open ports and running services",
      passed: risky.length === 0,
      score,
      details,
    }),
    findings,
  };
}

function isPrivateIp(ip: string): boolean {
  if (!net.isIP(ip)) return false;
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  const m = ip.match(/^172\.(\d+)\./);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith("127.")) return true;
  if (ip === "::1") return true;
  return false;
}

async function tcpIsOpen(host: string, port: number): Promise<boolean> {
  return await new Promise((resolve) => {
    const socket = new net.Socket();
    const onDone = (ok: boolean) => {
      socket.removeAllListeners();
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(ok);
    };

    socket.setTimeout(3000);
    socket.once("connect", () => onDone(true));
    socket.once("timeout", () => onDone(false));
    socket.once("error", () => onDone(false));

    socket.connect(port, host);
  });
}

async function checkBlacklistAndMalware(): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[] }> {
  // True blacklist/malware checks require third-party services/APIs.
  // We keep this as a passive placeholder that informs the user.
  return {
    check: makeCheck({
      key: "malware",
      title: "Malware & blacklist status",
      passed: false,
      score: 0,
      details: "Automated blacklist/malware checks require external providers and are not enabled in this build.",
    }),
    findings: [
      makeFinding({
        severity: "info",
        title: "Blacklist/malware checks not enabled",
        description:
          "This analyzer build does not call external reputation providers (e.g., Google Safe Browsing) to avoid requiring API keys.",
        recommendation:
          "If you want, we can add an integration with a reputation provider and enable these checks for real.",
      }),
    ],
  };
}

async function checkVulnerabilities(u: URL): Promise<{ check: AnalyzerCheck; findings: AnalyzerFinding[] }> {
  const findings: AnalyzerFinding[] = [];

  const { res, text } = await fetchUrl(`${u.protocol}//${u.host}${u.pathname || "/"}`);

  // Very basic hints.
  const server = res.headers.get("server");
  if (server && /apache|nginx|iis|openresty/i.test(server)) {
    findings.push(
      makeFinding({
        severity: "info",
        title: "Server header is exposed",
        description: `The response includes a Server header: ${server}`,
        recommendation: "Consider minimizing server banner information where feasible.",
      }),
    );
  }

  const xPoweredBy = res.headers.get("x-powered-by");
  if (xPoweredBy) {
    findings.push(
      makeFinding({
        severity: "low",
        title: "X-Powered-By header is exposed",
        description: `The response includes X-Powered-By: ${xPoweredBy}`,
        recommendation: "Disable or remove X-Powered-By to reduce fingerprinting.",
      }),
    );
  }

  const formsCount = (text.match(/<form\b/gi) || []).length;
  if (formsCount > 0) {
    findings.push(
      makeFinding({
        severity: "info",
        title: "Forms detected",
        description: `The page appears to include ${formsCount} form(s).`,
        recommendation: "Ensure form endpoints have CSRF protection and input validation.",
      }),
    );
  }

  // Score is conservative here.
  const score = 80;
  return {
    check: makeCheck({
      key: "vulns",
      title: "Common vulnerabilities",
      passed: true,
      score,
      details: "Performed basic fingerprinting checks (headers/forms).",
    }),
    findings,
  };
}

export async function runAnalyzer(targetUrl: string): Promise<AnalyzerResult> {
  const u = safeUrl(targetUrl);

  const allChecks: AnalyzerCheck[] = [];
  const allFindings: AnalyzerFinding[] = [];

  // Run checks (some depend on URL protocol).
  const sslRes = await checkSsl(u);
  allChecks.push(sslRes.check);
  allFindings.push(...sslRes.findings);

  const dnsRes = await checkDnsAndServer(u);
  allChecks.push(dnsRes.check);
  allFindings.push(...dnsRes.findings);

  const headerRes = await checkSecurityHeaders(targetUrl);
  allChecks.push(headerRes.check);
  allFindings.push(...headerRes.findings);

  const portRes = await checkPorts(u);
  allChecks.push(portRes.check);
  allFindings.push(...portRes.findings);

  const vulnsRes = await checkVulnerabilities(u);
  allChecks.push(vulnsRes.check);
  allFindings.push(...vulnsRes.findings);

  const exposureRes = await checkCommonExposures(u);
  allChecks.push(exposureRes.check);
  allFindings.push(...exposureRes.findings);

  const malwareRes = await checkBlacklistAndMalware();
  allChecks.push(malwareRes.check);
  allFindings.push(...malwareRes.findings);

  // Normalize equal scoring: each check contributes equally via its own 0-100 score.
  // Final score is computed in storage summary.

  return { checks: allChecks, findings: allFindings };
}
