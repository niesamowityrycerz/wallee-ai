import { formatCategoryLabel } from "@/constants/categories";
import { analyticsCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useSpendingByCategory } from "@/hooks/useSpendingByCategory";
import type { TransactionsListFilters } from "@/lib/api/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";

const CATEGORY_PIE_PALETTE = [
  "#0F4C5C",
  "#2E7D8A",
  "#E07A5F",
  "#81B29A",
  "#3D405B",
  "#BC6C25",
  "#6D597A",
  "#287271",
  "#D4A373",
  "#606C38",
] as const;

const PIE_SIZE = 200;
const STROKE_WIDTH = 1;

type PieSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

function pieSlicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const sweep = endDeg - startDeg;
  if (sweep >= 359.99) {
    return (
      `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
    );
  }
  const r0 = ((startDeg - 90) * Math.PI) / 180;
  const r1 = ((endDeg - 90) * Math.PI) / 180;
  const x0 = cx + r * Math.cos(r0);
  const y0 = cy + r * Math.sin(r0);
  const x1 = cx + r * Math.cos(r1);
  const y1 = cy + r * Math.sin(r1);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${largeArc} 1 ${x1} ${y1} Z`;
}

function buildSlices(
  segments: { category: string; total: number }[]
): { slices: PieSlice[]; total: number } {
  const rows: { key: string; label: string; value: number }[] = segments
    .filter((s) => s.total > 0)
    .map((s) => ({
      key: `cat-${s.category}`,
      label: formatCategoryLabel(s.category),
      value: s.total,
    }));

  rows.sort((a, b) => b.value - a.value);

  const total = rows.reduce((acc, r) => acc + r.value, 0);
  const slices: PieSlice[] = rows.map((r, i) => ({
    ...r,
    color: CATEGORY_PIE_PALETTE[i % CATEGORY_PIE_PALETTE.length],
  }));

  return { slices, total };
}

export function SpendingCategoryPieChart({
  userId,
  listFilters,
  categoryPieConfigId,
}: {
  userId: number;
  listFilters: TransactionsListFilters;
  categoryPieConfigId: number;
}) {
  const currency = listFilters.currency;
  const { width: windowWidth } = useWindowDimensions();
  const { data, isLoading, isError } = useSpendingByCategory(userId, listFilters, categoryPieConfigId);
  const [highlightedSliceKey, setHighlightedSliceKey] = useState<string | null>(null);

  const { slices, total, chartSize } = useMemo(() => {
    const maxW = Math.max(0, windowWidth - Spacing.lg * 2);
    const chartSize = Math.min(PIE_SIZE, maxW);
    if (!data) {
      return { slices: [] as PieSlice[], total: 0, chartSize };
    }
    const built = buildSlices(data.segments);
    return { ...built, chartSize };
  }, [data, windowWidth]);

  useEffect(() => {
    setHighlightedSliceKey(null);
  }, [listFilters.currency, listFilters.start_date, listFilters.end_date, categoryPieConfigId]);

  const toggleSliceHighlight = useCallback((key: string) => {
    setHighlightedSliceKey((current) => (current === key ? null : key));
  }, []);

  const radius = chartSize / 2 - STROKE_WIDTH;
  const cx = chartSize / 2;
  const cy = chartSize / 2;

  const paths = useMemo(() => {
    if (total <= 0 || slices.length === 0) {
      return [];
    }
    let angle = 0;
    return slices.map((slice) => {
      const sweep = (slice.value / total) * 360;
      const startDeg = angle;
      const endDeg = angle + sweep;
      angle = endDeg;
      const d = pieSlicePath(cx, cy, radius, startDeg, endDeg);
      return { key: slice.key, d, color: slice.color, label: slice.label, value: slice.value };
    });
  }, [cx, cy, radius, slices, total]);

  const a11ySummary = useMemo(() => {
    if (slices.length === 0) return analyticsCopy.categoryPieEmptyA11y;
    const parts = slices.map((s) => `${s.label} ${s.value.toFixed(2)} ${currency}`);
    return `${analyticsCopy.categoryPieSectionTitle}. ${parts.join(", ")}`;
  }, [currency, slices]);

  const showChart = !isLoading && !isError && total > 0 && paths.length > 0;

  return (
    <View style={styles.card} accessibilityLabel={a11ySummary}>
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.secondary} />
        </View>
      ) : null}
      {isError ? <Text style={styles.message}>{analyticsCopy.categoryPieLoadError}</Text> : null}
      {!isLoading && !isError && total <= 0 ? (
        <Text style={styles.message}>{analyticsCopy.categoryPieEmpty}</Text>
      ) : null}
      {showChart ? (
        <>
          <View style={[styles.chartWrap, { width: chartSize, height: chartSize }]}>
            <Svg width={chartSize} height={chartSize} viewBox={`0 0 ${chartSize} ${chartSize}`}>
              {paths.map((p) => {
                const isHighlighted = highlightedSliceKey === p.key;
                return (
                  <Path
                    key={p.key}
                    d={p.d}
                    fill={p.color}
                    stroke={isHighlighted ? Colors.secondary : Colors.primary}
                    strokeWidth={isHighlighted ? 2.5 : STROKE_WIDTH}
                    onPress={() => toggleSliceHighlight(p.key)}
                    accessible
                    accessibilityLabel={`${p.label}, ${p.value.toFixed(2)} ${currency}`}
                  />
                );
              })}
            </Svg>
          </View>
          <View style={styles.legend}>
            {slices.map((slice) => {
              const isHighlighted = highlightedSliceKey === slice.key;
              return (
                <Pressable
                  key={slice.key}
                  onPress={() => toggleSliceHighlight(slice.key)}
                  style={({ pressed }) => [
                    styles.legendRow,
                    isHighlighted && styles.legendRowHighlighted,
                    pressed && !isHighlighted && styles.legendRowPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${slice.label}, ${slice.value.toFixed(2)} ${currency}`}
                  accessibilityHint={analyticsCopy.categoryPieSliceAccessibilityHint}
                  accessibilityState={{ selected: isHighlighted }}
                >
                  <View
                    style={[
                      styles.legendHighlightBar,
                      { backgroundColor: isHighlighted ? slice.color : "transparent" },
                    ]}
                  />
                  <View style={styles.legendRowMain}>
                    <View style={[styles.legendSwatch, { backgroundColor: slice.color }]} />
                    <Text
                      style={[styles.legendLabel, isHighlighted && styles.legendLabelHighlighted]}
                      numberOfLines={2}
                    >
                      {slice.label}
                    </Text>
                    <Text
                      style={[styles.legendValue, isHighlighted && styles.legendValueHighlighted]}
                      numberOfLines={1}
                    >
                      {slice.value.toFixed(2)} {currency}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: "center",
    gap: Spacing.md,
  },
  loading: {
    minHeight: PIE_SIZE * 0.6,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    paddingVertical: Spacing.md,
  },
  chartWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  legend: {
    alignSelf: "stretch",
    gap: Spacing.xs,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
    borderRadius: BorderRadius.button,
  },
  legendRowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minWidth: 0,
  },
  legendRowHighlighted: {
    backgroundColor: "rgba(15, 76, 92, 0.1)",
  },
  legendRowPressed: {
    opacity: 0.92,
  },
  legendHighlightBar: {
    width: 3,
    alignSelf: "stretch",
    minHeight: 24,
    borderRadius: 2,
    flexShrink: 0,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    flexShrink: 0,
  },
  legendLabel: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
  legendLabelHighlighted: {
    fontWeight: "700",
  },
  legendValue: {
    ...Typography.bodySmall,
    fontWeight: "600",
    color: Colors.textPrimary,
    flexShrink: 0,
  },
  legendValueHighlighted: {
    fontWeight: "700",
  },
});
