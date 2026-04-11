import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { addTransactionManualCopy, editTransactionCopy } from "@/constants/copy";
import type { Transaction } from "@/lib/api/types";
import { updateTransactionRequestSchema } from "@/lib/schemas/updateTransaction";
import { useUpdateTransaction } from "@/hooks/useUpdateTransaction";
import { DateRangePickBottomSheet } from "@/components/dashboard/DateRangePickBottomSheet";
import {
  formatDateDdMmYyyy,
  parseDdMmYyyyToLocalDate,
  startOfLocalDay,
} from "@/lib/transactions/transactionsListFilters";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.92);

const CURRENCIES = ["pln", "usd", "eur", "gbp"] as const;
type Currency = (typeof CURRENCIES)[number];

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function parseInitialDate(transaction: Transaction): Date {
  const raw = transaction.transaction_date;
  if (!raw) return new Date();
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function normalizeCurrency(raw: string | null | undefined): Currency {
  const c = (raw ?? "pln").toLowerCase();
  return CURRENCIES.includes(c as Currency) ? (c as Currency) : "pln";
}

/** Keeps keyboard avoidance inside the sheet only (avoids pushing the whole modal up). */
function SheetScrollWrapper({ children }: { children: ReactNode }) {
  if (Platform.OS === "android") {
    return (
      <KeyboardAvoidingView
        behavior="padding"
        style={styles.sheetKeyboardWrap}
        keyboardVerticalOffset={0}
      >
        {children}
      </KeyboardAvoidingView>
    );
  }
  return <View style={styles.sheetKeyboardWrap}>{children}</View>;
}

type EditTransactionBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  transaction: Transaction;
  userId: number;
  onSaveError: () => void;
};

