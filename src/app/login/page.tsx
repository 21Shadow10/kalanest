"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getAccessToken } from "@/lib/client-api";

export default function LoginPage() {
  const router = useRouter();
  const {
    isConfigured,
    isAuthenticated,
    isLoading,
    email,
    fullName,
    role,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    refreshRole,
  } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [inputEmail, setInputEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMessage("");
    setInfoMessage("");
    setIsSubmitting(true);

    try {
      if (mode === "signin") {
        await signIn(inputEmail, password);
        router.replace("/");
      } else {
        await signUp(name.trim(), inputEmail, password);
        setInfoMessage("Signup successful. Check your email if confirmation is required.");
      }
    } catch {
      setErrorMessage("Authentication failed. Check email/password and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onGoogleSignIn() {
    if (isSubmitting || !isConfigured) return;

    setErrorMessage("");
    setInfoMessage("");
    setIsSubmitting(true);

    try {
      await signInWithGoogle();
    } catch {
      setErrorMessage("Google sign-in failed. Verify provider setup and try again.");
      setIsSubmitting(false);
    }
  }

  async function onSignOut() {
    await signOut();
    router.refresh();
  }

  async function onSetupFirstAdmin() {
    if (isSubmitting) return;

    setErrorMessage("");
    setInfoMessage("");
    setIsSubmitting(true);

    try {
      const token = await getAccessToken();
      const response = await fetch("/api/admin/setup", {
        method: "POST",
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      });

      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setErrorMessage(payload.message ?? "Could not configure admin.");
        return;
      }

      await refreshRole();
      setInfoMessage("Admin role configured for your account.");
      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Could not configure admin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight text-slate-900">Account Login</h1>

      {!isConfigured ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
          Login requires Supabase configuration in .env.local.
        </p>
      ) : null}

      {isLoading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          Checking session...
        </p>
      ) : null}

      {isAuthenticated ? (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-700">
            Signed in as <span className="font-semibold">{fullName || email}</span>
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Role: {role}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Continue shopping
            </Link>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800"
            >
              Sign out
            </button>
            {role !== "admin" ? (
              <button
                type="button"
                onClick={onSetupFirstAdmin}
                disabled={isSubmitting}
                className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-900 disabled:cursor-not-allowed disabled:bg-amber-50"
              >
                {isSubmitting ? "Configuring..." : "Set me as first admin"}
              </button>
            ) : null}
            {role === "admin" || role === "manager" ? (
              <Link
                href="/admin"
                className="rounded-full bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-800"
              >
                Open admin
              </Link>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            Set me as first admin works only once when no admin exists yet.
          </p>
        </section>
      ) : (
        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                mode === "signin" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                mode === "signup" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Sign up
            </button>
          </div>

          {errorMessage ? (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
              {errorMessage}
            </p>
          ) : null}

          {infoMessage ? (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
              {infoMessage}
            </p>
          ) : null}

          {mode === "signup" ? (
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          ) : null}

          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            type="email"
            placeholder="Email"
            value={inputEmail}
            onChange={(event) => setInputEmail(event.target.value)}
            required
          />
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />
          <button
            type="submit"
            disabled={isSubmitting || !isConfigured}
            className="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isSubmitting ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
          </button>

          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={isSubmitting || !isConfigured}
            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 disabled:cursor-not-allowed disabled:bg-slate-100"
          >
            Continue with Google
          </button>
        </form>
      )}
    </main>
  );
}
