import { DateRangePickBottomSheet } from "@/components/dashboard/DateRangePickBottomSheet";
import { analyticsCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useDailySpending } from "@/hooks/useDailySpending";
import type { TransactionsListFilters } from "@/lib/api/types";
import {
  ANALYTICS_SPEND_PRESETS,
  type AnalyticsSpendPreset,
} from "@/lib/transactions/analyticsSpendRange";
import { chartSeriesFromApiDailySpendingPoints } from "@/lib/transactions/spendingByDay";
import type { PickedDateRange } from "@/lib/transactions/transactionsListFilters";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useAnimatedReaction, runOnJS } from "react-native-reanimated";
import { useFont, scale } from "@shopify/react-native-skia";
import {
  CartesianChart,
  Line,
  Scatter,
  useChartPressState,
  useChartTransformState,
} from "victory-native";

const CHART_HEIGHT = 220;

type VictorySpendRow = {
  x: number;
  spending: number;
  xLabel: string;
  pointerCaption: string;
};

export type SpendingScrubInfo = {
  amountLabel: string;
  caption: string;
};

export function SpendingLineChart({
  userId,
  listFilters,
  spendPreset,
  onSpendPresetPress,
  datePickVisible,
  datePickInitial,
  onDateRangeApplied,
  onDatePickClose,
  onScrubInfoChange,
}: {
  userId: number;
  listFilters: TransactionsListFilters;
  spendPreset: AnalyticsSpendPreset;
  onSpendPresetPress: (preset: AnalyticsSpendPreset) => void;
  datePickVisible: boolean;
  datePickInitial: PickedDateRange;
  onDateRangeApplied: (range: PickedDateRange) => void;
  onDatePickClose: () => void;
  onScrubInfoChange?: (info: SpendingScrubInfo | null) => void;
}) {
  const currency = listFilters.currency;
  const { width: windowWidth } = useWindowDimensions();

  const font = useFont(
    require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    11
  );

  const [tooltipIndex, setTooltipIndex] = useState<number | null>(null);

  const { state: transformState } = useChartTransformState({ scaleX: 1, scaleY: 1 });

  const { state: pressState } = useChartPressState({
    x: 0,
    y: { spending: 0 },
  });

  useAnimatedReaction(
    () =>
      pressState.isActive.value && pressState.matchedIndex.value >= 0
        ? pressState.matchedIndex.value
        : null,
    (idx) => {
      runOnJS(setTooltipIndex)(idx);
    }
  );

  const { data, isLoading, isError } = useDailySpending(userId, listFilters);

  useEffect(() => {
    setTooltipIndex(null);
  }, [listFilters.start_date, listFilters.end_date]);

  /** Reset pan/zoom when the series changes so old vertical offsets cannot linger. */
  useEffect(() => {
    transformState.matrix.value = scale(1, 1);
  }, [listFilters.currency, listFilters.end_date, listFilters.start_date, transformState.matrix]);

  const { chartData, chartMax } = useMemo(() => {
    const points = data?.points ?? [];
    const { data: series, maxDaily } = chartSeriesFromApiDailySpendingPoints(points);
    const paddedMax = maxDaily > 0 ? Math.ceil(maxDaily * 1.12) : 5;
    return { chartData: series, chartMax: paddedMax };
  }, [data?.points]);

  useEffect(() => {
    if (!onScrubInfoChange) return;
    if (tooltipIndex == null) {
      onScrubInfoChange(null);
      return;
    }
    const d = chartData[tooltipIndex];
    if (d == null) {
      onScrubInfoChange(null);
      return;
    }
    const amountLabel = `${d.value.toFixed(2)} ${currency}`;
    const caption =
      d.pointerCaption.length > 30 ? `${d.pointerCaption.slice(0, 29)}…` : d.pointerCaption;
    onScrubInfoChange({ amountLabel, caption });
  }, [chartData, currency, onScrubInfoChange, tooltipIndex]);

  useEffect(() => {
    return () => {
      onScrubInfoChange?.(null);
    };
  }, [onScrubInfoChange]);

  const victoryData: VictorySpendRow[] = useMemo(
    () =>
      chartData.map((d, i) => ({
        x: i,
        spending: d.value,
        xLabel: d.label,
        pointerCaption: d.pointerCaption,
      })),
    [chartData]
  );

  const chartWidth = useMemo(
    () => Math.max(0, windowWidth - Spacing.lg * 2 - Spacing.xs * 2),
    [windowWidth]
  );

  const axisOptions = useMemo(() => {
    return {
      font,
      lineColor: {
        grid: "rgba(15, 76, 92, 0.12)",
        frame: "rgba(0, 0, 0, 0.08)",
      },
      lineWidth: { grid: 1, frame: 1 },
      labelColor: { x: Colors.textSecondary, y: Colors.textSecondary },
      tickCount: { x: Math.min(8, Math.max(3, victoryData.length)), y: 5 },
      formatXLabel: (xv: number) => {
        const row = victoryData.find((r) => r.x === Math.round(Number(xv)));
        return row?.xLabel ?? "";
      },
      formatYLabel: (yv: number) => {
        const n = Number(yv);
        let core: string;
        if (!Number.isFinite(n)) {
          core = String(yv);
        } else if (Math.abs(n) >= 1000) {
          core = `${Math.round(n / 1000)}k`;
        } else {
          core = Number.isInteger(n) ? String(n) : n.toFixed(1);
        }
        return core;
      },
    };
  }, [font, victoryData]);

  if (chartWidth <= 0) {
    return null;
  }

  const showChart = !isLoading && !isError && victoryData.length > 0 && font != null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.presetRow} accessibilityRole="radiogroup" accessibilityLabel={analyticsCopy.spendRangeGroupA11y}>
        {ANALYTICS_SPEND_PRESETS.map((preset) => {
          const isActive = spendPreset === preset;
          return (
            <Pressable
              key={preset}
              style={[styles.presetChip, isActive ? styles.presetChipActive : styles.presetChipInactive]}
              onPress={() => onSpendPresetPress(preset)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={
                preset === "last_month"
                  ? analyticsCopy.spendRangeLastMonth
                  : preset === "last_7_days"
                    ? analyticsCopy.spendRangeLast7Days
                    : analyticsCopy.spendRangePick
              }
            >
              {preset === "pick" ? (
                <View style={styles.pickInner}>
                  <MaterialCommunityIcons
                    name="calendar-month-outline"
                    size={14}
                    color={isActive ? Colors.textInverse : Colors.secondary}
                  />
                  <Text
                    style={[styles.presetLabel, isActive ? styles.presetLabelActive : styles.presetLabelInactive]}
                    numberOfLines={1}
                  >
                    {analyticsCopy.spendRangePick}
                  </Text>
                </View>
              ) : (
                <Text
                  style={[styles.presetLabel, isActive ? styles.presetLabelActive : styles.presetLabelInactive]}
                  numberOfLines={2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {preset === "last_month"
                    ? analyticsCopy.spendRangeLastMonth
                    : analyticsCopy.spendRangeLast7Days}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={Colors.secondary} />
          </View>
        ) : null}
        {!isLoading && !font ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={Colors.secondary} />
          </View>
        ) : null}
        {isError ? <Text style={styles.message}>{analyticsCopy.spendChartLoadError}</Text> : null}
        {showChart ? (
          <View style={{ height: CHART_HEIGHT, width: chartWidth }}>
            <CartesianChart
              data={victoryData}
              xKey="x"
              yKeys={["spending"]}
              padding={{ left: 10, right: 8, top: 8, bottom: 6 }}
              domain={{ y: [0, chartMax] }}
              domainPadding={{ left: 20, right: 12, top: 16, bottom: 8 }}
              chartPressState={pressState}
              chartPressConfig={{
                /* Long-press before scrubbing so quick drags go to pan/zoom, not chart press. */
                pan: { activateAfterLongPress: 280 },
              }}
              transformState={transformState}
              transformConfig={{
                pinch: { dimensions: "x" },
                /* Horizontal pan only: spending is non-negative; vertical pan would shift the y=0 baseline. */
                pan: { dimensions: "x" },
              }}
              axisOptions={axisOptions}
            >
              {({ points }) => (
                <>
                  <Line
                    points={points.spending}
                    color={Colors.secondary}
                    strokeWidth={2.5}
                    curveType="linear"
                  />
                  <Scatter points={points.spending} radius={2} color={Colors.secondary} shape="circle" />
                </>
              )}
            </CartesianChart>
          </View>
        ) : null}
      </View>

      <DateRangePickBottomSheet
        visible={datePickVisible}
        onClose={onDatePickClose}
        onApply={onDateRangeApplied}
        initialRange={datePickInitial}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
  },
  presetRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  presetChip: {
    flex: 1,
    minWidth: 0,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  presetChipActive: {
    backgroundColor: Colors.secondary,
  },
  presetChipInactive: {
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.secondary,
  },
  presetLabel: {
    ...Typography.buttonLabel,
    textAlign: "center",
  },
  presetLabelActive: {
    color: Colors.textInverse,
  },
  presetLabelInactive: {
    color: Colors.secondary,
  },
  pickInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "100%",
  },
  card: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    overflow: "hidden",
    minHeight: CHART_HEIGHT + Spacing.xl,
  },
  loading: {
    height: CHART_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    paddingVertical: Spacing.md,
  },
});
