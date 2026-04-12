import { transactionDetailCopy } from "@/constants/copy";
import { Colors, Spacing } from "@/constants/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Image, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MAX_SCALE = 5;
const MIN_SCALE = 1;
const TAP_CLOSE_MAX_SCALE = 1.05;

type ZoomableImageLightboxProps = {
  visible: boolean;
  uri: string | null;
  onClose: () => void;
};

export function ZoomableImageLightbox({ visible, uri, onClose }: ZoomableImageLightboxProps) {
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(MIN_SCALE);
  const savedScale = useSharedValue(MIN_SCALE);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  useEffect(() => {
    if (!visible || uri == null) {
      scale.value = MIN_SCALE;
      savedScale.value = MIN_SCALE;
      translateX.value = 0;
      translateY.value = 0;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
    }
  }, [visible, uri]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }, { scale: scale.value }],
  }));

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.min(Math.max(next, MIN_SCALE), MAX_SCALE);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value < MIN_SCALE) {
        scale.value = withSpring(MIN_SCALE);
        savedScale.value = MIN_SCALE;
      } else if (scale.value > MAX_SCALE) {
        scale.value = withSpring(MAX_SCALE);
        savedScale.value = MAX_SCALE;
      }
      if (scale.value <= TAP_CLOSE_MAX_SCALE) {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const panGesture = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .activeOffsetY([-16, 16])
    .onUpdate((e) => {
      if (scale.value <= MIN_SCALE) {
        return;
      }
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const tapToCloseGesture = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd(() => {
      if (scale.value <= TAP_CLOSE_MAX_SCALE) {
        runOnJS(onClose)();
      }
    });

  const zoomGestures = Gesture.Simultaneous(pinchGesture, panGesture);
  const composed = Gesture.Simultaneous(zoomGestures, tapToCloseGesture);

  return (
    <Modal visible={visible && uri != null} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {uri ? (
        <GestureHandlerRootView style={styles.root}>
          <View style={styles.inner}>
            <GestureDetector gesture={composed}>
              <Animated.View style={[styles.imageWrap, animatedStyle]}>
                <Image
                  source={{ uri }}
                  style={styles.image}
                  resizeMode="contain"
                  accessibilityLabel={transactionDetailCopy.receiptLightboxImageAccessibilityLabel}
                />
              </Animated.View>
            </GestureDetector>
            <Pressable
              onPress={onClose}
              style={[styles.closeButton, { top: insets.top + Spacing.sm }]}
              accessibilityRole="button"
              accessibilityLabel={transactionDetailCopy.closeReceiptLightboxAccessibilityLabel}
              hitSlop={12}
            >
              <MaterialCommunityIcons name="close" size={28} color={Colors.textInverse} />
            </Pressable>
          </View>
        </GestureHandlerRootView>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
  },
  inner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  imageWrap: {
    width: "100%",
    height: "80%",
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  closeButton: {
    position: "absolute",
    right: Spacing.md,
    zIndex: 2,
    padding: Spacing.xs,
    ...Platform.select({
      ios: {
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.4,
        shadowRadius: 2,
      },
      android: { elevation: 4 },
    }),
  },
});
