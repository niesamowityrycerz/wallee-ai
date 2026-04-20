import {
  formatDateDdMmYyyy,
  type PickedDateRange,
  startOfLocalDay,
} from "@/lib/transactions/transactionsListFilters";

/** Period toggles for the analytics spending line chart (API uses DD-MM-YYYY). */
export type AnalyticsSpendPreset = "last_month" | "last_7_days" | "pick";

export const ANALYTICS_SPEND_PRESETS = ["last_month", "last_7_days", "pick"] as const;

export function getDateRangeForAnalyticsSpendPreset(
  preset: Exclude<AnalyticsSpendPreset, "pick">
): { start_date: string; end_date: string } {
  const now = new Date();
  const todayStart = startOfLocalDay(now);

  if (preset === "last_7_days") {
    const start = new Date(todayStart);
    start.setDate(start.getDate() - 6);
    return { start_date: formatDateDdMmYyyy(start), end_date: formatDateDdMmYyyy(todayStart) };
  }

  const firstThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastPrevMonth = new Date(firstThisMonth.getTime() - 86400000);
  const firstPrevMonth = new Date(lastPrevMonth.getFullYear(), lastPrevMonth.getMonth(), 1);
  return {
    start_date: formatDateDdMmYyyy(firstPrevMonth),
    end_date: formatDateDdMmYyyy(lastPrevMonth),
  };
}

export function resolveAnalyticsSpendFilters(
  preset: AnalyticsSpendPreset,
  pickedRange: PickedDateRange | null
): { start_date: string; end_date: string } {
  if (preset === "pick") {
    if (pickedRange) {
      return pickedRange;
    }
    return getDateRangeForAnalyticsSpendPreset("last_month");
  }
  return getDateRangeForAnalyticsSpendPreset(preset);
}

export function getInitialRangeForSpendDatePick(
  preset: AnalyticsSpendPreset,
  pickedRange: PickedDateRange | null
): PickedDateRange {
  if (preset === "pick" && pickedRange) {
    return pickedRange;
  }
  return getDateRangeForAnalyticsSpendPreset("last_month");
}
