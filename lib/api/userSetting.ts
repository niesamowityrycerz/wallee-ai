import { apiClient } from "@/lib/api/client";
import type { PatchUserSettingBody, UserSetting } from "@/lib/api/types";
import {
  DASHBOARD_CURRENCIES,
  type DashboardCurrency,
} from "@/lib/transactions/transactionsListFilters";

/** Coerce API currency to a supported dashboard currency; invalid values become PLN. */
export function toDashboardCurrency(raw: string): DashboardCurrency {
  return (DASHBOARD_CURRENCIES as readonly string[]).includes(raw)
    ? (raw as DashboardCurrency)
    : "PLN";
}

export async function fetchUserSetting(userId: number): Promise<UserSetting> {
  return apiClient.get<UserSetting>(`/api/v1/users/${userId}/user_setting`);
}

export async function patchUserSetting(
  userId: number,
  body: PatchUserSettingBody
): Promise<UserSetting> {
  return apiClient.patch<UserSetting>(
    `/api/v1/users/${userId}/user_setting`,
    body as Record<string, unknown>
  );
}
