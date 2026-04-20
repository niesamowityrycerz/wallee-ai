import { formatCategoryLabel, TRANSACTION_CATEGORIES, type TransactionCategory } from "@/constants/categories";
import { analyticsCopy, dashboardCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useCreateCategoryPieConfig } from "@/hooks/useCreateCategoryPieConfig";
import { useTopCategories } from "@/hooks/useTopCategories";
import { ApiError } from "@/lib/api/client";
import type { CategoryPieConfig } from "@/lib/api/types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.88);
const SHEET_MIN_HEIGHT_WHEN_KEYBOARD = 280;
const MAX_CATEGORIES = 7;

function extractRailsFirstError(body: unknown): string | null {
  if (body && typeof body === "object" && "errors" in body) {
    const raw = (body as { errors: unknown }).errors;
    if (raw && typeof raw === "object") {
      for (const v of Object.values(raw as Record<string, unknown>)) {
        if (Array.isArray(v) && typeof v[0] === "string") return v[0];
        if (typeof v === "string") return v;
      }
    }
  }
  return null;
}

type CreateCategoryPieConfigBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  userId: number;
  /** When true, loads top categories from the API to pre-fill the chart. When false (user already has ≥1 config), only local category list is used. */
  fetchProposedCategories: boolean;
  onCreated: (config: CategoryPieConfig) => void;
};

