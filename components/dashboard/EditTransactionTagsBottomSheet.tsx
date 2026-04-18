import { Snackbar } from "@/components/ui/Snackbar";
import { analyticsCopy, editTransactionCopy, transactionDetailCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useCreateTransactionTag } from "@/hooks/useCreateTransactionTag";
import { useTags } from "@/hooks/useTags";
import { buildTransactionTagDeltas, useUpdateTransactionTags } from "@/hooks/useUpdateTransactionTags";
import type { AccountTag, TransactionTag } from "@/lib/api/types";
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

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.65);
const CREATE_SHEET_MIN_HEIGHT_WHEN_KEYBOARD = 200;

type SheetMode = "list" | "create";

function sortTagsByName(tags: TransactionTag[]): TransactionTag[] {
  return [...tags].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

function sortAccountTagsByName(tags: AccountTag[]): AccountTag[] {
  return [...tags].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

function accountTagToApplied(tag: AccountTag): TransactionTag {
  return {
    id: tag.id,
    name: tag.name,
    created_by: tag.created_by,
    created_at: tag.created_at,
    updated_at: tag.updated_at,
    source: "user",
  };
}

type EditTransactionTagsBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  userId: number;
  transactionId: number | string;
  initialTags: TransactionTag[];
  onSaveSuccess: () => void;
  onSaveError: () => void;
};

export function EditTransactionTagsBottomSheet({
  visible,
  onClose,
  userId,
  transactionId,
  initialTags,
  onSaveSuccess,
  onSaveError,
}: EditTransactionTagsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(visible);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const prevVisibleRef = useRef(false);
  const [applied, setApplied] = useState<TransactionTag[]>([]);
  const initialSnapshotRef = useRef<TransactionTag[]>([]);
  const [sheetMode, setSheetMode] = useState<SheetMode>("list");
  const [createName, setCreateName] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [createTagErrorVisible, setCreateTagErrorVisible] = useState(false);

  const tagsQuery = useTags(visible ? userId : undefined);
  const updateTags = useUpdateTransactionTags();
  const createTransactionTag = useCreateTransactionTag();

  const isSavingTags = updateTags.isPending;
  const isCreatingTag = createTransactionTag.isPending;
  const anyMutationPending = isSavingTags || isCreatingTag;

  const createSheetHeight = useMemo(() => {
    if (keyboardHeight === 0) return SHEET_HEIGHT;
    const available = windowHeight - keyboardHeight - insets.top - 8;
    return Math.min(SHEET_HEIGHT, Math.max(available, CREATE_SHEET_MIN_HEIGHT_WHEN_KEYBOARD));
  }, [keyboardHeight, windowHeight, insets.top]);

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
        setKeyboardHeight(0);
        updateTags.reset();
        createTransactionTag.reset();
      }
    });
  }, [sheetTranslateY, visible, updateTags, createTransactionTag]);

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

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      const snapshot = (initialTags ?? []).map((t) => ({ ...t }));
      initialSnapshotRef.current = snapshot;
      setApplied(sortTagsByName(snapshot));
      setSheetMode("list");
      setCreateName("");
      createTransactionTag.reset();
    }
    prevVisibleRef.current = visible;
  }, [visible, initialTags, createTransactionTag]);

  const handleCloseSheet = useCallback(() => {
    if (anyMutationPending) return;
    Keyboard.dismiss();
    onClose();
  }, [anyMutationPending, onClose]);

  const backToTagList = useCallback(() => {
    if (isCreatingTag) return;
    Keyboard.dismiss();
    setSheetMode("list");
    setCreateName("");
    createTransactionTag.reset();
  }, [createTransactionTag, isCreatingTag]);

  const handleBackdropPress = useCallback(() => {
    if (anyMutationPending) return;
    if (sheetMode === "create") {
      backToTagList();
      return;
    }
    handleCloseSheet();
  }, [anyMutationPending, backToTagList, handleCloseSheet, sheetMode]);

  const handleAndroidBack = useCallback(() => {
    if (anyMutationPending) return;
    if (sheetMode === "create") {
      backToTagList();
      return;
    }
    handleCloseSheet();
  }, [anyMutationPending, backToTagList, handleCloseSheet, sheetMode]);

  const { add_tag_ids, remove_tag_ids } = buildTransactionTagDeltas(initialSnapshotRef.current, applied);
  const hasChanges = add_tag_ids.length > 0 || remove_tag_ids.length > 0;

  const handleSave = useCallback(() => {
    if (!hasChanges || isSavingTags) return;

    updateTags.mutate(
      { userId, transactionId, add_tag_ids, remove_tag_ids },
      {
        onSuccess: () => {
          onSaveSuccess();
          onClose();
        },
        onError: () => {
          onSaveError();
        },
      }
    );
  }, [
    add_tag_ids,
    hasChanges,
    isSavingTags,
    onClose,
    onSaveError,
    onSaveSuccess,
    remove_tag_ids,
    transactionId,
    updateTags,
    userId,
  ]);

  const appliedIds = new Set(applied.map((t) => t.id));
  const allAccountTags = tagsQuery.data?.tags ?? [];
  const available = sortAccountTagsByName(allAccountTags.filter((t) => !appliedIds.has(t.id)));

  const removeApplied = useCallback((tag: TransactionTag) => {
    setApplied((prev) => sortTagsByName(prev.filter((t) => t.id !== tag.id)));
  }, []);

  const addAvailable = useCallback((tag: AccountTag) => {
    setApplied((prev) => sortTagsByName([...prev, accountTagToApplied(tag)]));
  }, []);

  const trimmedCreateName = createName.trim();
  const canSubmitCreate = trimmedCreateName.length > 0 && !isCreatingTag;

  const handleCreateTagSubmit = useCallback(() => {
    if (!canSubmitCreate) return;
    Keyboard.dismiss();
    createTransactionTag.mutate(
      { userId, transactionId, name: trimmedCreateName },
      {
        onSuccess: (transaction) => {
          const tags = transaction.tags ?? [];
          const snapshot = tags.map((t) => ({ ...t }));
          initialSnapshotRef.current = snapshot;
          setApplied(sortTagsByName(snapshot));
          setCreateName("");
          setSheetMode("list");
        },
        onError: () => {
          setCreateTagErrorVisible(true);
        },
      }
    );
  }, [canSubmitCreate, createTransactionTag, transactionId, trimmedCreateName, userId]);

  if (!isMounted) return null;

  const sheetAnimatedHeight = sheetMode === "create" ? createSheetHeight : SHEET_HEIGHT;

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={handleAndroidBack}>
      <View style={styles.modalWrap} pointerEvents="box-none">
      <View
        style={[
          styles.modalRoot,
          sheetMode === "create" && keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null,
        ]}
      >
        <Pressable
          style={styles.backdrop}
          onPress={handleBackdropPress}
          disabled={anyMutationPending}
          accessibilityRole="button"
          accessibilityState={{ disabled: anyMutationPending }}
        />
        <Animated.View
          style={[
            styles.bottomSheet,
            { height: sheetAnimatedHeight, transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
          <Pressable
            onPress={handleCloseSheet}
            disabled={anyMutationPending}
            hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
            style={styles.handlePressable}
            accessibilityRole="button"
            accessibilityLabel={editTransactionCopy.closeSheetAccessibilityLabel}
            accessibilityState={{ disabled: anyMutationPending }}
          >
            <View style={styles.handle} />
          </Pressable>

          {sheetMode === "list" ? (
            <View style={styles.titleRow}>
              <Text style={styles.title}>{transactionDetailCopy.tagsSheetTitle}</Text>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  setCreateName("");
                  setSheetMode("create");
                }}
                disabled={anyMutationPending || tagsQuery.isLoading || tagsQuery.isError}
                style={({ pressed }) => [styles.addTagPill, pressed && styles.addTagPillPressed]}
                accessibilityRole="button"
                accessibilityLabel={transactionDetailCopy.tagsSheetAddTagAccessibilityLabel}
              >
                <Text style={styles.addTagPillLabel}>{transactionDetailCopy.tagsSheetAddTagButton}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.createHeaderRow}>
              <Pressable
                onPress={backToTagList}
                disabled={isCreatingTag}
                hitSlop={12}
                style={({ pressed }) => [styles.createBackButton, pressed && styles.createBackButtonPressed]}
                accessibilityRole="button"
                accessibilityLabel={transactionDetailCopy.tagsSheetBackFromCreateAccessibilityLabel}
              >
                <MaterialCommunityIcons name="chevron-left" size={28} color={Colors.textPrimary} />
              </Pressable>
              <Text style={styles.createSheetTitle}>{analyticsCopy.createTagSheetTitle}</Text>
            </View>
          )}

          <View style={styles.sheetBody}>
            {sheetMode === "list" ? (
              <>
                {tagsQuery.isLoading ? (
                  <View style={styles.centeredBlock}>
                    <ActivityIndicator size="large" color={Colors.secondary} />
                  </View>
                ) : tagsQuery.isError ? (
                  <View style={styles.centeredBlock}>
                    <Text style={styles.errorText}>{transactionDetailCopy.tagsSheetLoadError}</Text>
                  </View>
                ) : (
                  <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={[
                      styles.scrollContent,
                      { paddingBottom: Spacing.xxl + insets.bottom },
                    ]}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                    showsVerticalScrollIndicator={false}
                  >
                    <Text style={styles.sectionHeading}>{transactionDetailCopy.tagsSheetAppliedSection}</Text>
                    {applied.length === 0 ? (
                      <Text style={styles.emptySectionText}>{transactionDetailCopy.tagsSheetNoApplied}</Text>
                    ) : (
                      <View style={styles.chipFlow}>
                        {applied.map((tag) => (
                          <TagEditorChip
                            key={tag.id}
                            tag={tag}
                            variant="remove"
                            onRemove={() => removeApplied(tag)}
                          />
                        ))}
                      </View>
                    )}

                    <Text style={[styles.sectionHeading, styles.sectionHeadingSpaced]}>
                      {transactionDetailCopy.tagsSheetAvailableSection}
                    </Text>
                    {available.length === 0 ? (
                      <Text style={styles.emptySectionText}>{transactionDetailCopy.tagsSheetAllApplied}</Text>
                    ) : (
                      <View style={styles.chipFlow}>
                        {available.map((tag) => (
                          <TagEditorChip
                            key={tag.id}
                            tag={accountTagToApplied(tag)}
                            variant="add"
                            onAdd={() => addAvailable(tag)}
                          />
                        ))}
                      </View>
                    )}

                    <View style={styles.footer}>
                      <Pressable
                        style={[
                          styles.submitButton,
                          (!hasChanges || isSavingTags) && styles.submitButtonDisabled,
                        ]}
                        onPress={handleSave}
                        disabled={!hasChanges || isSavingTags}
                        accessibilityRole="button"
                      >
                        <Text style={styles.submitButtonLabel}>
                          {transactionDetailCopy.tagsSheetSaveButton}
                        </Text>
                      </Pressable>
                    </View>
                  </ScrollView>
                )}

                {isSavingTags ? (
                  <View style={styles.savingOverlay} pointerEvents="auto">
                    <ActivityIndicator size="large" color={Colors.secondary} />
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <ScrollView
                  style={styles.scroll}
                  contentContainerStyle={[
                    styles.createFormScrollContent,
                    { paddingBottom: Spacing.xxl + insets.bottom },
                  ]}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={styles.createFieldLabel}>{analyticsCopy.createTagNameLabel}</Text>
                  <TextInput
                    style={styles.createInput}
                    value={createName}
                    onChangeText={setCreateName}
                    placeholder={analyticsCopy.createTagNamePlaceholder}
                    placeholderTextColor={Colors.textSecondary}
                    autoCapitalize="sentences"
                    autoCorrect
                    editable={!isCreatingTag}
                    accessibilityLabel={analyticsCopy.createTagNameLabel}
                  />
                  <Pressable
                    style={[
                      styles.createSubmitButton,
                      !canSubmitCreate && styles.createSubmitButtonDisabled,
                    ]}
                    onPress={handleCreateTagSubmit}
                    disabled={!canSubmitCreate}
                    accessibilityRole="button"
                    accessibilityLabel={analyticsCopy.createTagSubmit}
                  >
                    <Text style={styles.createSubmitButtonLabel}>{analyticsCopy.createTagSubmit}</Text>
                  </Pressable>
                </ScrollView>

                {isCreatingTag ? (
                  <View style={styles.createLoadingOverlay} pointerEvents="auto">
                    <ActivityIndicator size="large" color={Colors.secondary} />
                  </View>
                ) : null}
              </>
            )}
          </View>
        </Animated.View>
      </View>
      <Snackbar
        message={analyticsCopy.createTagError}
        visible={createTagErrorVisible}
        onDismiss={() => setCreateTagErrorVisible(false)}
        variant="error"
      />
      </View>
    </Modal>
  );
}

