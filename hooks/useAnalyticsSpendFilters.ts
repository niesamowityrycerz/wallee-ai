import type { TransactionsListFilters } from "@/lib/api/types";
import {
  type AnalyticsSpendPreset,
  getInitialRangeForSpendDatePick,
  resolveAnalyticsSpendFilters,
} from "@/lib/transactions/analyticsSpendRange";
import type { PickedDateRange } from "@/lib/transactions/transactionsListFilters";
import { useCallback, useMemo, useState } from "react";

export type AnalyticsSpendFiltersApi = {
  listFilters: TransactionsListFilters;
  spendPreset: AnalyticsSpendPreset;
  pickedSpendRange: PickedDateRange | null;
  datePickVisible: boolean;
  datePickInitial: PickedDateRange;
  onSpendPresetPress: (preset: AnalyticsSpendPreset) => void;
  onDateRangeApplied: (range: PickedDateRange) => void;
  onDatePickClose: () => void;
};

/**
 * Shared spending period for Analytics (line chart + tag pie). Currency comes from user settings.
 */
export function useAnalyticsSpendFilters(currency: string): AnalyticsSpendFiltersApi {
  const [spendPreset, setSpendPreset] = useState<AnalyticsSpendPreset>("last_month");
  const [pickedSpendRange, setPickedSpendRange] = useState<PickedDateRange | null>(null);
  const [datePickVisible, setDatePickVisible] = useState(false);

  const listFilters = useMemo(
    (): TransactionsListFilters => ({
      currency,
      ...resolveAnalyticsSpendFilters(spendPreset, pickedSpendRange),
    }),
    [currency, pickedSpendRange, spendPreset]
  );

  const datePickInitial = useMemo(
    () => getInitialRangeForSpendDatePick(spendPreset, pickedSpendRange),
    [pickedSpendRange, spendPreset]
  );

  const onSpendPresetPress = useCallback((preset: AnalyticsSpendPreset) => {
    if (preset === "pick") {
      setSpendPreset("pick");
      setDatePickVisible(true);
      return;
    }
    setSpendPreset(preset);
  }, []);

  const onDateRangeApplied = useCallback((range: PickedDateRange) => {
    setPickedSpendRange(range);
    setSpendPreset("pick");
    setDatePickVisible(false);
  }, []);

  const onDatePickClose = useCallback(() => {
    setDatePickVisible(false);
  }, []);

  return {
    listFilters,
    spendPreset,
    pickedSpendRange,
    datePickVisible,
    datePickInitial,
    onSpendPresetPress,
    onDateRangeApplied,
    onDatePickClose,
  };
}
