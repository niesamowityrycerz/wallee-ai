import type { DailySpendingPoint, GrossSpendingPoint } from "@/lib/api/types";
import { startOfLocalDay } from "@/lib/transactions/transactionsListFilters";

/** Parse calendar date from the API (`YYYY-MM-DD`). */
export function parseApiTransactionDate(value: string | null | undefined): Date | null {
  if (value == null || value.length < 10) {
    return null;
  }
  const ymd = value.slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  return startOfLocalDay(new Date(year, month - 1, day));
}

export type SpendingDayDatum = {
  value: number;
  label: string;
  pointerCaption: string;
};

type LabelMode = "weekday_short" | "day_of_month";

function labelModeForDayCount(dayCount: number): LabelMode {
  return dayCount <= 14 ? "weekday_short" : "day_of_month";
}

function formatAxisLabel(d: Date, mode: LabelMode): string {
  if (mode === "weekday_short") {
    return d.toLocaleDateString(undefined, { weekday: "short" });
  }
  return String(d.getDate());
}

function formatPointerCaption(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** Coerce API amounts (Rails may send numbers or numeric strings). */
function toFiniteAmount(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

/**
 * Maps `GET .../analytics/spending` points (ordered, no gaps) to chart data.
 */
export function chartSeriesFromApiDailySpendingPoints(
  points: readonly DailySpendingPoint[]
): { data: SpendingDayDatum[]; maxDaily: number } {
  const dayCount = points.length;
  const mode = labelModeForDayCount(dayCount);
  const data: SpendingDayDatum[] = [];
  let maxDaily = 0;

  for (const p of points) {
    const d = parseApiTransactionDate(p.date);
    if (!d) {
      continue;
    }
    const value = Number.isFinite(p.total) ? p.total : 0;
    maxDaily = Math.max(maxDaily, value);
    data.push({
      value,
      label: formatAxisLabel(d, mode),
      pointerCaption: formatPointerCaption(d),
    });
  }

  return { data, maxDaily };
}

export type GrossSpendingChartRow = {
  x: number;
  net_total: number;
  vat_total: number;
  xLabel: string;
  pointerCaption: string;
};

/**
 * Maps `GET .../analytics/gross_spending` points to stacked bar chart rows (net bottom, VAT top).
 */
export function chartSeriesFromGrossSpendingPoints(
  points: readonly GrossSpendingPoint[]
): { rows: GrossSpendingChartRow[]; maxGross: number } {
  const dayCount = points.length;
  const mode = labelModeForDayCount(dayCount);
  const rows: GrossSpendingChartRow[] = [];
  let maxGross = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    const d = parseApiTransactionDate(p.date);
    const net = toFiniteAmount(p.net_total);
    const vat = toFiniteAmount(p.vat_total);
    const g = toFiniteAmount(p.gross_total);
    const sum = net + vat;
    const gross = g !== 0 ? g : sum;
    maxGross = Math.max(maxGross, gross);
    rows.push({
      x: i,
      net_total: net,
      vat_total: vat,
      xLabel: d ? formatAxisLabel(d, mode) : "",
      pointerCaption: d ? formatPointerCaption(d) : "",
    });
  }

  return { rows, maxGross };
}