/** Chip matching the transaction detail tile: pill + corner source badge; whole chip is tappable for add/remove. */
function TagEditorChip({
  tag,
  variant,
  onRemove,
  onAdd,
}: {
  tag: TransactionTag;
  variant: "remove" | "add" | "none";
  onRemove?: () => void;
  onAdd?: () => void;
}) {
  const showSourceBadge = tag.source === "llm" || tag.source === "user";
  const showTrailingAction = variant === "remove" || variant === "add";

  const chipAccessibilityLabel =
    tag.source === "llm"
      ? `${tag.name}, ${transactionDetailCopy.tagLlmAccessibilitySuffix}`
      : variant === "add"
        ? `${tag.name}. ${transactionDetailCopy.tagsAddToTransactionAccessibilityLabel}`
        : variant === "remove"
          ? `${tag.name}. ${transactionDetailCopy.tagsRemoveAccessibilityLabel}`
          : `${tag.name}, ${transactionDetailCopy.tagUserAccessibilitySuffix}`;

  const pillExtraStyle =
    showSourceBadge && showTrailingAction
      ? styles.chipPillWithSourceBadgeAndAction
      : showSourceBadge
        ? styles.chipPillWithSourceBadge
        : showTrailingAction
          ? styles.chipPillWithTrailingOnly
          : null;

  const pill = (
    <View
      style={[
        styles.chipPill,
        pillExtraStyle,
        showTrailingAction && styles.chipPillTightActionGap,
      ]}
    >
      <Text style={styles.chipPillLabel} numberOfLines={1}>
        {tag.name}
      </Text>
      {variant === "remove" ? (
        <MaterialCommunityIcons name="close" size={16} color={Colors.textPrimary} />
      ) : variant === "add" ? (
        <MaterialCommunityIcons name="plus" size={16} color={Colors.textPrimary} />
      ) : null}
    </View>
  );

  return (
    <View style={styles.chipOuterWrap}>
      {variant === "remove" && onRemove ? (
        <Pressable
          onPress={onRemove}
          style={({ pressed }) => [pressed && styles.chipPressablePressed]}
          accessibilityRole="button"
          accessibilityLabel={chipAccessibilityLabel}
        >
          {pill}
        </Pressable>
      ) : variant === "add" && onAdd ? (
        <Pressable
          onPress={onAdd}
          style={({ pressed }) => [pressed && styles.chipPressablePressed]}
          accessibilityRole="button"
          accessibilityLabel={chipAccessibilityLabel}
        >
          {pill}
        </Pressable>
      ) : (
        <View accessibilityRole="text" accessibilityLabel={chipAccessibilityLabel}>
          {pill}
        </View>
      )}
      {tag.source === "llm" ? (
        <View
          style={styles.transactionTagSourceBadge}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons name="robot-outline" size={11} color={Colors.textInverse} />
        </View>
      ) : tag.source === "user" ? (
        <View
          style={styles.transactionTagSourceBadge}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <MaterialCommunityIcons name="account-outline" size={11} color={Colors.textInverse} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  modalWrap: {
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  bottomSheet: {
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
  addTagPill: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  addTagPillPressed: {
    opacity: 0.88,
  },
  addTagPillLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  createHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  createBackButton: {
    marginLeft: -Spacing.xs,
    padding: Spacing.xs,
    minWidth: 40,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  createBackButtonPressed: {
    opacity: 0.65,
  },
  createSheetTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    flex: 1,
  },
  createFormScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 0,
    paddingBottom: Spacing.xs,
  },
  createFieldLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  createInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.inputBackground,
    marginBottom: Spacing.lg,
  },
  createSubmitButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  createSubmitButtonDisabled: {
    opacity: 0.4,
  },
  createSubmitButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  createLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(254, 252, 245, 0.72)",
    justifyContent: "center",
    alignItems: "center",
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
  },
  sheetBody: {
    flex: 1,
    minHeight: 0,
    position: "relative",
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: 0,
  },
  centeredBlock: {
    flex: 1,
    minHeight: 200,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  errorText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  sectionHeading: {
    ...Typography.heading3,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  sectionHeadingSpaced: {
    marginTop: Spacing.xl,
  },
  emptySectionText: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  chipFlow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  chipOuterWrap: {
    position: "relative",
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  chipPill: {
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
    maxWidth: "100%",
  },
  chipPillWithSourceBadge: {
    paddingRight: Spacing.lg,
  },
  /** Slightly more than badge-only: room for corner badge without a large gap before +/−. */
  chipPillWithSourceBadgeAndAction: {
    paddingRight: Spacing.md,
  },
  chipPillTightActionGap: {
    gap: 2,
  },
  chipPillWithTrailingOnly: {
    paddingRight: Spacing.sm,
  },
  chipPillLabel: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    fontWeight: "600",
    flexShrink: 1,
    minWidth: 0,
  },
  chipPressablePressed: {
    opacity: 0.85,
  },
  transactionTagSourceBadge: {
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
  footer: {
    marginHorizontal: -Spacing.lg,
    marginTop: Spacing.xl,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.inputBorder,
    ...Platform.select({
      ios: { paddingBottom: Spacing.sm },
      default: {},
    }),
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
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
});