export function CreateCategoryPieConfigBottomSheet({
  visible,
  onClose,
  userId,
  fetchProposedCategories,
  onCreated,
}: CreateCategoryPieConfigBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(visible);
  const [name, setName] = useState("");
  const [nameShowError, setNameShowError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;

  const { data: topCategoriesData, isLoading: topLoading, isError: topError } = useTopCategories(
    userId,
    visible && fetchProposedCategories
  );
  const createMutation = useCreateCategoryPieConfig();
  const isPending = createMutation.isPending;

  const sheetHeight = useMemo(() => {
    if (keyboardHeight === 0) return SHEET_HEIGHT;
    const available = windowHeight - keyboardHeight - insets.top - 8;
    return Math.min(SHEET_HEIGHT, Math.max(available, SHEET_MIN_HEIGHT_WHEN_KEYBOARD));
  }, [keyboardHeight, windowHeight, insets.top]);

  const trimmedName = name.trim();
  const canSubmit =
    trimmedName.length > 0 &&
    selectedSlugs.length >= 1 &&
    selectedSlugs.length <= MAX_CATEGORIES &&
    !isPending;

  const remainingSlugs = useMemo((): TransactionCategory[] => {
    const sel = new Set(selectedSlugs);
    return TRANSACTION_CATEGORIES.filter((c) => !sel.has(c));
  }, [selectedSlugs]);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      setName("");
      setNameShowError(false);
      setSubmitError(null);
      setSelectedSlugs([]);
      createMutation.reset();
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
        setName("");
        setNameShowError(false);
        setSubmitError(null);
        setSelectedSlugs([]);
        createMutation.reset();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when sheet closes
  }, [sheetTranslateY, visible]);

  useEffect(() => {
    if (!visible) return;
    if (!fetchProposedCategories) {
      setSelectedSlugs([]);
      return;
    }
    if (topLoading) return;
    if (topCategoriesData) {
      setSelectedSlugs(topCategoriesData.categories.map((c) => c.category));
    } else if (topError) {
      setSelectedSlugs([]);
    }
  }, [visible, fetchProposedCategories, topLoading, topCategoriesData, topError]);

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

  const requestClose = useCallback(() => {
    if (isPending) return;
    Keyboard.dismiss();
    onClose();
  }, [isPending, onClose]);

  const removeSlug = useCallback((slug: string) => {
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug));
  }, []);

  const addSlug = useCallback((slug: TransactionCategory) => {
    setSelectedSlugs((prev) => {
      if (prev.length >= MAX_CATEGORIES || prev.includes(slug)) return prev;
      return [...prev, slug];
    });
  }, []);

  const handleSubmit = useCallback(() => {
    if (!trimmedName.length) {
      setNameShowError(true);
      return;
    }
    if (selectedSlugs.length < 1 || selectedSlugs.length > MAX_CATEGORIES) {
      return;
    }
    setNameShowError(false);
    setSubmitError(null);
    Keyboard.dismiss();
    createMutation.mutate(
      { userId, name: trimmedName, categories: selectedSlugs },
      {
        onSuccess: (config) => {
          onCreated(config);
          onClose();
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            const fromBody = extractRailsFirstError(err.body);
            setSubmitError(fromBody ?? analyticsCopy.categoryPieCreateError);
            return;
          }
          setSubmitError(analyticsCopy.categoryPieCreateError);
        },
      }
    );
  }, [createMutation, onClose, onCreated, selectedSlugs, trimmedName, userId]);

  if (!isMounted) {
    return null;
  }

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={requestClose}>
      <View style={[styles.modalRoot, { paddingBottom: keyboardHeight }]}>
        <Pressable style={styles.backdrop} onPress={requestClose} disabled={isPending} />
        <Animated.View
          style={[
            styles.bottomSheet,
            {
              height: sheetHeight,
              paddingBottom: Spacing.lg + insets.bottom,
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formScrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              onPress={requestClose}
              hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
              style={styles.handlePressable}
              disabled={isPending}
              accessibilityRole="button"
              accessibilityLabel={dashboardCopy.closeSheetAccessibilityLabel}
            >
              <View style={styles.sheetHandle} />
            </Pressable>
            <Text style={styles.sheetTitle}>{analyticsCopy.categoryPieCreateSheetTitle}</Text>
            <Text style={styles.description}>
              {fetchProposedCategories
                ? analyticsCopy.categoryPieCreateSheetDescription
                : analyticsCopy.categoryPieCreateSheetDescriptionManual}
            </Text>

            {fetchProposedCategories && visible && topLoading && !topCategoriesData ? (
              <View style={styles.topLoadRow}>
                <ActivityIndicator size="small" color={Colors.secondary} />
                <Text style={styles.topLoadText}>{analyticsCopy.categoryPieCreateLoadingSuggestions}</Text>
              </View>
            ) : null}
            {fetchProposedCategories && topError ? (
              <Text style={styles.warnText}>{analyticsCopy.categoryPieCreateSuggestionsError}</Text>
            ) : null}

            <Text style={styles.subheading}>{analyticsCopy.categoryPieCreateProposedLabel}</Text>
            <View style={styles.chipWrap}>
              {selectedSlugs.length === 0 ? (
                <Text style={styles.emptyHint}>{analyticsCopy.categoryPieCreateEmptyCategoriesHint}</Text>
              ) : (
                selectedSlugs.map((slug) => (
                  <View key={slug} style={styles.chip}>
                    <Text style={styles.chipLabel} numberOfLines={1}>
                      {formatCategoryLabel(slug)}
                    </Text>
                    <Pressable
                      onPress={() => removeSlug(slug)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={analyticsCopy.categoryPieCreateRemoveA11y}
                    >
                      <MaterialCommunityIcons name="close" size={20} color={Colors.secondary} />
                    </Pressable>
                  </View>
                ))
              )}
            </View>

            <Text style={styles.subheading}>{analyticsCopy.categoryPieCreateRemainingLabel}</Text>
            <View style={styles.chipWrap}>
              {remainingSlugs.map((slug) => {
                const atMax = selectedSlugs.length >= MAX_CATEGORIES;
                return (
                  <View key={slug} style={[styles.chip, atMax && styles.chipMuted]}>
                    <Text style={[styles.chipLabel, atMax && styles.chipLabelMuted]} numberOfLines={1}>
                      {formatCategoryLabel(slug)}
                    </Text>
                    <Pressable
                      onPress={() => addSlug(slug)}
                      disabled={atMax}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={analyticsCopy.categoryPieCreateAddA11y}
                    >
                      <MaterialCommunityIcons
                        name="plus"
                        size={22}
                        color={atMax ? Colors.textSecondary : Colors.secondary}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
            {selectedSlugs.length >= MAX_CATEGORIES ? (
              <Text style={styles.hintText}>{analyticsCopy.categoryPieCreateMaxCategories}</Text>
            ) : null}

            <Text style={styles.label}>{analyticsCopy.categoryPieCreateNameLabel}</Text>
            <TextInput
              style={[styles.input, nameShowError && styles.inputError]}
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (nameShowError) setNameShowError(false);
              }}
              placeholder={analyticsCopy.categoryPieCreateNamePlaceholder}
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="sentences"
              autoCorrect
              editable={!isPending}
              accessibilityLabel={analyticsCopy.categoryPieCreateNameLabel}
            />
            {nameShowError ? (
              <Text style={styles.fieldError}>{analyticsCopy.categoryPieCreateNameRequired}</Text>
            ) : null}
            {submitError ? <Text style={styles.fieldError}>{submitError}</Text> : null}

            <Pressable
              style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel={analyticsCopy.categoryPieCreateSubmit}
            >
              <Text style={styles.submitButtonLabel}>{analyticsCopy.categoryPieCreateSubmit}</Text>
            </Pressable>
          </ScrollView>
          {isPending ? (
            <View style={styles.loadingOverlay} pointerEvents="auto">
              <ActivityIndicator size="large" color={Colors.secondary} />
            </View>
          ) : null}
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    flexDirection: "column",
    overflow: "hidden",
  },
  formScroll: {
    flex: 1,
    flexShrink: 1,
  },
  formScrollContent: {
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  handlePressable: {
    alignSelf: "center",
    paddingVertical: Spacing.sm,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inputBorder,
    opacity: 0.35,
  },
  sheetTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  description: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  subheading: {
    ...Typography.bodySmall,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    maxWidth: "100%",
    paddingVertical: Spacing.xs,
    paddingLeft: Spacing.sm,
    paddingRight: Spacing.xs,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    backgroundColor: Colors.inputBackground,
  },
  chipMuted: {
    opacity: 0.65,
  },
  chipLabel: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    fontWeight: "600",
    flexShrink: 1,
    maxWidth: 220,
  },
  chipLabelMuted: {
    color: Colors.textSecondary,
  },
  emptyHint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    fontStyle: "italic",
  },
  topLoadRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  topLoadText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  warnText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  hintText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  label: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  input: {
    ...Typography.body,
    color: Colors.textPrimary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.inputBackground,
  },
  inputError: {
    borderColor: Colors.secondary,
  },
  fieldError: {
    ...Typography.bodySmall,
    color: Colors.secondary,
    marginTop: Spacing.xs,
  },
  submitButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    alignItems: "center",
    marginTop: Spacing.md,
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(254, 252, 245, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
  },
});
