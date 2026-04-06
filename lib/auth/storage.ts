import * as SecureStore from "expo-secure-store";

const KEY_ACCESS_TOKEN = "auth.accessToken";
const KEY_CLIENT = "auth.client";
const KEY_UID = "auth.uid";

export interface StoredTokens {
  accessToken: string;
  client: string;
  uid: string;
}

export async function getStoredTokens(): Promise<StoredTokens | null> {
  const [accessToken, client, uid] = await Promise.all([
    SecureStore.getItemAsync(KEY_ACCESS_TOKEN),
    SecureStore.getItemAsync(KEY_CLIENT),
    SecureStore.getItemAsync(KEY_UID),
  ]);
  if (accessToken && client && uid) {
    return { accessToken, client, uid };
  }
  return null;
}

export async function setStoredTokens(tokens: StoredTokens): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(KEY_ACCESS_TOKEN, tokens.accessToken),
    SecureStore.setItemAsync(KEY_CLIENT, tokens.client),
    SecureStore.setItemAsync(KEY_UID, tokens.uid),
  ]);
}

export async function clearStoredTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(KEY_ACCESS_TOKEN),
    SecureStore.deleteItemAsync(KEY_CLIENT),
    SecureStore.deleteItemAsync(KEY_UID),
  ]);
}
