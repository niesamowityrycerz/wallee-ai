import { Snackbar } from "@/components/ui/Snackbar";
import { CreateCategoryPieConfigBottomSheet } from "./CreateCategoryPieConfigBottomSheet";
import { EditCategoryPieConfigBottomSheet } from "./EditCategoryPieConfigBottomSheet";
import { SpendingCategoryPieChart } from "./SpendingCategoryPieChart";
import { analyticsCopy, dashboardCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useCategoryPieConfigs } from "@/hooks/useCategoryPieConfigs";
import { useDeleteCategoryPieConfig } from "@/hooks/useDeleteCategoryPieConfig";
import { queryKeys } from "@/lib/api/queryKeys";
import type { CategoryPieConfig, TransactionsListFilters } from "@/lib/api/types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";

const ICON_SIZE = 22;

type SnackbarState = { message: string; variant: "default" | "error" } | null;

type SpendingByCategoriesSectionProps = {
  userId: number;
  listFilters: TransactionsListFilters;
};

export function SpendingByCategoriesSection({ userId, listFilters }: SpendingByCategoriesSectionProps) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useCategoryPieConfigs(userId);
  const configs = data?.category_pie_configs ?? [];
  const deleteMutation = useDeleteCategoryPieConfig();

  const sortedConfigs = useMemo(
    () => [...configs].sort((a, b) => a.name.localeCompare(b.name)),
    [configs]
  );

  const [activeConfigId, setActiveConfigId] = useState<number | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingConfigId, setEditingConfigId] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>(null);

  const editingConfig = useMemo(
    () => (editingConfigId != null ? configs.find((c) => c.id === editingConfigId) ?? null : null),
    [configs, editingConfigId]
  );

  useEffect(() => {
    if (configs.length === 0) {
      setActiveConfigId(null);
      return;
    }
    if (activeConfigId != null && configs.some((c) => c.id === activeConfigId)) {
      return;
    }
    setActiveConfigId(configs[0].id);
  }, [configs, activeConfigId]);

  useEffect(() => {
    if (editingConfigId != null && !configs.some((c) => c.id === editingConfigId)) {
      setEditOpen(false);
      setEditingConfigId(null);
    }
  }, [configs, editingConfigId]);

  const invalidateCategoryAnalytics = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions.categoryPieConfigs(userId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions.spendingByCategoryPrefix(userId) });
  }, [queryClient, userId]);

  const handleCreated = useCallback(
    (config: CategoryPieConfig) => {
      invalidateCategoryAnalytics();
      setActiveConfigId(config.id);
    },
    [invalidateCategoryAnalytics]
  );

  const handleUpdated = useCallback(
    (config: CategoryPieConfig) => {
      invalidateCategoryAnalytics();
      setActiveConfigId(config.id);
      setSnackbar({ message: analyticsCopy.categoryPieEditSuccess, variant: "default" });
    },
    [invalidateCategoryAnalytics]
  );

  const showSnackbar = useCallback((message: string, variant: "default" | "error" = "default") => {
    setSnackbar({ message, variant });
  }, []);

  const dismissSnackbar = useCallback(() => {
    setSnackbar(null);
  }, []);

  const onPressAdd = useCallback(() => {
    if (configs.length >= 3) {
      showSnackbar(analyticsCopy.categoryPieMaxChartsSnackbar);
      return;
    }
    setCreateVisible(true);
  }, [configs.length, showSnackbar]);

  const openCreateFirst = useCallback(() => {
    setCreateVisible(true);
  }, []);

  const openEdit = useCallback((id: number) => {
    setEditingConfigId(id);
    setEditOpen(true);
  }, []);

  const closeEdit = useCallback(() => {
    setEditOpen(false);
    setEditingConfigId(null);
  }, []);

  const confirmDelete = useCallback(
    (config: CategoryPieConfig) => {
      Alert.alert(
        analyticsCopy.deleteCategoryPieConfirmTitle,
        analyticsCopy.deleteCategoryPieConfirmMessage,
        [
          { text: analyticsCopy.deleteCategoryPieCancel, style: "cancel" },
          {
            text: analyticsCopy.deleteCategoryPieConfirm,
            style: "destructive",
            onPress: () => {
              deleteMutation.mutate(
                { userId, configId: config.id },
                {
                  onSuccess: () => {
                    invalidateCategoryAnalytics();
                    if (activeConfigId === config.id) {
                      const remaining = configs.filter((c) => c.id !== config.id);
                      setActiveConfigId(remaining[0]?.id ?? null);
                    }
                    showSnackbar(analyticsCopy.deleteCategoryPieSuccess);
                  },
                  onError: () => {
                    showSnackbar(analyticsCopy.deleteCategoryPieError, "error");
                  },
                }
              );
            },
          },
        ]
      );
    },
    [activeConfigId, configs, deleteMutation, invalidateCategoryAnalytics, showSnackbar, userId]
  );

  const canAddMore = configs.length < 3;

  return (
    <View style={styles.wrapper}>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{analyticsCopy.categoryPieSectionTitle}</Text>
        {configs.length > 0 ? (
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              !canAddMore && styles.addButtonAtLimit,
              pressed && canAddMore && styles.addButtonPressed,
            ]}
            onPress={onPressAdd}
            accessibilityRole="button"
            accessibilityLabel={analyticsCopy.categoryPieAddButtonAccessibilityLabel}
          >
            <Text style={styles.addButtonLabel}>{dashboardCopy.addTransactionShort}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.hint}>{analyticsCopy.categoryPiePeriodHint}</Text>

      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={Colors.secondary} />
        </View>
      ) : null}

      {isError ? (
        <View style={styles.card}>
          <Text style={styles.message}>{analyticsCopy.categoryPieLoadError}</Text>
        </View>
      ) : null}

      {!isLoading && !isError && configs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Pressable
            style={({ pressed }) => [styles.createFirstButton, pressed && styles.createFirstButtonPressed]}
            onPress={openCreateFirst}
            accessibilityRole="button"
            accessibilityLabel={analyticsCopy.categoryPieCreateFirstChart}
          >
            <Text style={styles.createFirstButtonLabel}>{analyticsCopy.categoryPieCreateFirstChart}</Text>
          </Pressable>
        </View>
      ) : null}

      {!isLoading && !isError && sortedConfigs.length > 0 ? (
        <View style={styles.configList}>
          {sortedConfigs.map((c) => {
            const isSelectedForPie = c.id === activeConfigId;
            const iconOnInverted = isSelectedForPie ? Colors.textInverse : Colors.secondary;
            const eyeColor = isSelectedForPie ? Colors.textInverse : Colors.textSecondary;
            return (
              <View
                key={c.id}
                style={[styles.configRow, isSelectedForPie && styles.configRowSelected]}
              >
                <Text
                  style={[styles.configName, isSelectedForPie && styles.configNameSelected]}
                  numberOfLines={2}
                >
                  {c.name}
                </Text>
                <View style={styles.configActions}>
                  <Pressable
                    onPress={() => setActiveConfigId(c.id)}
                    style={({ pressed }) => [
                      styles.iconButton,
                      pressed && (isSelectedForPie ? styles.iconButtonPressedInverted : styles.iconButtonPressed),
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={analyticsCopy.categoryPieEyeAccessibilityLabel}
                    accessibilityState={{ selected: isSelectedForPie }}
                  >
                    <MaterialCommunityIcons
                      name={isSelectedForPie ? "eye" : "eye-outline"}
                      size={ICON_SIZE}
                      color={eyeColor}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => openEdit(c.id)}
                    style={({ pressed }) => [
                      styles.iconButton,
                      pressed && (isSelectedForPie ? styles.iconButtonPressedInverted : styles.iconButtonPressed),
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={analyticsCopy.categoryPieEditIconAccessibilityLabel}
                  >
                    <MaterialCommunityIcons name="pencil-outline" size={ICON_SIZE} color={iconOnInverted} />
                  </Pressable>
                  <Pressable
                    onPress={() => confirmDelete(c)}
                    style={({ pressed }) => [
                      styles.iconButton,
                      pressed && (isSelectedForPie ? styles.iconButtonPressedInverted : styles.iconButtonPressed),
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={analyticsCopy.categoryPieDeleteIconAccessibilityLabel}
                    disabled={deleteMutation.isPending}
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={ICON_SIZE} color={iconOnInverted} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {!isLoading && !isError && configs.length > 0 && activeConfigId != null ? (
        <SpendingCategoryPieChart
          userId={userId}
          listFilters={listFilters}
          categoryPieConfigId={activeConfigId}
        />
      ) : null}

      <CreateCategoryPieConfigBottomSheet
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        userId={userId}
        fetchProposedCategories={configs.length === 0}
        onCreated={handleCreated}
      />

      <EditCategoryPieConfigBottomSheet
        visible={editOpen && editingConfig != null}
        onClose={closeEdit}
        userId={userId}
        config={editingConfig}
        onUpdated={handleUpdated}
      />

      <Snackbar
        message={snackbar?.message ?? ""}
        visible={snackbar != null}
        onDismiss={dismissSnackbar}
        variant={snackbar?.variant ?? "default"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flexWrap: "nowrap",
  },
  sectionTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
  addButton: {
    flexShrink: 0,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    minWidth: 70,
    alignItems: "center",
  },
  addButtonAtLimit: {
    opacity: 0.45,
  },
  addButtonPressed: {
    opacity: 0.88,
  },
  addButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  hint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  loadingCard: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    paddingVertical: Spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  emptyCard: {
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  createFirstButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  createFirstButtonPressed: {
    opacity: 0.9,
  },
  createFirstButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  configList: {
    gap: Spacing.sm,
  },
  configRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.inputBackground,
    borderRadius: BorderRadius.button,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.secondary,
  },
  configRowSelected: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.primary,
  },
  configName: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: "600",
    flex: 1,
    minWidth: 0,
  },
  configNameSelected: {
    color: Colors.textInverse,
  },
  configActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    flexShrink: 0,
  },
  iconButton: {
    padding: Spacing.xs,
  },
  iconButtonPressed: {
    opacity: 0.75,
  },
  iconButtonPressedInverted: {
    opacity: 0.85,
  },
});
