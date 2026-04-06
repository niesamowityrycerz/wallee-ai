import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  TextInput,
  Keyboard,
  Platform,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { addPositionCopy } from "@/constants/copy";
import {
  TRANSACTION_CATEGORIES,
  formatCategoryLabel,
  type TransactionCategory,
} from "@/constants/categories";
import { normalizeDecimalInput } from "@/lib/utils/normalizeDecimalInput";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.8);

export type PositionDraft = {
  id: string;
  name: string;
  unit_price: number;
  quantity: number;
  /** Line discount amount (same meaning as API `total_discount` on positions). */
  total_discount: number;
  category: TransactionCategory;
};

type SheetMode = "form" | "category";

type AddPositionBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onAdd: (position: PositionDraft) => void;
};

export function AddPositionBottomSheet({ visible, onClose, onAdd }: AddPositionBottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [isMounted, setIsMounted] = useState(visible);
  const [mode, setMode] = useState<SheetMode>("form");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [discount, setDiscount] = useState("");
  const [category, setCategory] = useState<TransactionCategory | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;

  /** Cap sheet height so it fits above the keyboard; paddingBottom on modalRoot lifts the sheet. */
  const sheetHeight = useMemo(() => {
    if (keyboardHeight === 0) return SHEET_HEIGHT;
    const available = windowHeight - keyboardHeight - insets.top - 8;
    return Math.min(SHEET_HEIGHT, Math.max(available, 0));
  }, [keyboardHeight, windowHeight, insets.top]);

  const priceNormalized = normalizeDecimalInput(price);
  const parsedPrice = priceNormalized.length === 0 ? Number.NaN : Number(priceNormalized);
  const quantityNormalized = normalizeDecimalInput(quantity);
  const parsedQuantity =
    quantityNormalized.length === 0 ? 1 : Number(quantityNormalized);
  const quantityOk =
    quantityNormalized.length === 0 ||
    (Number.isFinite(parsedQuantity) && parsedQuantity > 0);
  const discountNormalized = normalizeDecimalInput(discount);
  const parsedDiscount =
    discountNormalized.length === 0 ? 0 : Number(discountNormalized);
  const lineSubtotal =
    Number.isFinite(parsedPrice) && Number.isFinite(parsedQuantity)
      ? parsedPrice * parsedQuantity
      : 0;
  const discountOk =
    discountNormalized.length === 0 ||
    (Number.isFinite(parsedDiscount) &&
      parsedDiscount >= 0 &&
      parsedDiscount <= lineSubtotal);
  const isValid =
    name.trim().length > 0 &&
    price.trim().length > 0 &&
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0 &&
    quantityOk &&
    discountOk &&
    category !== null;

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
        setKeyboardHeight(0);
        setIsMounted(false);
        setMode("form");
        setName("");
        setPrice("");
        setQuantity("1");
        setDiscount("");
        setCategory(null);
      }
    });
  }, [sheetTranslateY, visible]);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        const h = e.endCoordinates?.height ?? 0;
        setKeyboardHeight(h > 0 ? h : 0);
      }
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardHeight(0)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const handleSelectCategory = useCallback((selected: TransactionCategory) => {
    setCategory(selected);
    setMode("form");
  }, []);

  const handleAdd = useCallback(() => {
    if (!isValid || !category) return;
    const qNorm = normalizeDecimalInput(quantity);
    const resolvedQuantity = qNorm.length === 0 ? 1 : Number(qNorm);
    const dNorm = normalizeDecimalInput(discount);
    const resolvedDiscount = dNorm.length === 0 ? 0 : Number(dNorm);
    const roundedDiscount = Math.round(resolvedDiscount * 100) / 100;
    onAdd({
      id: Date.now().toString(),
      name: name.trim(),
      unit_price: parsedPrice,
      quantity: resolvedQuantity,
      total_discount: roundedDiscount,
      category,
    });
    onClose();
  }, [isValid, name, parsedPrice, quantity, discount, category, onAdd, onClose]);

  if (!isMounted) return null;

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={onClose}>
      <View style={[styles.modalRoot, { paddingBottom: keyboardHeight }]}>
        <Pressable style={styles.backdrop} onPress={mode === "form" ? onClose : undefined} />
        <Animated.View
          style={[
            styles.bottomSheet,
            { height: sheetHeight, transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
            {mode === "form" ? (
              <>
                <Pressable
                  onPress={onClose}
                  hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
                  style={styles.handlePressable}
                  accessibilityRole="button"
                  accessibilityLabel={addPositionCopy.closeSheetAccessibilityLabel}
                >
                  <View style={styles.handle} />
                </Pressable>
                <Text style={styles.title}>{addPositionCopy.sheetTitle}</Text>
                <ScrollView
                  style={styles.formScroll}
                  contentContainerStyle={styles.formScrollContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>{addPositionCopy.nameLabel}</Text>
                    <TextInput
                      style={styles.input}
                      value={name}
                      onChangeText={setName}
                      placeholder={addPositionCopy.namePlaceholder}
                      placeholderTextColor={Colors.textSecondary}
                      returnKeyType="next"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>{addPositionCopy.priceLabel}</Text>
                    <TextInput
                      style={styles.input}
                      value={price}
                      onChangeText={setPrice}
                      placeholder={addPositionCopy.pricePlaceholder}
                      placeholderTextColor={Colors.textSecondary}
                      keyboardType="decimal-pad"
                      returnKeyType="next"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>{addPositionCopy.quantityLabel}</Text>
                    <TextInput
                      style={styles.input}
                      value={quantity}
                      onChangeText={setQuantity}
                      placeholder={addPositionCopy.quantityPlaceholder}
                      placeholderTextColor={Colors.textSecondary}
                      keyboardType="decimal-pad"
                      returnKeyType="next"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>{addPositionCopy.discountLabel}</Text>
                    <TextInput
                      style={styles.input}
                      value={discount}
                      onChangeText={setDiscount}
                      placeholder={addPositionCopy.discountPlaceholder}
                      placeholderTextColor={Colors.textSecondary}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>{addPositionCopy.categoryLabel}</Text>
                    <Pressable
                      style={styles.categoryRow}
                      onPress={() => setMode("category")}
                      accessibilityRole="button"
                      accessibilityLabel={
                        category
                          ? `Category: ${formatCategoryLabel(category)}`
                          : addPositionCopy.categoryPlaceholder
                      }
                    >
                      <Text
                        style={[
                          styles.categoryRowText,
                          !category && styles.categoryRowPlaceholder,
                        ]}
                      >
                        {category
                          ? formatCategoryLabel(category)
                          : addPositionCopy.categoryPlaceholder}
                      </Text>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={18}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  </View>
                </ScrollView>

                <Pressable
                  style={[styles.addButton, !isValid && styles.addButtonDisabled]}
                  onPress={handleAdd}
                  disabled={!isValid}
                  accessibilityRole="button"
                >
                  <Text style={styles.addButtonLabel}>{addPositionCopy.submitButton}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={styles.categoryHeader}>
                  <Pressable
                    onPress={() => setMode("form")}
                    style={styles.backButton}
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                  >
                    <MaterialCommunityIcons name="arrow-left" size={22} color={Colors.textPrimary} />
                  </Pressable>
                  <Text style={styles.categoryTitle}>{addPositionCopy.categorySheetTitle}</Text>
                  <View style={styles.categoryHeaderSpacer} />
                </View>
                <ScrollView
                  style={styles.categoryScroll}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {TRANSACTION_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat}
                      style={styles.categoryItem}
                      onPress={() => handleSelectCategory(cat)}
                      accessibilityRole="button"
                    >
                      <Text style={styles.categoryItemLabel}>{formatCategoryLabel(cat)}</Text>
                      {category === cat && (
                        <MaterialCommunityIcons
                          name="check"
                          size={18}
                          color={Colors.secondary}
                        />
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}
        </Animated.View>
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
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  formScroll: {
    flex: 1,
  },
  formScrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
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
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    backgroundColor: Colors.inputBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  categoryRowText: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  categoryRowPlaceholder: {
    color: Colors.textSecondary,
  },
  addButton: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    marginBottom: Spacing.xl,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonDisabled: {
    opacity: 0.45,
  },
  addButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.inputBorder,
    marginBottom: Spacing.sm,
  },
  backButton: {
    padding: Spacing.xs,
    marginRight: Spacing.sm,
  },
  categoryTitle: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    flex: 1,
    textAlign: "center",
  },
  categoryHeaderSpacer: {
    width: 30,
  },
  categoryScroll: {
    flex: 1,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.inputBorder,
  },
  categoryItemLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
});
