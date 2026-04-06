import { useEffect, useRef } from "react";
import { Text, StyleSheet, Animated, Pressable } from "react-native";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";

const SLIDE_DURATION = 250;
const AUTO_DISMISS_MS = 3000;

type SnackbarVariant = "default" | "error";

type SnackbarProps = {
  message: string;
  visible: boolean;
  onDismiss: () => void;
  variant?: SnackbarVariant;
};

export function Snackbar({ message, visible, onDismiss, variant = "default" }: SnackbarProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (!visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: SLIDE_DURATION, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 20, duration: SLIDE_DURATION, useNativeDriver: true }),
      ]).start();
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: SLIDE_DURATION, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: SLIDE_DURATION, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [visible, opacity, translateY, onDismiss]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { opacity, transform: [{ translateY }] }]}>
      <Pressable style={[styles.content, variant === "error" && styles.contentError]} onPress={onDismiss}>
        <Text style={styles.message}>{message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 100,
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 999,
  },
  content: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
  },
  contentError: {
    backgroundColor: Colors.error,
  },
  message: {
    ...Typography.body,
    color: Colors.textInverse,
    textAlign: "center",
  },
});
