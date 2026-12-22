"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password }),
      });

      const data = await response.json().catch(() => null);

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
    <main className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)]">
      <section className="relative hidden overflow-hidden border-r border-border lg:block">
        <div className="absolute inset-0 primary-gradient opacity-[0.08]" />
        <div className="absolute inset-0 studio-canvas-grid" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <div className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl text-background">
              <Icon name="sparkles" size={20} />
            </div>
            <span className="text-lg font-semibold">Product Studio</span>
          </div>

          <div className="mb-10 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              AI creative workspace
            </p>
            <h1 className="mt-4 text-5xl font-semibold leading-[1.05] tracking-[-0.04em] xl:text-6xl">
              Create the next
              <span className="block primary-gradient bg-clip-text text-transparent">
                product campaign.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-muted">
              Upload, refine and compare premium product visuals in one focused creative studio.
            </p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md"
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl text-background">
              <Icon name="sparkles" size={20} />
            </div>
            <span className="font-semibold">Product Studio</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-muted">
            Continue to your creative workspace.
          </p>

          <label className="mt-8 block text-sm font-medium" htmlFor="login-id">
            Demo login ID
          </label>
          <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10">
            <Icon name="studio" size={18} className="text-muted" />
            <input
              id="login-id"
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
              autoComplete="username"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </div>

          <label className="mt-5 block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10">
            <Icon name="settings" size={18} className="text-muted" />
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-6 h-12 w-full rounded-xl bg-primary text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:opacity-50"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
