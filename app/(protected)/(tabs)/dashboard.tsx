import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform,
  ActivityIndicator,
  FlatList,
  Pressable,
  Animated,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { dashboardCopy, transactionDetailCopy } from "@/constants/copy";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useUserSettings } from "@/lib/providers/UserSettingsProvider";
import { useTransactions } from "@/hooks/useTransactions";
import { useTransactionsSummary } from "@/hooks/useTransactionsSummary";
import { useTransactionStatusPolling } from "@/hooks/useTransactionStatusPolling";
import { usePendingTransactionsPolling } from "@/hooks/usePendingTransactionsPolling";
import { fetchTransaction } from "@/hooks/useTransaction";
import { ShimmerBlock } from "@/components/ui/ShimmerBlock";
import { queryKeys } from "@/lib/api/queryKeys";
import type { Transaction, TransactionStatus } from "@/lib/api/types";
import {
  DASHBOARD_CURRENCIES,
  DASHBOARD_DATE_RANGE_PRESETS,
  buildTransactionsListFilters,
  getInitialRangeForDatePickSheet,
  parseDdMmYyyyToLocalDate,
  resolveDashboardDateRange,
  toTransactionsSummaryFilters,
  type DashboardCurrency,
  type DashboardDateRangePreset,
  type PickedDateRange,
} from "@/lib/transactions/transactionsListFilters";
import { formatTransactionVatListLine } from "@/lib/transactions/transactionVatDisplay";
import { AddTransactionBottomSheet } from "@/components/dashboard/AddTransactionBottomSheet";
import { DateRangePickBottomSheet } from "@/components/dashboard/DateRangePickBottomSheet";
import { Snackbar } from "@/components/ui/Snackbar";

function ReceiptsEvaluatingBanner() {
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.evaluatingBanner, { opacity }]}>
      <Text style={styles.evaluatingText}>{dashboardCopy.receiptsBeingEvaluated}</Text>
    </Animated.View>
  );
}

function getCurrentMonthRange(): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start, end };
}

