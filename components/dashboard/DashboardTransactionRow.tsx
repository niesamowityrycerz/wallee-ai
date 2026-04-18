import { Pressable, StyleSheet, Text, View } from "react-native";
import { ShimmerBlock } from "@/components/ui/ShimmerBlock";
import { dashboardCopy } from "@/constants/copy";
import { Colors, Spacing, Typography } from "@/constants/theme";
import type { Transaction, TransactionStatus } from "@/lib/api/types";
import { formatTransactionVatListLine } from "@/lib/transactions/transactionVatDisplay";

function formatTransactionDate(transaction_date: string): string {
  const d = new Date(transaction_date);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTransactionAmount(amount: number | string | null, currency: string | null): string | null {
  const numericAmount = typeof amount === "number" ? amount : typeof amount === "string" ? Number(amount) : Number.NaN;

  if (!Number.isFinite(numericAmount)) {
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

export type DashboardTransactionRowProps = {
  item: Transaction;
  onPress?: () => void;
  showVatDetails: boolean;
};

export function DashboardTransactionRow({ item, onPress, showVatDetails }: DashboardTransactionRowProps) {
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
    typeof item.transaction_date === "string" && item.transaction_date.length > 0 ? item.transaction_date : null;
  const transactionAmount = item.amount !== undefined ? formatTransactionAmount(item.amount, item.currency) : null;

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

const styles = StyleSheet.create({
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
});
