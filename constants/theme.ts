/**
 * Design system tokens. Use these instead of raw hex or one-off values.
 * See react-native-ui-patterns skill for usage.
 */

export const Colors = {
  primary: "#FEFCF5",
  secondary: "#0F4C5C",
  black: "#000000",
  textPrimary: "#000000",
  textSecondary: "#6B7280",
  textInverse: "#FEFCF5",
  inputBorder: "#000000",
  inputBackground: "#FEFCF5",
  error: "#DC2626",
} as const;

export const Typography = {
  heading1: {
    fontSize: 18,
    fontWeight: "700" as const,
    lineHeight: 24,
  },
  heading2: {
    fontSize: 16,
    fontWeight: "600" as const,
    lineHeight: 22,
  },
  heading3: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 20,
  },
  body: {
    fontSize: 14,
    fontWeight: "400" as const,
    lineHeight: 20,
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 16,
  },
  buttonLabel: {
    fontSize: 12,
    fontWeight: "700" as const,
    lineHeight: 20,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const BorderRadius = {
  button: 8,
  input: 8,
  card: 12,
} as const;
