import { useMutation, useQueryClient } from "@tanstack/react-query";
import { patchUserSetting } from "@/lib/api/userSetting";
import { queryKeys } from "@/lib/api/queryKeys";
import type { PatchUserSettingBody, UserSetting } from "@/lib/api/types";

export function usePatchUserSettings(userId: number | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: PatchUserSettingBody): Promise<UserSetting> => {
      if (userId == null) {
        throw new Error("Missing user");
      }
      return patchUserSetting(userId, body);
    },
    onSuccess: (data) => {
      if (userId != null) {
        queryClient.setQueryData(queryKeys.userSettings.detail(userId), data);
      }
    },
  });
}
