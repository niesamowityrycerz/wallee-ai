import { analyticsCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useGrossSpending } from "@/hooks/useGrossSpending";
import type { TransactionsListFilters } from "@/lib/api/types";
import { chartSeriesFromGrossSpendingPoints } from "@/lib/transactions/spendingByDay";
import { useFont, scale } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useAnimatedReaction, runOnJS } from "react-native-reanimated";
import {
  CartesianChart,
  StackedBar,
  useChartPressState,
  useChartTransformState,
} from "victory-native";

const CHART_HEIGHT = 220;

/** Lower = wider bars (easier to long-press the intended day). See victory-native `useBarWidth`. */
const BAR_INNER_PADDING = 0.06;

/** Bar segment colors (chart data — distinct from primary UI chrome). */
const NET_BAR_COLOR = "#2E7D8A";
const VAT_BAR_COLOR = "#E07A5F";

type ChartRow = {
  x: number;
  net_total: number;
  vat_total: number;
  xLabel: string;
};

export type GrossSpendingScrubInfo = {
  netLabel: string;
  vatLabel: string;
  caption: string;
};

export function GrossSpendingStackedBarChart({
  userId,
  listFilters,
  onScrubInfoChange,
}: {
  userId: number;
  listFilters: TransactionsListFilters;
  onScrubInfoChange?: (info: GrossSpendingScrubInfo | null) => void;
}) {
  const currency = listFilters.currency;
  const { width: windowWidth } = useWindowDimensions();

  const font = useFont(
    require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    11
  );

  const { state: transformState } = useChartTransformState({ scaleX: 1, scaleY: 1 });

  const { state: pressState } = useChartPressState({
    x: 0,
    y: { net_total: 0, vat_total: 0 },
  });

  const { data, isLoading, isError } = useGrossSpending(userId, listFilters);

  useEffect(() => {
    transformState.matrix.value = scale(1, 1);
  }, [listFilters.currency, listFilters.end_date, listFilters.start_date, transformState.matrix]);

  const { chartData, chartMax } = useMemo(() => {
    const points = data?.points ?? [];
    const { rows, maxGross } = chartSeriesFromGrossSpendingPoints(points);
    const paddedMax = maxGross > 0 ? Math.ceil(maxGross * 1.12) : 5;
    return { chartData: rows, chartMax: paddedMax };
  }, [data?.points]);

  const chartDataRef = useRef(chartData);
  chartDataRef.current = chartData;
  const currencyRef = useRef(currency);
  currencyRef.current = currency;

  const applyScrubFromPress = useCallback(
    (payload: { i: number; net: number; vat: number } | null) => {
      if (!onScrubInfoChange) return;
      if (payload == null) {
        onScrubInfoChange(null);
        return;
      }
      const netN = Number(payload.net);
      const vatN = Number(payload.vat);
      if (!Number.isFinite(netN) || !Number.isFinite(vatN)) {
        onScrubInfoChange(null);
        return;
      }
      const row = chartDataRef.current[payload.i];
      const cap = row?.pointerCaption ?? "";
      const caption = cap.length > 30 ? `${cap.slice(0, 29)}…` : cap;
      const cur = currencyRef.current;
      const netLabel = `${analyticsCopy.grossSpendingScrubNetPrefix} ${netN.toFixed(2)} ${cur}`;
      const vatLabel = `${analyticsCopy.grossSpendingScrubVatPrefix} ${vatN.toFixed(2)} ${cur}`;
      onScrubInfoChange({ netLabel, vatLabel, caption });
    },
    [onScrubInfoChange]
  );

  useAnimatedReaction(
    () => {
      if (!pressState.isActive.value || pressState.matchedIndex.value < 0) {
        return null;
      }
      return {
        i: pressState.matchedIndex.value,
        net: pressState.y.net_total.value.value,
        vat: pressState.y.vat_total.value.value,
      };
    },
    (payload) => {
      runOnJS(applyScrubFromPress)(payload);
    }
  );

  useEffect(() => {
    onScrubInfoChange?.(null);
  }, [listFilters.currency, listFilters.end_date, listFilters.start_date, onScrubInfoChange]);

  useEffect(() => {
    return () => {
      onScrubInfoChange?.(null);
    };
  }, [onScrubInfoChange]);

  const victoryData: ChartRow[] = useMemo(
    () =>
      chartData.map((d) => ({
        x: d.x,
        net_total: d.net_total,
        vat_total: d.vat_total,
        xLabel: d.xLabel,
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
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: NET_BAR_COLOR }]} />
          <Text style={styles.legendLabel}>{analyticsCopy.grossSpendingLegendNet}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: VAT_BAR_COLOR }]} />
          <Text style={styles.legendLabel}>{analyticsCopy.grossSpendingLegendVat}</Text>
        </View>
        <View style={styles.legendSpacer} />
        <Text style={styles.legendCurrency} numberOfLines={1}>
          {currency}
        </Text>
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
        {isError ? <Text style={styles.message}>{analyticsCopy.grossSpendingLoadError}</Text> : null}
        {showChart ? (
          <View style={{ height: CHART_HEIGHT, width: chartWidth }}>
            <CartesianChart
              data={victoryData}
              xKey="x"
              yKeys={["net_total", "vat_total"]}
              padding={{ left: 10, right: 8, top: 8, bottom: 6 }}
              domain={{ y: [0, chartMax] }}
              domainPadding={{ left: 20, right: 12, top: 16, bottom: 8 }}
              chartPressState={pressState}
              chartPressConfig={{
                pan: { activateAfterLongPress: 280 },
              }}
              transformState={transformState}
              transformConfig={{
                pinch: { dimensions: "x" },
                pan: { dimensions: "x" },
              }}
              axisOptions={axisOptions}
            >
              {({ points, chartBounds }) => (
                <StackedBar
                  points={[points.net_total, points.vat_total]}
                  chartBounds={chartBounds}
                  innerPadding={BAR_INNER_PADDING}
                  colors={[NET_BAR_COLOR, VAT_BAR_COLOR]}
                  barOptions={({ isBottom, isTop }) => {
                    const roundedCorners: {
                      topLeft?: number;
                      topRight?: number;
                      bottomLeft?: number;
                      bottomRight?: number;
                    } = {};
                    if (isBottom) {
                      roundedCorners.bottomLeft = 4;
                      roundedCorners.bottomRight = 4;
                    }
                    if (isTop) {
                      roundedCorners.topLeft = 4;
                      roundedCorners.topRight = 4;
                    }
                    return Object.keys(roundedCorners).length > 0 ? { roundedCorners } : {};
                  }}
                />
              )}
            </CartesianChart>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendLabel: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
  },
  legendSpacer: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: Spacing.sm,
  },
  legendCurrency: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    flexShrink: 0,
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
