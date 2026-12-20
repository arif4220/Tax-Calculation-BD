import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const bdtFormatter = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 0,
});

/**
 * Format an integer BDT amount with lakh/crore grouping, e.g. `৳ 12,50,000`.
 */
export function formatBDT(amount: number, options?: { showSign?: boolean }): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe);
  const formatted = bdtFormatter.format(abs);
  if (safe < 0) return `-৳ ${formatted}`;
  if (options?.showSign && safe > 0) return `+৳ ${formatted}`;
  return `৳ ${formatted}`;
}

export function formatPercent(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatShortDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
