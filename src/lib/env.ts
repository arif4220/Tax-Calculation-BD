import { z } from "zod";

const serverEnvSchema = z.object({
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/taxbd"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters")
    .default("dev-only-insecure-secret-change-in-production-2026"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  SUPER_ADMIN_EMAIL: z.string().email().optional(),
  SUPER_ADMIN_PASSWORD: z.string().min(8).optional(),
  EMAIL_FROM: z.string().default("noreply@taxbd.example"),
});

export const serverEnv = serverEnvSchema.parse({
  MONGODB_URI: process.env.MONGODB_URI || undefined,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || undefined,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || undefined,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || undefined,
  SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || undefined,
  EMAIL_FROM: process.env.EMAIL_FROM || undefined,
});

export function getDbNameFromUri(uri: string): string {
  try {
    const url = new URL(uri);
    const pathname = url.pathname.replace(/^\//, "");
    return pathname || "taxbd";
  } catch {
    return "taxbd";
  }
}
