import { getAuthBaseUrl } from "@/lib/auth/config";
import { getStoredTokens, setStoredTokens, type StoredTokens } from "@/lib/auth/storage";
import type { User } from "@/lib/auth/types";

export interface SignUpParams {
  email: string;
  password: string;
  confirmation_password: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignUpResult {
  user: User;
  tokens: StoredTokens;
}

function getHeader(response: Response, name: string): string | null {
  const value = response.headers.get(name) ?? response.headers.get(name.toLowerCase());
  return value;
}

function extractTokensFromResponse(response: Response): StoredTokens | null {
  const accessToken = getHeader(response, "access-token");
  const client = getHeader(response, "client");
  const uid = getHeader(response, "uid");
  if (accessToken && client && uid) {
    return { accessToken, client, uid };
  }
  return null;
}

export async function signUp(params: SignUpParams): Promise<SignUpResult> {
  const baseUrl = getAuthBaseUrl();
  const url = `${baseUrl}/auth`;

  if (__DEV__) {
    console.log("[Auth] SignUp request to:", url);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: params.email.trim(),
        password: params.password,
        confirmation_password: params.confirmation_password,
      }),
    });
  } catch (networkError) {
    if (__DEV__) {
      console.warn("[Auth] SignUp network error:", networkError);
    }
    throw new Error(
      "Could not reach the server. On a device or Android emulator, use your computer's IP (e.g. EXPO_PUBLIC_API_URL=http://192.168.x.x:3000)."
    );
  }

  if (!response.ok) {
    let message = `Sign up failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.errors && Array.isArray(body.errors)) {
        message = body.errors.join(", ");
      } else if (typeof body?.error === "string") {
        message = body.error;
      }
    } catch {
      // ignore parse errors
    }
    if (__DEV__) {
      console.warn("[Auth] SignUp failed:", message);
    }
    throw new Error(message);
  }

  const json = await response.json();

  if (json?.status !== "success" || !json?.data) {
    throw new Error("Invalid sign up response");
  }

  const tokens = extractTokensFromResponse(response);
  if (!tokens) {
    throw new Error("Auth headers missing in response");
  }

  await setStoredTokens(tokens);

  return {
    user: json.data as User,
    tokens,
  };
}

export async function validateSession(): Promise<{ user: User; tokens: StoredTokens } | null> {
  const tokens = await getStoredTokens();
  if (!tokens) return null;

  const baseUrl = getAuthBaseUrl();
  const response = await fetch(`${baseUrl}/auth/validate_token`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "access-token": tokens.accessToken,
      client: tokens.client,
      uid: tokens.uid,
    },
  });

  if (!response.ok) return null;

  const json = await response.json();
  if (json?.data == null) return null;

  const rotated = extractTokensFromResponse(response);
  if (rotated) {
    await setStoredTokens(rotated);
  }

  return { user: json.data as User, tokens: rotated ?? tokens };
}

export interface SignInResult {
  user: User;
  tokens: StoredTokens;
}

export async function signIn(params: SignInParams): Promise<SignInResult> {
  const baseUrl = getAuthBaseUrl();
  const url = `${baseUrl}/auth/sign_in`;

  if (__DEV__) {
    console.log("[Auth] SignIn request to:", url);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: params.email.trim(),
        password: params.password,
      }),
    });
  } catch (networkError) {
    if (__DEV__) {
      console.log("url: ", url);
      console.warn("[Auth] SignIn network error:", networkError);
    }
    throw new Error(
      "Could not reach the server. On a device or Android emulator, use your computer's IP (e.g. EXPO_PUBLIC_API_URL=http://192.168.x.x:3000)."
    );
  }

  if (!response.ok) {
    let message = "Log in failed";
    try {
      const body = await response.json();
      if (body?.errors && Array.isArray(body.errors)) {
        message = body.errors.join(", ");
      } else if (typeof body?.error === "string") {
        message = body.error;
      }
    } catch {
      // ignore parse errors
    }
    if (__DEV__) {
      console.warn("[Auth] SignIn failed:", message);
    }
    throw new Error(message);
  }

  const json = await response.json();

  if (!json?.data) {
    throw new Error("Invalid sign in response");
  }

  const tokens = extractTokensFromResponse(response);
  if (!tokens) {
    throw new Error("Auth headers missing in response");
  }

  await setStoredTokens(tokens);

  return {
    user: json.data as User,
    tokens,
  };
}
