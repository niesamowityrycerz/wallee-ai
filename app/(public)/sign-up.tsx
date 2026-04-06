import { router, usePathname } from "expo-router";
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
import { signUpSchema, type SignUpFormValues } from "@/lib/schemas/sign-up";
import { signUpCopy } from "@/constants/copy";
import {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
} from "@/constants/theme";
import { useAuth } from "@/lib/providers/AuthProvider";

export default function SignUpScreen() {
  const pathname = usePathname();
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newsletter, setNewsletter] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<keyof SignUpFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrors({});
    setSubmitError(null);
    const result = signUpSchema.safeParse({
      email: email.trim(),
      password,
      newsletter,
    });
    if (!result.success) {
      if (__DEV__) {
        console.log("[SignUp] Validation failed:", result.error.issues);
      }
      const fieldErrors: Partial<Record<keyof SignUpFormValues, string>> = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path[0] as keyof SignUpFormValues;
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }
    setSubmitting(true);
    try {
      await signUp({
        email: result.data.email,
        password: result.data.password,
        confirmation_password: result.data.password,
      });
      if (pathname !== "/") {
        router.replace("/(protected)/dashboard");
      }
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Sign up failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogIn = () => {
    router.push("/(public)/login");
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
          <Text style={styles.title}>{signUpCopy.title}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>{signUpCopy.emailLabel}</Text>
            <TextInput
              style={[styles.input, errors.email ? styles.inputError : null]}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
              }}
              placeholder={signUpCopy.emailPlaceholder}
              placeholderTextColor={Colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel={signUpCopy.emailLabel}
            />
            {errors.email ? (
              <Text style={styles.errorText}>{errors.email}</Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{signUpCopy.passwordLabel}</Text>
            <TextInput
              style={[styles.input, errors.password ? styles.inputError : null]}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
              }}
              placeholder={signUpCopy.passwordPlaceholder}
              placeholderTextColor={Colors.textSecondary}
              secureTextEntry
              textContentType="newPassword"
              accessibilityLabel={signUpCopy.passwordLabel}
            />
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : null}
          </View>

          <Pressable
            style={styles.checkboxRow}
            onPress={() => setNewsletter((v) => !v)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: newsletter }}
            accessibilityLabel={signUpCopy.newsletterLabel}
          >
            <View style={[styles.checkbox, newsletter && styles.checkboxChecked]}>
              {newsletter ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={styles.checkboxLabel}>{signUpCopy.newsletterLabel}</Text>
          </Pressable>

          {submitError ? (
            <Text style={[styles.errorText, styles.submitError]}>{submitError}</Text>
          ) : null}
          <Pressable
            style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel={signUpCopy.signUpButton}
            accessibilityState={{ busy: submitting }}
          >
            {submitting ? (
              <ActivityIndicator color={Colors.textInverse} />
            ) : (
              <Text style={styles.primaryButtonText}>{signUpCopy.signUpButton}</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={handleLogIn}
            accessibilityRole="button"
            accessibilityLabel={signUpCopy.logInButton}
          >
            <Text style={styles.secondaryButtonText}>{signUpCopy.logInButton}</Text>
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
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: Colors.black,
    borderRadius: 4,
    marginRight: Spacing.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: Colors.black,
  },
  checkmark: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: "700",
  },
  checkboxLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
    flex: 1,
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
