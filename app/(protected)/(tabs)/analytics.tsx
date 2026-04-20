import {
  GrossSpendingStackedBarChart,
  type GrossSpendingScrubInfo,
} from "@/components/analytics/GrossSpendingStackedBarChart";
import { SpendingLineChart, type SpendingScrubInfo } from "@/components/analytics/SpendingLineChart";
import { SpendingByCategoriesSection } from "@/components/analytics/SpendingByCategoriesSection";
import { SpendingTagPieChart } from "@/components/analytics/SpendingTagPieChart";
import { CreateTagBottomSheet } from "@/components/dashboard/CreateTagBottomSheet";
import { Snackbar } from "@/components/ui/Snackbar";
import { analyticsCopy, dashboardCopy, transactionDetailCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useAnalyticsSpendFilters } from "@/hooks/useAnalyticsSpendFilters";
import { useTags } from "@/hooks/useTags";
import { queryKeys } from "@/lib/api/queryKeys";
import type { AccountTag, TagsListResponse } from "@/lib/api/types";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useUserSettings } from "@/lib/providers/UserSettingsProvider";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ROW_ICON_SIZE = 16;

type SnackbarState = { message: string; variant: "default" | "error" } | null;

type TagRowProps = {
  tag: AccountTag;
  onPress: (tag: AccountTag) => void;
};

/**
 * Chip styled like the edit-transaction-tags sheet; chevron only. Tap opens tag detail.
 */
function AnalyticsTagRow({ tag, onPress }: TagRowProps) {
  const isLlm = tag.created_by === "llm";
  const nameA11y = isLlm
    ? `${tag.name}, ${transactionDetailCopy.tagLlmAccessibilitySuffix}`
    : `${tag.name}, ${transactionDetailCopy.tagUserAccessibilitySuffix}`;
  const taggedCount = tag.tagged_transactions_count ?? 0;
  const countLabel = String(taggedCount);

  return (
    <Pressable
      onPress={() => onPress(tag)}
      style={({ pressed }) => [styles.analyticsChipOuter, pressed && styles.analyticsChipPressed]}
      accessibilityRole="button"
      accessibilityLabel={nameA11y}
      accessibilityHint={analyticsCopy.tagChipAccessibilityHint}
    >
      <View style={[styles.analyticsChipPill, styles.analyticsChipPillWithBadgePad]}>
        <Text style={styles.analyticsChipLabel} numberOfLines={1}>
          {tag.name}
        </Text>
        <View
          style={styles.tagCountCircle}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.tagCountCircleText} numberOfLines={1}>
            {countLabel}
          </Text>
        </View>
        <View
          style={styles.analyticsChipChevronWrap}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons name="chevron-right" size={ROW_ICON_SIZE} color={Colors.textSecondary} />
        </View>
      </View>
      {isLlm ? (
        <View
          style={styles.analyticsTagSourceBadge}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons name="robot-outline" size={11} color={Colors.textInverse} />
        </View>
      ) : (
        <View
          style={styles.analyticsTagSourceBadge}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons name="account-outline" size={11} color={Colors.textInverse} />
        </View>
      )}
    </Pressable>
  );
}

