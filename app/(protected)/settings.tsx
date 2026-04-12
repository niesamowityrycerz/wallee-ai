import { Snackbar } from "@/components/ui/Snackbar";
import { dashboardCopy, settingsScreenCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { usePatchUserSettings } from "@/hooks/usePatchUserSettings";
import { fetchUserSetting, toDashboardCurrency } from "@/lib/api/userSetting";
import { queryKeys } from "@/lib/api/queryKeys";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DASHBOARD_CURRENCIES,
  type DashboardCurrency,
} from "@/lib/transactions/transactionsListFilters";

function headerOptions() {
  return {
    headerShown: true,
    title: settingsScreenCopy.title,
    headerTintColor: Colors.textPrimary,
    headerStyle: { backgroundColor: Colors.primary },
    headerShadowVisible: false,
    headerBackTitleVisible: false,
  } as const;
}

function currencyLabel(currency: DashboardCurrency): string {
  switch (currency) {
    case "PLN":
      return dashboardCopy.currencyPln;
    case "USD":
      return dashboardCopy.currencyUsd;
    case "EUR":
      return dashboardCopy.currencyEur;
    case "GBP":
      return dashboardCopy.currencyGbp;
  }
}

export default function SettingsScreen() {
  const { user } = useAuth();
  const userId = user?.id;
  const [patchErrorVisible, setPatchErrorVisible] = useState(false);

  const settingsQuery = useQuery({
    queryKey: queryKeys.userSettings.detail(userId ?? 0),
    queryFn: () => fetchUserSetting(userId!),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });

  const patchSettings = usePatchUserSettings(userId);

  const dismissPatchError = useCallback(() => setPatchErrorVisible(false), []);

  const handleCurrencyPress = useCallback(
    (currency: DashboardCurrency) => {
      if (userId == null) return;
      const current = toDashboardCurrency(settingsQuery.data?.currency ?? "PLN");
      if (current === currency) return;
      void patchSettings.mutateAsync({ currency }).catch(() => {
        setPatchErrorVisible(true);
      });
    },
    [userId, settingsQuery.data?.currency, patchSettings]
  );

  const handleVatToggle = useCallback(
    (value: boolean) => {
      if (userId == null) return;
      void patchSettings.mutateAsync({ show_vat_details: value }).catch(() => {
        setPatchErrorVisible(true);
      });
    },
    [userId, patchSettings]
  );

  const showVat = settingsQuery.data?.show_vat_details ?? false;
  const activeCurrency = toDashboardCurrency(settingsQuery.data?.currency ?? "PLN");

  return (
    <>
      <Stack.Screen options={headerOptions()} />
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        {settingsQuery.isPending && !settingsQuery.data ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={Colors.secondary} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionLabel}>{settingsScreenCopy.defaultCurrencyLabel}</Text>
            <Text style={styles.sectionDescription}>{settingsScreenCopy.defaultCurrencyHint}</Text>
            <View style={styles.group}>
              <View style={styles.currencyRow} accessibilityRole="radiogroup">
                {DASHBOARD_CURRENCIES.map((c) => {
                  const isActive = activeCurrency === c;
                  return (
                    <Pressable
                      key={c}
                      style={[styles.chip, isActive ? styles.chipActive : styles.chipInactive]}
                      onPress={() => handleCurrencyPress(c)}
                      disabled={patchSettings.isPending}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={currencyLabel(c)}
                    >
                      <Text
                        style={[styles.chipLabel, isActive ? styles.chipLabelActive : styles.chipLabelInactive]}
                      >
                        {currencyLabel(c)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.vatToggleRow}>
              <View style={styles.vatToggleTextColumn}>
                <Text style={styles.vatToggleTitle}>{settingsScreenCopy.showVatDetailsLabel}</Text>
                <Text style={styles.vatToggleHint}>{settingsScreenCopy.showVatDetailsHint}</Text>
              </View>
              <Switch
                value={showVat}
                onValueChange={handleVatToggle}
                disabled={patchSettings.isPending || typeof userId !== "number"}
                trackColor={{ false: Colors.textSecondary, true: Colors.secondary }}
                thumbColor={Colors.primary}
              />
            </View>
          </ScrollView>
        )}
        <Snackbar
          message={settingsScreenCopy.patchError}
          visible={patchErrorVisible}
          onDismiss={dismissPatchError}
          variant="error"
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  sectionLabel: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  sectionDescription: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  group: {
    //borderWidth: StyleSheet.hairlineWidth,
    //borderColor: Colors.textSecondary,
    //borderRadius: BorderRadius.card,
    //overflow: "hidden",
    marginBottom: Spacing.xl,
    //padding: Spacing.md,
  },
  currencyRow: {
    flexDirection: "row",
    width: "100%",
    gap: Spacing.sm,
  },
  chip: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.button,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  chipInactive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.black,
  },
  chipLabel: {
    ...Typography.body,
    textAlign: "center",
  },
  chipLabelActive: {
    color: Colors.textInverse,
  },
  chipLabelInactive: {
    color: Colors.textPrimary,
  },
  vatToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  vatToggleTextColumn: {
    flex: 1,
    minWidth: 0,
  },
  vatToggleTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  vatToggleHint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
});
