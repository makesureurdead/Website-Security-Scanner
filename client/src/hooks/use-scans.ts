import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { CreateScanInput, ScanSummary, ValidationError } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useScans(limit?: number) {
  const params = limit ? `?limit=${encodeURIComponent(String(limit))}` : "";
  const url = `${api.scans.list.path}${params}`;

  return useQuery({
    queryKey: [url],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch scan history");
      const json = await res.json();
      return parseWithLogging(api.scans.list.responses[200], json, "scans.list");
    },
  });
}

export function useScan(id: number) {
  return useQuery({
    queryKey: [api.scans.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.scans.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch scan report");
      const json = await res.json();
      return parseWithLogging(api.scans.get.responses[200], json, "scans.get");
    },
  });
}

export function useCreateScan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateScanInput): Promise<ScanSummary> => {
      const validated = api.scans.create.input.parse(input);
      const res = await fetch(api.scans.create.path, {
        method: api.scans.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errJson = await res.json().catch(() => null);
          const parsed = api.scans.create.responses[400].safeParse(errJson);
          if (parsed.success) {
            const e: ValidationError = parsed.data;
            throw new Error(e.field ? `${e.field}: ${e.message}` : e.message);
          }
          throw new Error("Validation error");
        }
        const text = await res.text().catch(() => "");
        throw new Error(text || "Failed to start scan");
      }

      const json = await res.json();
      return parseWithLogging(api.scans.create.responses[201], json, "scans.create");
    },
    onSuccess: async () => {
      // Invalidate any cached lists (we used fully qualified URL query keys)
      await queryClient.invalidateQueries({ predicate: (q) => {
        const k0 = q.queryKey?.[0];
        return typeof k0 === "string" && k0.startsWith(api.scans.list.path);
      }});
    },
  });
}

export function useDownloadScanPdf() {
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const url = buildUrl(api.scans.pdf.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) throw new Error("Report not found");
      if (!res.ok) throw new Error("Failed to download PDF");
      const blob = await res.blob();
      return { blob, filename: `security-report-${id}.pdf` };
    },
  });
}
