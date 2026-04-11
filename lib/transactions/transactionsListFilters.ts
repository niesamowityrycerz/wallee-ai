import type { TransactionsListFilters, TransactionsSummaryFilters } from "@/lib/api/types";

export const DASHBOARD_CURRENCIES = ["PLN", "USD", "EUR", "GBP"] as const;
export type DashboardCurrency = (typeof DASHBOARD_CURRENCIES)[number];

/** Presets that map to a fixed date range without custom picking. */
export type DashboardFixedDateRangePreset = "this_month" | "today";

export const DASHBOARD_DATE_RANGE_PRESETS = ["this_month", "today", "pick"] as const;
export type DashboardDateRangePreset = (typeof DASHBOARD_DATE_RANGE_PRESETS)[number];

export type PickedDateRange = { start_date: string; end_date: string };

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date as DD-MM-YYYY (API format). */
export function formatDateDdMmYyyy(d: Date): string {
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function parseDdMmYyyyToLocalDate(value: string): Date {
  const parts = value.split("-");
  if (parts.length !== 3) {
    return new Date(Number.NaN);
  }
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return new Date(Number.NaN);
  }
  return new Date(year, month - 1, day);
}

export function getDateRangeStringsForStandardPreset(preset: DashboardFixedDateRangePreset): {
  start_date: string;
  end_date: string;
} {
  const now = new Date();
  const todayStart = startOfLocalDay(now);

  if (preset === "today") {
    const s = formatDateDdMmYyyy(todayStart);
    return { start_date: s, end_date: s };
  }

  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start_date: formatDateDdMmYyyy(firstOfMonth), end_date: formatDateDdMmYyyy(lastOfMonth) };
}

export function resolveDashboardDateRange(
  preset: DashboardDateRangePreset,
  pickedRange: PickedDateRange | null
): { start_date: string; end_date: string } {
  if (preset === "pick") {
    if (pickedRange) {
      return pickedRange;
    }
    return getDateRangeStringsForStandardPreset("this_month");
  }
  return getDateRangeStringsForStandardPreset(preset);
}

/** Initial range shown when opening the date-pick sheet from the current filter state. */
export function getInitialRangeForDatePickSheet(
  selectedDateRange: DashboardDateRangePreset,
  pickedRange: PickedDateRange | null
): PickedDateRange {
  if (selectedDateRange === "pick" && pickedRange) {
    return pickedRange;
  }
  if (selectedDateRange !== "pick") {
    return getDateRangeStringsForStandardPreset(selectedDateRange);
  }
  return getDateRangeStringsForStandardPreset("this_month");
}

export function buildTransactionsListFilters(
  currency: string,
  preset: DashboardDateRangePreset,
  pickedRange: PickedDateRange | null
): TransactionsListFilters {
  const range = resolveDashboardDateRange(preset, pickedRange);
  return {
    currency: currency.toUpperCase(),
    start_date: range.start_date,
    end_date: range.end_date,
  };
}

export function toTransactionsSummaryFilters(list: TransactionsListFilters): TransactionsSummaryFilters {
  return {
    currency: list.currency,
    from_date: list.start_date,
    to_date: list.end_date,
  };
}