export default function AnalyticsScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;
  const { currency: settingsCurrency, showVatDetails } = useUserSettings();
  const currency = settingsCurrency.toUpperCase();
  const spendFilters = useAnalyticsSpendFilters(currency);
  const { data, isLoading, isError } = useTags(userId);
  const tags = data?.tags ?? [];
  const { tagDeleted } = useLocalSearchParams<{ tagDeleted?: string }>();

  const [addTagSheetVisible, setAddTagSheetVisible] = useState(false);
  const [snackbar, setSnackbar] = useState<SnackbarState>(null);
  const [spendingScrubInfo, setSpendingScrubInfo] = useState<SpendingScrubInfo | null>(null);
  const [grossSpendingScrubInfo, setGrossSpendingScrubInfo] = useState<GrossSpendingScrubInfo | null>(
    null
  );

  const showSnackbar = useCallback((message: string, variant: "default" | "error" = "default") => {
    setSnackbar({ message, variant });
  }, []);

  const dismissSnackbar = useCallback(() => {
    setSnackbar(null);
  }, []);

  useEffect(() => {
    if (tagDeleted !== "1") return;
    showSnackbar(analyticsCopy.deleteTagSuccess);
    router.setParams({ tagDeleted: undefined });
  }, [showSnackbar, tagDeleted]);

  const handleTagCreated = useCallback(
    (tag: AccountTag) => {
      if (typeof userId !== "number") return;
      queryClient.setQueryData(queryKeys.tags.list(userId), (old: TagsListResponse | undefined) => {
        const rest = (old?.tags ?? []).filter((t) => t.id !== tag.id);
        const withCount: AccountTag = {
          ...tag,
          tagged_transactions_count: tag.tagged_transactions_count ?? 0,
        };
        return { tags: [withCount, ...rest] };
      });
      showSnackbar(analyticsCopy.createTagSuccess);
    },
    [queryClient, showSnackbar, userId]
  );

  const openTagDetail = useCallback((tag: AccountTag) => {
    router.push(`/(protected)/tag/${tag.id}`);
  }, []);

  const onSpendingScrubInfoChange = useCallback((info: SpendingScrubInfo | null) => {
    setSpendingScrubInfo(info);
  }, []);

  const onGrossSpendingScrubInfoChange = useCallback((info: GrossSpendingScrubInfo | null) => {
    setGrossSpendingScrubInfo(info);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <View style={styles.chartSection}>
          <View style={styles.chartSectionTitleRow}>
            <Text style={styles.chartSectionTitle}>{analyticsCopy.spendingSectionTitle}</Text>
            {spendingScrubInfo != null ? (
              <View style={styles.spendingScrubCardCompact} accessibilityLiveRegion="polite">
                <Text style={styles.spendingScrubAmountCompact} numberOfLines={1}>
                  {spendingScrubInfo.amountLabel}
                </Text>
                <Text style={styles.spendingScrubCaptionCompact} numberOfLines={1}>
                  {spendingScrubInfo.caption}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.chartSectionHint} numberOfLines={5}>
            {analyticsCopy.spendVictoryZoomHint}
          </Text>
          {typeof userId === "number" ? (
            <SpendingLineChart
              userId={userId}
              listFilters={spendFilters.listFilters}
              spendPreset={spendFilters.spendPreset}
              onSpendPresetPress={spendFilters.onSpendPresetPress}
              datePickVisible={spendFilters.datePickVisible}
              datePickInitial={spendFilters.datePickInitial}
              onDateRangeApplied={spendFilters.onDateRangeApplied}
              onDatePickClose={spendFilters.onDatePickClose}
              onScrubInfoChange={onSpendingScrubInfoChange}
            />
          ) : null}
        </View>
        {showVatDetails && typeof userId === "number" ? (
          <View style={styles.chartSection}>
            <View style={[styles.chartSectionTitleRow, styles.chartSectionTitleRowGrossScrub]}>
              <Text style={styles.chartSectionTitle}>{analyticsCopy.grossSpendingSectionTitle}</Text>
              {grossSpendingScrubInfo != null ? (
                <View style={styles.grossSpendingScrubCardCompact} accessibilityLiveRegion="polite">
                  <Text style={styles.spendingScrubAmountCompact} numberOfLines={1}>
                    {grossSpendingScrubInfo.netLabel}
                  </Text>
                  <Text style={styles.spendingScrubAmountCompact} numberOfLines={1}>
                    {grossSpendingScrubInfo.vatLabel}
                  </Text>
                  <Text style={styles.spendingScrubCaptionCompact} numberOfLines={1}>
                    {grossSpendingScrubInfo.caption}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.chartSectionHint} numberOfLines={7}>
              {analyticsCopy.grossSpendingSectionHint}
            </Text>
            <GrossSpendingStackedBarChart
              userId={userId}
              listFilters={spendFilters.listFilters}
              onScrubInfoChange={onGrossSpendingScrubInfoChange}
            />
          </View>
        ) : null}
        {typeof userId === "number" ? (
          <SpendingTagPieChart userId={userId} listFilters={spendFilters.listFilters} />
        ) : null}
        {typeof userId === "number" ? (
          <SpendingByCategoriesSection userId={userId} listFilters={spendFilters.listFilters} />
        ) : null}
        <View style={styles.sectionHeader}>
          <Text style={styles.heading}>{analyticsCopy.tagsHeading}</Text>
          <Pressable
            style={styles.inlineAddButton}
            onPress={() => setAddTagSheetVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={analyticsCopy.addTagButtonAccessibilityLabel}
          >
            <Text style={styles.inlineAddButtonLabel}>{dashboardCopy.addTransactionShort}</Text>
          </Pressable>
        </View>
        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={Colors.secondary} />
          </View>
        ) : null}
        {isError ? <Text style={styles.message}>{analyticsCopy.tagsLoadError}</Text> : null}
        {!isLoading && !isError && tags.length === 0 ? (
          <Text style={styles.message}>{analyticsCopy.tagsEmpty}</Text>
        ) : null}
        {!isLoading && !isError && tags.length > 0 ? (
          <View style={styles.tagList}>
            {tags.map((tag) => (
              <AnalyticsTagRow key={tag.id} tag={tag} onPress={openTagDetail} />
            ))}
          </View>
        ) : null}
      </ScrollView>
      {typeof userId === "number" ? (
        <CreateTagBottomSheet
          visible={addTagSheetVisible}
          onClose={() => setAddTagSheetVisible(false)}
          userId={userId}
          onCreated={handleTagCreated}
          onCreateFailed={() => showSnackbar(analyticsCopy.createTagError, "error")}
        />
      ) : null}
      <Snackbar
        message={snackbar?.message ?? ""}
        visible={snackbar != null}
        onDismiss={dismissSnackbar}
        variant={snackbar?.variant ?? "default"}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  chartSection: {
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  chartSectionHint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  /** Fixed min height so the scrub card does not push the hint + chart down when it appears. */
  chartSectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    gap: Spacing.sm,
    minHeight: 48,
  },
  chartSectionTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    flexShrink: 0,
  },
  spendingScrubCardCompact: {
    flexShrink: 1,
    flexGrow: 0,
    maxWidth: 200,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    gap: 2,
  },
  spendingScrubAmountCompact: {
    ...Typography.bodySmall,
    fontSize: 12,
    fontWeight: "700",
    color: Colors.textInverse,
  },
  spendingScrubCaptionCompact: {
    fontSize: 10,
    lineHeight: 13,
    color: Colors.textInverse,
    opacity: 0.95,
  },
  /** Taller row when Net + VAT + date scrub card is visible (three lines). */
  chartSectionTitleRowGrossScrub: {
    minHeight: 58,
  },
  grossSpendingScrubCardCompact: {
    flexShrink: 1,
    flexGrow: 0,
    maxWidth: 220,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    gap: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  heading: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
  inlineAddButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    minWidth: 70,
    alignItems: "center",
    flexShrink: 0,
  },
  inlineAddButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  loading: {
    paddingVertical: Spacing.xl,
    alignItems: "center",
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  tagList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  analyticsChipOuter: {
    position: "relative",
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  analyticsChipPressed: {
    opacity: 0.88,
  },
  tagCountCircle: {
    flexShrink: 0,
    minWidth: 22,
    minHeight: 22,
    paddingHorizontal: 6,
    borderRadius: 999,
    backgroundColor: Colors.primary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  tagCountCircleText: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    fontWeight: "700",
  },
  analyticsChipPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    paddingVertical: Spacing.xs,
    paddingLeft: Spacing.sm,
    paddingRight: Spacing.sm,
    minWidth: 0,
    maxWidth: "100%",
  },
  analyticsChipPillWithBadgePad: {
    paddingRight: Spacing.lg,
  },
  analyticsChipLabel: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    fontWeight: "600",
    flexShrink: 1,
    minWidth: 0,
  },
  analyticsChipChevronWrap: {
    flexShrink: 0,
    paddingVertical: 2,
    justifyContent: "center",
  },
  analyticsTagSourceBadge: {
    position: "absolute",
    top: -5,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.primary,
  },
});
