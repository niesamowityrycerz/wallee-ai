import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { clearStoredTokens } from "@/lib/auth/storage";
import {
  signIn as signInApi,
  signUp as signUpApi,
  validateSession,
  type SignInParams,
  type SignUpParams,
} from "@/lib/auth/api";
import type { User } from "@/lib/auth/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  signIn: (params: SignInParams) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    try {
      const result = await validateSession();
      setUser(result?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const signIn = useCallback(async (params: SignInParams) => {
    const { user: newUser } = await signInApi(params);
    setUser(newUser);
  }, []);

  const signUp = useCallback(async (params: SignUpParams) => {
    const { user: newUser } = await signUpApi(params);
    setUser(newUser);
  }, []);

  const signOut = useCallback(async () => {
    try {
      // Optional: call backend DELETE /auth/sign_out if needed
    } finally {
      await clearStoredTokens();
      setUser(null);
    }
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    signIn,
    signUp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx == null) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
