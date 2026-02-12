import { z } from "zod";
import { insertScanSchema, type ScanSummaryResponse } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const scanLevelSchema = z.enum(["Poor", "Average", "Strong"]);

export const scanSummarySchema = z.custom<ScanSummaryResponse>();

export const api = {
  scans: {
    list: {
      method: "GET" as const,
      path: "/api/scans" as const,
      input: z
        .object({
          limit: z.coerce.number().int().min(1).max(50).optional(),
        })
        .optional(),
      responses: {
        200: z.array(z.any()),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/scans/:id" as const,
      responses: {
        200: scanSummarySchema,
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/scans" as const,
      input: insertScanSchema.extend({
        targetUrl: z
          .string()
          .min(1)
          .refine((v) => {
            try {
              const u = new URL(v);
              return u.protocol === "http:" || u.protocol === "https:";
            } catch {
              return false;
            }
          }, "Must be a valid http(s) URL"),
      }),
      responses: {
        201: scanSummarySchema,
        400: errorSchemas.validation,
      },
    },
    pdf: {
      method: "GET" as const,
      path: "/api/scans/:id/report.pdf" as const,
      responses: {
        200: z.any(),
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type CreateScanInput = z.infer<typeof api.scans.create.input>;
export type ScanSummary = z.infer<typeof api.scans.create.responses[201]>;
export type ValidationError = z.infer<typeof errorSchemas.validation>;
export type NotFoundError = z.infer<typeof errorSchemas.notFound>;
export type InternalError = z.infer<typeof errorSchemas.internal>;
