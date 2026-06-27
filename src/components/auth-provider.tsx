"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";
import { getAccessToken } from "@/lib/client-api";
import type { UserRole } from "@/lib/types";

type AuthContextValue = {
  isConfigured: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshRole: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(() => hasSupabaseConfig);
  const [userProfile, setUserProfile] = useState({
    userId: "",
    email: "",
    fullName: "",
    role: "customer" as UserRole,
  });

  const syncRoleFromApi = async () => {
    const token = await getAccessToken();
    if (!token) {
      setUserProfile((current) => ({
        ...current,
        role: "customer",
      }));
      return;
    }

    const response = await fetch("/api/auth/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      setUserProfile((current) => ({
        ...current,
        role: "customer",
      }));
      return;
    }

    const payload = (await response.json()) as {
      user: {
        role: UserRole;
      };
    };

    setUserProfile((current) => ({
      ...current,
      role: payload.user.role,
    }));
  };

  useEffect(() => {
    if (!hasSupabaseConfig || !supabase) {
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUserProfile({
        userId: data.session?.user.id ?? "",
        email: data.session?.user.email ?? "",
        fullName: data.session?.user.user_metadata?.full_name ?? "",
        role: "customer",
      });
      void syncRoleFromApi();
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserProfile({
        userId: session?.user.id ?? "",
        email: session?.user.email ?? "",
        fullName: session?.user.user_metadata?.full_name ?? "",
        role: "customer",
      });
      void syncRoleFromApi();
      setIsLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(inputEmail: string, password: string) {
    if (!hasSupabaseConfig || !supabase) {
      throw new Error("Login is not configured.");
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: inputEmail,
      password,
    });

    if (error) {
      throw error;
    }
  }

  async function signUp(inputFullName: string, inputEmail: string, password: string) {
    if (!hasSupabaseConfig || !supabase) {
      throw new Error("Login is not configured.");
    }

    const { error } = await supabase.auth.signUp({
      email: inputEmail,
      password,
      options: {
        data: {
          full_name: inputFullName,
        },
      },
    });

    if (error) {
      throw error;
    }
  }

  async function signInWithGoogle() {
    if (!hasSupabaseConfig || !supabase) {
      throw new Error("Login is not configured.");
    }

    const origin = typeof window !== "undefined" ? window.location.origin : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: origin ? `${origin}/login` : undefined,
      },
    });

    if (error) {
      throw error;
    }
  }

  async function signOut() {
    if (!hasSupabaseConfig || !supabase) return;
    await supabase.auth.signOut();
  }

  const value = useMemo(
    () => ({
      isConfigured: hasSupabaseConfig,
      isAuthenticated: Boolean(userProfile.email),
      isLoading,
      userId: userProfile.userId,
      email: userProfile.email,
      fullName: userProfile.fullName,
      role: userProfile.role,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      refreshRole: syncRoleFromApi,
    }),
    [
      isLoading,
      userProfile.email,
      userProfile.fullName,
      userProfile.role,
      userProfile.userId,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
