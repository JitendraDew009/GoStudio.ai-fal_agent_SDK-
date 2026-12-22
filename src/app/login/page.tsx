"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!loginId.trim() || !password) {
      setError("Enter your login ID and password.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ loginId, password }),
      });

      const data =
        await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to sign in."
        );
      }

      router.replace("/");
      router.refresh();
    } catch (exception) {
      setError(
        exception instanceof Error
          ? exception.message
          : "Unable to sign in."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[minmax(420px,0.82fr)_minmax(560px,1.18fr)]">
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full max-w-md"
        >
          <a
            href="/welcome"
            className="mb-10 flex items-center gap-3"
          >
            <div className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl text-background">
              <Icon name="sparkles" size={20} />
            </div>
            <span className="text-lg font-semibold">
              Product Studio
            </span>
          </a>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Sign in to continue editing your projects.
          </p>

          <label
            className="mt-8 block text-sm font-medium"
            htmlFor="login-id"
          >
            Demo login ID
          </label>
          <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10">
            <Icon
              name="studio"
              size={18}
              className="text-muted"
            />
            <input
              id="login-id"
              value={loginId}
              onChange={(event) =>
                setLoginId(event.target.value)
              }
              autoComplete="username"
              placeholder="Enter login ID"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </div>

          <label
            className="mt-5 block text-sm font-medium"
            htmlFor="password"
          >
            Password
          </label>
          <div className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-border bg-surface px-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10">
            <Icon
              name="settings"
              size={18}
              className="text-muted"
            />
            <input
              id="password"
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="current-password"
              placeholder="Enter password"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
            <button
              type="button"
              onClick={() =>
                setShowPassword(
                  (current) => !current
                )
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-hover hover:text-foreground"
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              <Icon
                name={
                  showPassword
                    ? "eyeOff"
                    : "eye"
                }
                size={17}
              />
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Signing in..."
              : "Sign in"}
            {!isSubmitting && (
              <Icon name="back" size={17} className="rotate-180" />
            )}
          </button>
        </form>
      </section>

      <section className="relative hidden overflow-hidden border-l border-border lg:block">
        <div className="studio-canvas-grid absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_22%,rgba(32,227,178,0.12),transparent_28%),radial-gradient(circle_at_38%_82%,rgba(86,139,255,0.12),transparent_34%)]" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="ml-auto rounded-full border border-border bg-surface px-4 py-2 text-xs text-muted">
            Product concept preview
          </div>

          <div className="mb-8">
            <div className="mx-auto mb-8 w-full max-w-lg rounded-[24px] border border-border bg-surface p-4 shadow-2xl shadow-black/30">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-background">
                <div className="absolute left-[7%] top-[11%] h-[78%] w-[38%] rounded-2xl border border-border bg-surface-elevated" />
                <div className="absolute bottom-[12%] left-[19%] h-[42%] w-[14%] rounded-t-xl border border-primary/30 bg-primary/10" />
                <div className="absolute right-[7%] top-[11%] h-[78%] w-[43%] rounded-2xl border border-border bg-[radial-gradient(circle_at_50%_20%,rgba(251,191,36,0.18),transparent_24%),linear-gradient(145deg,var(--surface-elevated),var(--surface))]" />
                <div className="absolute bottom-[12%] right-[20%] h-[48%] w-[18%] rounded-t-xl border border-secondary/30 bg-secondary/10" />
                <span className="absolute left-4 top-4 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium">
                  Original
                </span>
              </div>
            </div>
            <h2 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
              From product shot
              <span className="block text-primary">
                to campaign.
              </span>
            </h2>
          </div>
        </div>
      </section>
    </main>
  );
}
