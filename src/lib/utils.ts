import { CURRENCY_SYMBOL } from "@/config/cloudConfig";

/** Rounds a number to 2 decimal places for financial consistency. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Formats a numeric INR amount using Indian numbering (e.g. ₹2,40,000). */
export function formatINR(value: number, showDecimals = false): string {
  if (!Number.isFinite(value)) return `${CURRENCY_SYMBOL}0`;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
  return `${CURRENCY_SYMBOL}${formatted}`;
}

/** Formats a number with Indian locale separators. */
export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Formats a percentage (e.g. 24.5%). */
export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toFixed(decimals)}%`;
}

/** Joins truthy Tailwind class names cleanly without extra dependencies. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** Returns HH:00 label for an hour index (0–23). */
export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** Formats an ISO timestamp into a readable Indian date/time string. */
export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Required instances formula from ABES CloudWise spec:
 * CEILING(rps / (instanceCapacity * targetUtilization)), minimum minInstances.
 */
export function calculateRequiredInstances(
  rps: number,
  instanceCapacityRps: number,
  targetUtilization: number,
  minInstances: number
): number {
  if (rps <= 0) return minInstances;
  const effectiveCapacity = instanceCapacityRps * targetUtilization;
  return Math.max(minInstances, Math.ceil(rps / effectiveCapacity));
}