function getDaysTillEndOfMonth(): number {
  const { end } = getCurrentMonthRange();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

function formatMonthDay(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatTotalsDisplay(totals: Record<string, number>, currencyWhenEmpty?: string): string {
  const entries = Object.entries(totals);
  if (entries.length === 0) {
    if (typeof currencyWhenEmpty === "string" && currencyWhenEmpty.length > 0) {
      return `0.00 ${currencyWhenEmpty}`;
    }
    return "0.00";
  }
  return entries.map(([currency, amount]) => `${amount.toFixed(2)} ${currency}`).join("\n");
}

function dashboardCurrencyLabel(currency: DashboardCurrency): string {
  switch (currency) {
    case "PLN":
      return dashboardCopy.currencyPln;
    case "USD":
      return dashboardCopy.currencyUsd;
    case "EUR":
      return dashboardCopy.currencyEur;
    case "GBP":
      return dashboardCopy.currencyGbp;
  }
}

function dashboardDateRangeLabel(preset: DashboardDateRangePreset): string {
  switch (preset) {
    case "this_month":
      return dashboardCopy.dateRangeThisMonth;
    case "today":
      return dashboardCopy.dateRangeToday;
    case "pick":
      return dashboardCopy.dateRangePick;
  }
}

function formatTransactionDate(transaction_date: string): string {
  const d = new Date(transaction_date);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTransactionAmount(amount: number | string | null, currency: string | null): string | null {
  const numericAmount = typeof amount === "number" ? amount : typeof amount === "string" ? Number(amount) : Number.NaN;

  if (!Number.isFinite(numericAmount)) {
    console.log("numericAmount is not finite");
    return null;
  }

  const formattedAmount = numericAmount.toFixed(2);
  return typeof currency === "string" && currency.length > 0
    ? `${formattedAmount} ${currency}`
    : formattedAmount;
}

function getTransactionStatusLabel(status: TransactionStatus): string {
  switch (status) {
    case "in_progress":
      return dashboardCopy.transactionStatusInProgress;
    case "ready":
      return dashboardCopy.transactionStatusReady;
    case "failed":
      return dashboardCopy.transactionStatusFailed;
  }
}

function getTransactionStatusColor(status: TransactionStatus): string {
  switch (status) {
    case "failed":
      return Colors.error;
    case "in_progress":
      return Colors.secondary;
    case "ready":
      return Colors.textPrimary;
  }
}

type TransactionRowProps = {
  item: Transaction;
  onPress?: () => void;
  showVatDetails: boolean;
};

function TransactionRow({ item, onPress, showVatDetails }: TransactionRowProps) {
  if (item.status === "in_progress") {
    return (
      <View style={styles.transactionRow} accessible accessibilityLabel="Transaction in progress">
        <View style={styles.transactionLeft}>
          <ShimmerBlock width="55%" height={16} color="rgba(0,0,0,0.08)" />
          <ShimmerBlock width="35%" height={12} color="rgba(0,0,0,0.08)" style={{ marginTop: Spacing.xs }} />
          <ShimmerBlock width="25%" height={12} color="rgba(0,0,0,0.08)" style={{ marginTop: Spacing.xs }} />
        </View>
        <View style={styles.transactionAmountCol}>
          <ShimmerBlock width={70} height={16} color="rgba(0,0,0,0.08)" />
          <ShimmerBlock width={56} height={12} color="rgba(0,0,0,0.08)" style={{ marginTop: Spacing.xs }} />
        </View>
      </View>
    );
  }

  const transactionName = typeof item.name === "string" && item.name.length > 0 ? item.name : null;
  const transactionDate =
    typeof item.transaction_date === "string" && item.transaction_date.length > 0
      ? item.transaction_date
      : null;
  const transactionAmount =
    item.amount !== undefined ? formatTransactionAmount(item.amount, item.currency) : null;

  return (
    <Pressable
      style={styles.transactionRow}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={transactionName ?? "Transaction"}
    >
      <View style={styles.transactionLeft}>
        {transactionName && transactionDate ? (
          <>
            <Text style={styles.transactionName} numberOfLines={1}>
              {transactionName}
            </Text>
            <Text style={styles.transactionDate}>{formatTransactionDate(transactionDate)}</Text>
          </>
        ) : null}
        <Text style={[styles.transactionStatus, { color: getTransactionStatusColor(item.status) }]}>
          {getTransactionStatusLabel(item.status)}
        </Text>
      </View>
      <View style={styles.transactionAmountCol}>
        {transactionAmount ? <Text style={styles.transactionAmount}>{transactionAmount}</Text> : null}
        {showVatDetails ? (
          <Text style={styles.transactionVat} numberOfLines={2}>
            {formatTransactionVatListLine(item.total_vat, item.currency)}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const { currency: settingsCurrency, showVatDetails } = useUserSettings();
  const queryClient = useQueryClient();
  const { transactionAdded } = useLocalSearchParams<{ transactionAdded?: string }>();
  const [selectedCurrency, setSelectedCurrency] = useState<DashboardCurrency>("PLN");
  const [selectedDateRange, setSelectedDateRange] = useState<DashboardDateRangePreset>("this_month");
  const [pickedRange, setPickedRange] = useState<PickedDateRange | null>(null);
  const [datePickSheetVisible, setDatePickSheetVisible] = useState(false);
  const listFilters = useMemo(
    () => buildTransactionsListFilters(selectedCurrency, selectedDateRange, pickedRange),
    [selectedCurrency, selectedDateRange, pickedRange]
  );
  const summaryFilters = useMemo(() => toTransactionsSummaryFilters(listFilters), [listFilters]);
  const { data, isLoading, isError } = useTransactions(user?.id, listFilters);
  const { data: summaryData, isLoading: isSummaryLoading } = useTransactionsSummary(user?.id, summaryFilters);
  const [isSheetVisible, setIsSheetVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string>("");
  const [isSnackbarVisible, setIsSnackbarVisible] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [receiptsEvaluating, setReceiptsEvaluating] = useState(false);

  useEffect(() => {
    setSelectedCurrency(settingsCurrency);
  }, [settingsCurrency]);

  const cardDateRangeStrings = useMemo(
    () => resolveDashboardDateRange(selectedDateRange, pickedRange),
    [selectedDateRange, pickedRange]
  );
  const datePickInitialRange = useMemo(
    () => getInitialRangeForDatePickSheet(selectedDateRange, pickedRange),
    [selectedDateRange, pickedRange]
  );
  const cardRangeStart = parseDdMmYyyyToLocalDate(cardDateRangeStrings.start_date);
  const cardRangeEnd = parseDdMmYyyyToLocalDate(cardDateRangeStrings.end_date);
  const daysLeft = getDaysTillEndOfMonth();
  const spentDisplay = formatTotalsDisplay(
    summaryData?.totals ?? {},
    summaryData?.currency ?? summaryFilters.currency
  );
  const summaryCurrency = summaryData?.currency ?? summaryFilters.currency;
  const totalVatDisplay = `${(summaryData?.total_vat ?? 0).toFixed(2)} ${summaryCurrency}`;

  const transactions = data?.transactions ?? [];
  const isEmpty = !isLoading && !isError && transactions.length === 0;
  const hasInProgressTransactions = transactions.some((t) => t.status === "in_progress");
  const isAddDisabled = receiptsEvaluating || hasInProgressTransactions;

  useTransactionStatusPolling({ userId: user?.id, transactions });

  useEffect(() => {
    if (transactionAdded !== "1") return;
    if (typeof user?.id === "number") {
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.listPrefix(user.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.summaryPrefix(user.id) });
    }
    showSnackbar(dashboardCopy.transactionAdded);
    router.setParams({ transactionAdded: undefined });
  }, [transactionAdded]);

  const handlePendingResolved = useCallback(() => {
    setReceiptsEvaluating(false);
  }, []);

  usePendingTransactionsPolling({
    userId: user?.id,
    enabled: receiptsEvaluating,
    onPendingResolved: handlePendingResolved,
  });

  function openAddTransactionSheet(): void {
    setIsSheetVisible(true);
  }

  function closeAddTransactionSheet(): void {
    setIsSheetVisible(false);
  }

  function handleAddManually(): void {
    closeAddTransactionSheet();
    router.push("/(protected)/add-transaction");
  }

  function showSnackbar(message: string): void {
    setSnackbarMessage(message);
    setIsSnackbarVisible(true);
  }

  const handleUploadSuccess = useCallback(() => {
    if (typeof user?.id === "number") {
      queryClient.removeQueries({ queryKey: queryKeys.transactions.pending(user.id) });
    }
    setReceiptsEvaluating(true);
  }, [queryClient, user?.id]);

  const dismissSnackbar = useCallback(() => {
    setIsSnackbarVisible(false);
  }, []);

  const handleCurrencySelect = useCallback((currency: DashboardCurrency) => {
    setSelectedCurrency(currency);
  }, []);

  const handleDateRangePicked = useCallback((range: PickedDateRange) => {
    setPickedRange(range);
    setSelectedDateRange("pick");
  }, []);

  const closeDatePickSheet = useCallback(() => {
    setDatePickSheetVisible(false);
  }, []);

  async function handleTransactionPress(item: Transaction): Promise<void> {
    if (isNavigating) return;
    setIsNavigating(true);
    try {
      await queryClient.fetchQuery({
        queryKey: queryKeys.transactions.detail(user!.id, item.id),
        queryFn: () => fetchTransaction(user!.id, item.id),
        staleTime: Number.POSITIVE_INFINITY,
      });
      router.push(`/(protected)/transaction/${item.id}`);
    } catch {
      showSnackbar(transactionDetailCopy.fetchError);
    } finally {
      setIsNavigating(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{dashboardCopy.spendings}</Text>
          </View>
          <View style={styles.dateRangeBlock}>
            <Text style={styles.dateRange} numberOfLines={1}>
              {formatMonthDay(cardRangeStart)} – {formatMonthDay(cardRangeEnd)}
            </Text>
            {selectedDateRange === "this_month" ? (
              <Text style={styles.daysLeftBesideRange} numberOfLines={2}>
                {daysLeft} {dashboardCopy.daysTillEndOfMonth}
              </Text>
            ) : null}
          </View>
          {isSummaryLoading ? (
            <View>
              <ShimmerBlock
                width="60%"
                height={40}
                style={[styles.amountShimmer, !showVatDetails && styles.amountShimmerSpacingBelow]}
              />
              {showVatDetails ? (
                <ShimmerBlock width="50%" height={16} style={styles.vatShimmer} />
              ) : null}
            </View>
          ) : (
            <View>
              <Text style={[styles.amount, !showVatDetails && styles.amountSpacingBelow]}>
                {spentDisplay}
              </Text>
              {showVatDetails ? (
                <Text style={styles.vatAmount}>
                  {dashboardCopy.totalVat} {totalVatDisplay}
                </Text>
              ) : null}
            </View>
          )}
          <View style={styles.filterChipsRow} accessibilityRole="radiogroup" accessibilityLabel={dashboardCopy.filterByCurrency}>
            {DASHBOARD_CURRENCIES.map((currency) => {
              const isActive = selectedCurrency === currency;
              return (
                <Pressable
                  key={currency}
                  style={[styles.filterChip, isActive ? styles.filterChipActive : styles.filterChipInactive]}
                  onPress={() => handleCurrencySelect(currency)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={dashboardCurrencyLabel(currency)}
                >
                  <Text style={[styles.filterChipLabel, isActive ? styles.filterChipLabelActive : styles.filterChipLabelInactive]}>
                    {dashboardCurrencyLabel(currency)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.filterChipsRow} accessibilityRole="radiogroup" accessibilityLabel={dashboardCopy.filterByDateRange}>
            {DASHBOARD_DATE_RANGE_PRESETS.map((preset) => {
              const isActive = selectedDateRange === preset;
              return (
                <Pressable
                  key={preset}
                  style={[styles.filterChip, isActive ? styles.filterChipActive : styles.filterChipInactive]}
                  onPress={() => {
                    if (preset === "pick") {
                      setDatePickSheetVisible(true);
                      return;
                    }
                    setSelectedDateRange(preset);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={dashboardDateRangeLabel(preset)}
                >
                  {preset === "pick" ? (
                    <View style={styles.pickChipInner}>
                      <MaterialCommunityIcons
                        name="calendar-month-outline"
                        size={15}
                        color={isActive ? Colors.secondary : Colors.textInverse}
                      />
                      <Text
                        style={[styles.filterChipLabel, isActive ? styles.filterChipLabelActive : styles.filterChipLabelInactive]}
                        numberOfLines={1}
                      >
                        {dashboardDateRangeLabel(preset)}
                      </Text>
                    </View>
                  ) : (
                    <Text
                      style={[styles.filterChipLabel, isActive ? styles.filterChipLabelActive : styles.filterChipLabelInactive]}
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      {dashboardDateRangeLabel(preset)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
      <View style={styles.content}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{dashboardCopy.transactions}</Text>
          <Pressable
            style={[styles.inlineAddButton, isAddDisabled && styles.inlineAddButtonDisabled]}
            onPress={isAddDisabled ? undefined : openAddTransactionSheet}
            accessibilityRole="button"
            accessibilityLabel={dashboardCopy.addTransactionShort}
            disabled={isAddDisabled}
          >
            <Text style={styles.inlineAddButtonLabel}>{dashboardCopy.addTransactionShort}</Text>
          </Pressable>
        </View>
        {receiptsEvaluating && <ReceiptsEvaluatingBanner />}
        {isLoading && (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.secondary} />
          </View>
        )}
        {isError && (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Something went wrong. Pull to retry.</Text>
          </View>
        )}
        {!isLoading && !isError && isEmpty && (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>{dashboardCopy.emptyTransactionsTitle}</Text>
            <Text style={styles.emptySubtitle}>{dashboardCopy.emptyTransactionsSubtitle}</Text>
            <Pressable
              style={[styles.addButton, isAddDisabled && styles.addButtonDisabled]}
              onPress={isAddDisabled ? undefined : openAddTransactionSheet}
              disabled={isAddDisabled}
            >
              <Text style={styles.addButtonLabel}>{dashboardCopy.addFirstTransaction}</Text>
            </Pressable>
          </View>
        )}
        {!isLoading && !isError && transactions.length > 0 && (
          <FlatList
            data={transactions}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <TransactionRow
                item={item}
                showVatDetails={showVatDetails}
                onPress={item.status === "ready" ? () => { void handleTransactionPress(item); } : undefined}
              />
            )}
            contentContainerStyle={styles.listContent}
            style={styles.list}
          />
        )}
      </View>
      <AddTransactionBottomSheet
        visible={isSheetVisible}
        onClose={closeAddTransactionSheet}
        onUploadSuccess={handleUploadSuccess}
        userId={user!.id}
        onAddManually={handleAddManually}
      />
      <DateRangePickBottomSheet
        visible={datePickSheetVisible}
        onClose={closeDatePickSheet}
        onApply={handleDateRangePicked}
        initialRange={datePickInitialRange}
      />
      <Snackbar
        message={snackbarMessage}
        visible={isSnackbarVisible}
        onDismiss={dismissSnackbar}
      />
      {isNavigating && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.secondary} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  cardWrapper: {
    flex: 0.5,
    minHeight: 220,
    marginTop: 10,
    paddingHorizontal: Spacing.lg,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.card,
    padding: Spacing.lg,
    ...Platform.select({
      android: { elevation: 5 },
      ios: {
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
    }),
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  cardTitle: {
    ...Typography.heading1,
    color: Colors.textInverse,
  },
  dateRangeBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  dateRange: {
    ...Typography.bodySmall,
    color: Colors.textInverse,
    opacity: 0.9,
    flex: 1,
    minWidth: 0,
  },
  daysLeftBesideRange: {
    ...Typography.bodySmall,
    color: Colors.textInverse,
    opacity: 0.85,
    flexShrink: 0,
    textAlign: "right",
    maxWidth: "55%",
  },
  amount: {
    fontSize: 32,
    fontWeight: "700",
    color: Colors.textInverse,
    marginBottom: Spacing.xs,
  },
  vatAmount: {
    ...Typography.bodySmall,
    color: Colors.textInverse,
    opacity: 0.9,
    marginBottom: Spacing.sm,
  },
  amountShimmer: {
    marginBottom: Spacing.xs,
  },
  amountShimmerSpacingBelow: {
    marginBottom: Spacing.sm,
  },
  amountSpacingBelow: {
    marginBottom: Spacing.sm,
  },
  vatShimmer: {
    marginBottom: Spacing.sm,
  },
  filterChipsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  filterChip: {
    flex: 1,
    minWidth: 0,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
  },
  filterChipInactive: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  filterChipLabel: {
    ...Typography.buttonLabel,
    textAlign: "center",
  },
  filterChipLabelActive: {
    color: Colors.secondary,
  },
  filterChipLabelInactive: {
    color: Colors.textInverse,
  },
  pickChipInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  content: {
    flex: 1,
    marginTop: 5,
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
  },
  inlineAddButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginLeft: Spacing.sm,
    minWidth: 70,
    alignItems: "center",
  },
  inlineAddButtonDisabled: {
    opacity: 0.4,
  },
  inlineAddButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  evaluatingBanner: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.button,
    backgroundColor: Colors.inputBackground,
    alignSelf: "flex-start",
  },
  evaluatingText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontWeight: "600",
  },
  loadingWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  addButton: {
    backgroundColor: Colors.secondary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.button,
  },
  addButtonDisabled: {
    opacity: 0.4,
  },
  addButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: Spacing.xl,
  },
  transactionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
    opacity: 0.9,
  },
  transactionLeft: {
    flex: 1,
    marginRight: Spacing.md,
  },
  transactionName: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: "600",
  },
  transactionDate: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  transactionStatus: {
    ...Typography.bodySmall,
    marginTop: Spacing.xs,
    fontWeight: "600",
  },
  transactionAmountCol: {
    alignItems: "flex-end",
    maxWidth: "42%",
  },
  transactionAmount: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: "600",
  },
  transactionVat: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    textAlign: "right",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
});
