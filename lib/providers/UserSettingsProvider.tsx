import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Snackbar } from "@/components/ui/Snackbar";
import { userSettingsCopy } from "@/constants/copy";
import { fetchUserSetting, toDashboardCurrency } from "@/lib/api/userSetting";
import { queryKeys } from "@/lib/api/queryKeys";
import type { DashboardCurrency } from "@/lib/transactions/transactionsListFilters";
import { useAuth } from "@/lib/providers/AuthProvider";

const DEFAULT_SHOW_VAT_DETAILS = false;

type UserSettingsContextValue = {
  currency: DashboardCurrency;
  showVatDetails: boolean;
};

const UserSettingsContext = createContext<UserSettingsContextValue | null>(null);

export function UserSettingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [fetchErrorVisible, setFetchErrorVisible] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.userSettings.detail(userId ?? 0),
    queryFn: () => fetchUserSetting(userId!),
    enabled: typeof userId === "number",
    staleTime: Number.POSITIVE_INFINITY,
  });

  useEffect(() => {
    if (query.isError && typeof userId === "number") {
      setFetchErrorVisible(true);
    }
  }, [query.isError, userId]);

  const value = useMemo((): UserSettingsContextValue => {
    if (typeof userId !== "number") {
      return {
        currency: "PLN",
        showVatDetails: DEFAULT_SHOW_VAT_DETAILS,
      };
    }

    if (!query.data) {
      return {
        currency: "PLN",
        showVatDetails: DEFAULT_SHOW_VAT_DETAILS,
      };
    }

    return {
      currency: toDashboardCurrency(query.data.currency),
      showVatDetails: query.data.show_vat_details,
    };
  }, [userId, query.data]);

  const dismissFetchError = () => setFetchErrorVisible(false);

  return (
    <UserSettingsContext.Provider value={value}>
      {children}
      <Snackbar
        message={userSettingsCopy.fetchFailedUsingDefaults}
        visible={fetchErrorVisible}
        onDismiss={dismissFetchError}
        variant="error"
      />
    </UserSettingsContext.Provider>
  );
}

export function useUserSettings(): UserSettingsContextValue {
  const ctx = useContext(UserSettingsContext);
  if (ctx == null) {
    throw new Error("useUserSettings must be used within UserSettingsProvider");
  }
  return ctx;
}
