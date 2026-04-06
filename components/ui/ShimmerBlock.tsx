import { useEffect, useRef } from "react";
import { Animated, DimensionValue, StyleProp, StyleSheet, ViewStyle } from "react-native";

type ShimmerBlockProps = {
  width: DimensionValue;
  height: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function ShimmerBlock({ width, height, color = "rgba(0,0,0,0.08)", style }: ShimmerBlockProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, backgroundColor: color, opacity },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: 4,
  },
});
