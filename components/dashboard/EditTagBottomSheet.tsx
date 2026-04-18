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
  Platform,
  ActivityIndicator,
  Keyboard,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { analyticsCopy, dashboardCopy } from "@/constants/copy";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { useUpdateTag } from "@/hooks/useUpdateTag";
import type { AccountTag } from "@/lib/api/types";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.42);
const SHEET_MIN_HEIGHT_WHEN_KEYBOARD = 200;

type EditTagBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  userId: number;
  tag: AccountTag | null;
  onUpdated: (tag: AccountTag) => void;
  onUpdateFailed: () => void;
};

export function EditTagBottomSheet({
  visible,
  onClose,
  userId,
  tag,
  onUpdated,
  onUpdateFailed,
}: EditTagBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [isMounted, setIsMounted] = useState(visible);
  /** Keeps tag during close animation after parent clears `tag`. */
  const [resolvedTag, setResolvedTag] = useState<AccountTag | null>(null);
  const activeTag = tag ?? resolvedTag;
  const [name, setName] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const updateTag = useUpdateTag();
  const isPending = updateTag.isPending;
  const trimmedName = name.trim();
  const originalTrimmed = activeTag?.name.trim() ?? "";
  const hasChanges = trimmedName !== originalTrimmed;
  const canSubmit =
    activeTag != null && trimmedName.length > 0 && hasChanges && !isPending;

  const sheetHeight = useMemo(() => {
    if (keyboardHeight === 0) return SHEET_HEIGHT;
    const available = windowHeight - keyboardHeight - insets.top - 8;
    return Math.min(SHEET_HEIGHT, Math.max(available, SHEET_MIN_HEIGHT_WHEN_KEYBOARD));
  }, [keyboardHeight, windowHeight, insets.top]);

  useEffect(() => {
    if (visible && tag) {
      setResolvedTag(tag);
      setName(tag.name);
      setIsMounted(true);
      updateTag.reset();
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    if (!visible) {
      Animated.timing(sheetTranslateY, {
        toValue: SHEET_HEIGHT,
        duration: 200,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setKeyboardHeight(0);
          setIsMounted(false);
          setName("");
          setResolvedTag(null);
          updateTag.reset();
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- updateTag.reset when sheet opens/closes; `tag` read when id changes
  }, [sheetTranslateY, visible, tag?.id]);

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

  const handleSubmit = useCallback(() => {
    if (!canSubmit || activeTag == null) return;
    Keyboard.dismiss();
    updateTag.mutate(
      { userId, tagId: activeTag.id, name: trimmedName },
      {
        onSuccess: (updated) => {
          onUpdated(updated);
          onClose();
        },
        onError: () => {
          onUpdateFailed();
        },
      }
    );
  }, [activeTag, canSubmit, updateTag, onClose, onUpdateFailed, onUpdated, trimmedName, userId]);

  if (!isMounted || activeTag == null) {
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
            <Text style={styles.sheetTitle}>{analyticsCopy.editTagSheetTitle}</Text>
            <Text style={styles.label}>{analyticsCopy.createTagNameLabel}</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={analyticsCopy.createTagNamePlaceholder}
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="sentences"
              autoCorrect
              editable={!isPending}
              accessibilityLabel={analyticsCopy.createTagNameLabel}
            />
            <Pressable
              style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel={analyticsCopy.editTagSubmit}
            >
              <Text style={styles.submitButtonLabel}>{analyticsCopy.editTagSubmit}</Text>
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
    flexGrow: 1,
    paddingBottom: Spacing.xs,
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
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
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
    marginBottom: Spacing.lg,
  },
  submitButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    alignItems: "center",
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
