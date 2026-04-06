import { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { addTransactionManualCopy, transactionDetailCopy } from "@/constants/copy";
import { formatCategoryLabel } from "@/constants/categories";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useCreateTransactionManually } from "@/hooks/useCreateTransactionManually";
import { Snackbar } from "@/components/ui/Snackbar";
import {
  AddPositionBottomSheet,
  type PositionDraft,
} from "@/components/dashboard/AddPositionBottomSheet";
import { normalizeDecimalInput } from "@/lib/utils/normalizeDecimalInput";

const CURRENCIES = ["PLN", "EUR", "USD", "GBP"] as const;
type Currency = (typeof CURRENCIES)[number];

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AddTransactionScreen() {
  const { user } = useAuth();
  const createMutation = useCreateTransactionManually();

  const [name, setName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("PLN");
  const [date, setDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [positions, setPositions] = useState<PositionDraft[]>([]);
  const [showAddPosition, setShowAddPosition] = useState(false);
  const [errorSnackbarVisible, setErrorSnackbarVisible] = useState(false);

  const positionsTotal = useMemo(() => {
    const raw = positions.reduce(
      (sum, p) => sum + (p.unit_price * p.quantity - p.total_discount),
      0
    );
    return Math.round(raw * 100) / 100;
  }, [positions]);

  const resolvedTotalPrice = useMemo(() => {
    const manualNorm = normalizeDecimalInput(amount);
    if (manualNorm.length > 0) {
      const n = Number(manualNorm);
      if (!Number.isFinite(n) || n <= 0) return null;
      return Math.round(n * 100) / 100;
    }
    if (positions.length > 0 && positionsTotal > 0) {
      return positionsTotal;
    }
    return null;
  }, [amount, positions.length, positionsTotal]);

  const isSubmitting = createMutation.isPending;
  const isValid = name.trim().length > 0 && resolvedTotalPrice !== null;

  const handleDateChange = useCallback(
    (_event: DateTimePickerEvent, selectedDate?: Date) => {
      if (Platform.OS === "android") setShowDatePicker(false);
      if (selectedDate) setDate(selectedDate);
    },
    []
  );

  const handleAddPosition = useCallback((position: PositionDraft) => {
    setPositions((prev) => [...prev, position]);
  }, []);

  const handleRemovePosition = useCallback((id: string) => {
    setPositions((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleSubmit = useCallback(() => {
    if (!isValid || !user?.id) return;

    const transactionDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    createMutation.mutate(
      {
        userId: user.id,
        title: name.trim(),
        ...(storeName.trim() ? { store_name: storeName.trim() } : {}),
        total_price: resolvedTotalPrice,
        currency: currency.toLowerCase(),
        transaction_date: transactionDate,
        positions: positions.map((p) => ({
          name: p.name,
          quantity: p.quantity,
          price: p.unit_price,
          total_discount: p.total_discount,
          category: p.category,
        })),
      },
      {
        onSuccess: () => {
          router.navigate({
            pathname: "/(protected)/(tabs)/dashboard",
            params: { transactionAdded: "1" },
          });
        },
        onError: () => {
          setErrorSnackbarVisible(true);
        },
      }
    );
  }, [isValid, user?.id, date, name, storeName, resolvedTotalPrice, currency, positions, createMutation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={Colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>{addTransactionManualCopy.screenTitle}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{addTransactionManualCopy.transactionNameLabel}</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={addTransactionManualCopy.transactionNamePlaceholder}
              placeholderTextColor={Colors.textSecondary}
              returnKeyType="next"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{addTransactionManualCopy.storeNameLabel}</Text>
            <TextInput
              style={styles.input}
              value={storeName}
              onChangeText={setStoreName}
              placeholder={addTransactionManualCopy.storeNamePlaceholder}
              placeholderTextColor={Colors.textSecondary}
              returnKeyType="next"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{addTransactionManualCopy.dateLabel}</Text>
            <Pressable
              style={styles.dateRow}
              onPress={() => setShowDatePicker(true)}
              accessibilityRole="button"
              accessibilityLabel={`Transaction date: ${formatDisplayDate(date)}`}
            >
              <MaterialCommunityIcons
                name="calendar-outline"
                size={18}
                color={Colors.textSecondary}
              />
              <Text style={styles.dateText}>{formatDisplayDate(date)}</Text>
            </Pressable>
            {showDatePicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={date}
                  mode="date"
                  display={Platform.OS === "ios" ? "inline" : "default"}
                  onChange={handleDateChange}
                  themeVariant="light"
                  style={styles.datePicker}
                />
                {Platform.OS === "ios" && (
                  <Pressable
                    style={styles.datePickerDone}
                    onPress={() => setShowDatePicker(false)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.datePickerDoneLabel}>Done</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{addTransactionManualCopy.amountLabel}</Text>
            <View style={styles.amountRow}>
              <TextInput
                style={[styles.input, styles.amountInput]}
                value={amount}
                onChangeText={setAmount}
                placeholder={
                  amount.trim().length === 0 && positions.length > 0
                    ? positionsTotal.toFixed(2)
                    : addTransactionManualCopy.amountPlaceholder
                }
                placeholderTextColor={Colors.textSecondary}
                keyboardType="decimal-pad"
                returnKeyType="done"
                accessibilityHint={addTransactionManualCopy.amountComputedAccessibilityHint}
              />
              <View style={styles.currencyChips}>
                {CURRENCIES.map((c) => (
                  <Pressable
                    key={c}
                    style={[styles.chip, currency === c && styles.chipActive]}
                    onPress={() => setCurrency(c)}
                    accessibilityRole="button"
                    accessibilityLabel={`Currency ${c}`}
                    accessibilityState={{ selected: currency === c }}
                  >
                    <Text style={[styles.chipLabel, currency === c && styles.chipLabelActive]}>
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {amount.trim().length === 0 && positions.length > 0 ? (
              <Text style={styles.amountHelper}>
                {addTransactionManualCopy.amountFromPositionsHint}: {positionsTotal.toFixed(2)}
              </Text>
            ) : null}
          </View>

          <View style={styles.positionsSection}>
            <View style={styles.positionsHeader}>
              <Text style={styles.sectionTitle}>{addTransactionManualCopy.positionsLabel}</Text>
              <Pressable
                style={styles.addPositionButton}
                onPress={() => setShowAddPosition(true)}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="plus" size={16} color={Colors.textInverse} />
                <Text style={styles.addPositionLabel}>
                  {addTransactionManualCopy.addPositionButton}
                </Text>
              </Pressable>
            </View>

            {positions.length === 0 ? (
              <Text style={styles.emptyPositions}>
                {addTransactionManualCopy.positionsEmptyHint}
              </Text>
            ) : (
              <View style={styles.positionsList}>
                {positions.map((pos) => (
                  <View key={pos.id} style={styles.positionItem}>
                    <View style={styles.positionInfo}>
                      <Text style={styles.positionName} numberOfLines={1}>
                        {pos.name}
                      </Text>
                      <Text style={styles.positionDetails}>
                        {transactionDetailCopy.quantityLabel}: {pos.quantity} {"  "}
                        {transactionDetailCopy.unitPriceLabel}: {pos.unit_price.toFixed(2)}
                        {pos.total_discount > 0
                          ? `  ${transactionDetailCopy.discountLabel}: -${pos.total_discount.toFixed(2)}`
                          : ""}{" "}
                        {transactionDetailCopy.lineTotalLabel}:{" "}
                        {(pos.unit_price * pos.quantity - pos.total_discount).toFixed(2)}
                        {"  ·  "}
                        {formatCategoryLabel(pos.category)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleRemovePosition(pos.id)}
                      style={styles.removePositionButton}
                      accessibilityRole="button"
                      accessibilityLabel={addTransactionManualCopy.removePositionAccessibilityLabel}
                    >
                      <MaterialCommunityIcons
                        name="trash-can-outline"
                        size={18}
                        color={Colors.error}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={[
              styles.submitButton,
              (!isValid || isSubmitting) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!isValid || isSubmitting}
            accessibilityRole="button"
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Text style={styles.submitButtonLabel}>{addTransactionManualCopy.submitButton}</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <AddPositionBottomSheet
        visible={showAddPosition}
        onClose={() => setShowAddPosition(false)}
        onAdd={handleAddPosition}
      />

      <Snackbar
        message={addTransactionManualCopy.submitError}
        visible={errorSnackbarVisible}
        onDismiss={() => setErrorSnackbarVisible(false)}
        variant="error"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.inputBorder,
  },
  backButton: {
    padding: Spacing.xs,
    marginRight: Spacing.sm,
  },
  headerTitle: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: "center",
  },
  headerSpacer: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  field: {
    marginBottom: Spacing.xl,
  },
  fieldLabel: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    backgroundColor: Colors.inputBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    ...Typography.body,
    color: Colors.textPrimary,
  },
  amountRow: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "flex-start",
  },
  amountInput: {
    flex: 1,
  },
  amountHelper: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  currencyChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.primary,
  },
  chipActive: {
    backgroundColor: Colors.secondary,
  },
  chipLabel: {
    ...Typography.bodySmall,
    fontWeight: "600",
    color: Colors.secondary,
  },
  chipLabelActive: {
    color: Colors.textInverse,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    backgroundColor: Colors.inputBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  dateText: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  datePickerContainer: {
    marginTop: Spacing.sm,
    backgroundColor: "#FFFFFF",
    borderRadius: BorderRadius.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  datePicker: {
    backgroundColor: "#FFFFFF",
  },
  datePickerDone: {
    alignSelf: "flex-end",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.inputBorder,
  },
  datePickerDoneLabel: {
    ...Typography.buttonLabel,
    color: Colors.secondary,
  },
  positionsSection: {
    marginTop: Spacing.sm,
  },
  positionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
  },
  addPositionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  addPositionLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  emptyPositions: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    paddingVertical: Spacing.xl,
  },
  positionsList: {
    gap: Spacing.sm,
  },
  positionItem: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.card,
    padding: Spacing.md,
    backgroundColor: Colors.primary,
  },
  positionInfo: {
    flex: 1,
  },
  positionName: {
    ...Typography.heading3,
    color: Colors.textPrimary,
  },
  positionDetails: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  removePositionButton: {
    padding: Spacing.xs,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.inputBorder,
  },
  submitButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.45,
  },
  submitButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
});
