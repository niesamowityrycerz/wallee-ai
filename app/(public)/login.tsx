import { router } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { loginSchema, type LoginFormValues } from "@/lib/schemas/login";
import { loginCopy } from "@/constants/copy";
import {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
} from "@/constants/theme";
import { useAuth } from "@/lib/providers/AuthProvider";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof LoginFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrors({});
    setSubmitError(null);
    const result = loginSchema.safeParse({
      email: email.trim(),
      password,
    });
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof LoginFormValues, string>> = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path[0] as keyof LoginFormValues;
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }
    setSubmitting(true);
    try {
      await signIn({
        email: result.data.email,
        password: result.data.password,
      });
      router.replace("/");
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Log in failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = () => {
    router.push("/(public)/sign-up");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>{loginCopy.title}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>{loginCopy.emailLabel}</Text>
            <TextInput
              style={[styles.input, errors.email ? styles.inputError : null]}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
              }}
              placeholder={loginCopy.emailPlaceholder}
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel={loginCopy.emailLabel}
            />
            {errors.email ? (
              <Text style={styles.errorText}>{errors.email}</Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{loginCopy.passwordLabel}</Text>
            <TextInput
              style={[styles.input, errors.password ? styles.inputError : null]}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
              }}
              placeholder={loginCopy.passwordPlaceholder}
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              textContentType="password"
              accessibilityLabel={loginCopy.passwordLabel}
            />
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : null}
          </View>

          <Text style={styles.forgotPassword}>{loginCopy.forgotPassword}</Text>

          {submitError ? (
            <Text style={[styles.errorText, styles.submitError]}>{submitError}</Text>
          ) : null}
          <Pressable
            style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel={loginCopy.logInButton}
            accessibilityState={{ busy: submitting }}
          >
            {submitting ? (
              <ActivityIndicator color={Colors.textInverse} />
            ) : (
              <Text style={styles.primaryButtonText}>{loginCopy.logInButton}</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={handleSignUp}
            accessibilityRole="button"
            accessibilityLabel={loginCopy.signUpButton}
          >
            <Text style={styles.secondaryButtonText}>{loginCopy.signUpButton}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
  },
  title: {
    ...Typography.heading1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xxl,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  input: {
    ...Typography.body,
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: BorderRadius.input,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.bodySmall,
    color: Colors.error,
    marginTop: Spacing.sm,
  },
  submitError: {
    marginBottom: Spacing.sm,
  },
  forgotPassword: {
    ...Typography.body,
    color: Colors.textPrimary,
    textDecorationLine: "underline",
    marginBottom: Spacing.xl,
  },
  primaryButton: {
    backgroundColor: Colors.black,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  primaryButtonText: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  secondaryButton: {
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.black,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    ...Typography.buttonLabel,
    color: Colors.textPrimary,
  },
});