export function EditTransactionBottomSheet({
  visible,
  onClose,
  transaction,
  userId,
  onSaveError,
}: EditTransactionBottomSheetProps) {
  const [isMounted, setIsMounted] = useState(visible);
  const [name, setName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("pln");
  const [date, setDate] = useState(() => new Date());
  const [totalDiscount, setTotalDiscount] = useState("");
  const [showDateCalendarSheet, setShowDateCalendarSheet] = useState(false);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const prevVisibleRef = useRef(false);
  const updateMutation = useUpdateTransaction();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(sheetTranslateY, {
      toValue: SHEET_HEIGHT,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setIsMounted(false);
        setShowDateCalendarSheet(false);
        updateMutation.reset();
      }
    });
  }, [sheetTranslateY, visible, updateMutation]);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      setName(transaction.name ?? "");
      setStoreName(transaction.store_name ?? "");
      setStoreAddress(transaction.store_address ?? "");
      setAmount(transaction.amount != null ? String(transaction.amount) : "");
      setCurrency(normalizeCurrency(transaction.currency));
      setDate(parseInitialDate(transaction));
      setTotalDiscount(
        transaction.total_discount != null && transaction.total_discount !== undefined
          ? String(transaction.total_discount)
          : ""
      );
      setShowDateCalendarSheet(false);
    }
    prevVisibleRef.current = visible;
  }, [visible, transaction]);

  const parsedAmount = Number(amount);
  const totalDiscountTrimmed = totalDiscount.trim();
  const parsedTotalDiscount =
    totalDiscountTrimmed.length === 0 ? null : Number(totalDiscountTrimmed);
  const totalDiscountOk =
    totalDiscountTrimmed.length === 0 ||
    (typeof parsedTotalDiscount === "number" &&
      Number.isFinite(parsedTotalDiscount) &&
      parsedTotalDiscount >= 0);

  const isValid =
    name.trim().length > 0 &&
    amount.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    totalDiscountOk;

  const handleSave = useCallback(() => {
    if (!isValid || !Number.isFinite(parsedAmount)) return;

    const storeNameTrimmed = storeName.trim();
    const storeAddressTrimmed = storeAddress.trim();
    const transactionDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    const body = {
      name: name.trim(),
      amount: parsedAmount,
      currency,
      transaction_date: transactionDate,
      store_name: storeNameTrimmed.length === 0 ? null : storeNameTrimmed,
      store_address: storeAddressTrimmed.length === 0 ? null : storeAddressTrimmed,
      total_discount:
        totalDiscountTrimmed.length === 0
          ? null
          : typeof parsedTotalDiscount === "number" && Number.isFinite(parsedTotalDiscount)
            ? parsedTotalDiscount
            : null,
    };

    const parsed = updateTransactionRequestSchema.safeParse(body);
    if (!parsed.success) return;

    updateMutation.mutate(
      { userId, transactionId: transaction.id, body: parsed.data },
      {
        onSuccess: () => onClose(),
        onError: () => {
          onClose();
          onSaveError();
        },
      }
    );
  }, [
    isValid,
    name,
    parsedAmount,
    currency,
    date,
    storeName,
    storeAddress,
    totalDiscountTrimmed,
    parsedTotalDiscount,
    userId,
    transaction.id,
    updateMutation,
    onClose,
    onSaveError,
  ]);

  if (!isMounted) return null;

  const isSubmitting = updateMutation.isPending;

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" />
        <Animated.View
          style={[styles.bottomSheet, { transform: [{ translateY: sheetTranslateY }] }]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
            style={styles.handlePressable}
            accessibilityRole="button"
            accessibilityLabel={editTransactionCopy.closeSheetAccessibilityLabel}
          >
            <View style={styles.handle} />
          </Pressable>
          <Text style={styles.title}>{editTransactionCopy.sheetTitle}</Text>

          <SheetScrollWrapper>
            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={[
                styles.formScrollContent,
                { paddingBottom: Spacing.xxl + insets.bottom },
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
              contentInsetAdjustmentBehavior={
                Platform.OS === "ios" ? "automatic" : "never"
              }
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
                <Text style={styles.fieldLabel}>{addTransactionManualCopy.amountLabel}</Text>
                <View style={styles.amountRow}>
                  <TextInput
                    style={[styles.input, styles.amountInput]}
                    value={amount}
                    onChangeText={setAmount}
                    placeholder={addTransactionManualCopy.amountPlaceholder}
                    placeholderTextColor={Colors.textSecondary}
                    keyboardType="decimal-pad"
                    returnKeyType="done"
                  />
                  <View style={styles.currencyChips}>
                    {CURRENCIES.map((c) => (
                      <Pressable
                        key={c}
                        style={[styles.chip, currency === c && styles.chipActive]}
                        onPress={() => setCurrency(c)}
                        accessibilityRole="button"
                        accessibilityLabel={`Currency ${c.toUpperCase()}`}
                        accessibilityState={{ selected: currency === c }}
                      >
                        <Text style={[styles.chipLabel, currency === c && styles.chipLabelActive]}>
                          {c.toUpperCase()}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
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
                <Text style={styles.fieldLabel}>{editTransactionCopy.storeAddressLabel}</Text>
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  value={storeAddress}
                  onChangeText={setStoreAddress}
                  placeholder={editTransactionCopy.storeAddressPlaceholder}
                  placeholderTextColor={Colors.textSecondary}
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>{editTransactionCopy.totalDiscountLabel}</Text>
                <TextInput
                  style={styles.input}
                  value={totalDiscount}
                  onChangeText={setTotalDiscount}
                  placeholder={editTransactionCopy.totalDiscountPlaceholder}
                  placeholderTextColor={Colors.textSecondary}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>{addTransactionManualCopy.dateLabel}</Text>
                <Pressable
                  style={styles.dateRow}
                  onPress={() => setShowDateCalendarSheet(true)}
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
              </View>

            <View style={styles.footer}>
              <Pressable
                style={[
                  styles.submitButton,
                  (!isValid || isSubmitting) && styles.submitButtonDisabled,
                ]}
                onPress={handleSave}
                disabled={!isValid || isSubmitting}
                accessibilityRole="button"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : (
                  <Text style={styles.submitButtonLabel}>{editTransactionCopy.saveButton}</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
          </SheetScrollWrapper>
        </Animated.View>

        <DateRangePickBottomSheet
          presentation="overlay"
          visible={showDateCalendarSheet}
          mode="single"
          onClose={() => setShowDateCalendarSheet(false)}
          onApply={(range) => {
            setDate(startOfLocalDay(parseDdMmYyyyToLocalDate(range.start_date)));
          }}
          initialRange={{
            start_date: formatDateDdMmYyyy(date),
            end_date: formatDateDdMmYyyy(date),
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  bottomSheet: {
    height: SHEET_HEIGHT,
    maxHeight: "100%",
    backgroundColor: Colors.primary,
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
    paddingTop: Spacing.md,
    overflow: "hidden",
  },
  handlePressable: {
    alignSelf: "center",
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    alignSelf: "center",
    opacity: 0.5,
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  sheetKeyboardWrap: {
    flex: 1,
    minHeight: 0,
  },
  formScroll: {
    flex: 1,
    minHeight: 0,
  },
  formScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 0,
  },
  field: {
    marginBottom: Spacing.lg,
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
  inputMultiline: {
    minHeight: 88,
    paddingTop: Spacing.md,
  },
  amountRow: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "flex-start",
  },
  amountInput: {
    flex: 1,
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
    paddingHorizontal: Spacing.sm,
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
  footer: {
    marginHorizontal: -Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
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
