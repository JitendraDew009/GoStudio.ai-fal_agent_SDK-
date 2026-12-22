"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";

type StudioHeaderProps = {
  title: string;
  onOpenProjects: () => void;
};

export default function StudioHeader({
  title,
  onOpenProjects,
}: StudioHeaderProps) {
  const router = useRouter();
  const [theme, setTheme] =
    useState<"dark" | "light">(() =>
      typeof document !== "undefined" &&
      document.documentElement.dataset.theme === "light"
        ? "light"
        : "dark"
    );

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("product-studio-theme", next);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-4 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenProjects}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-surface-hover hover:text-foreground lg:hidden"
          aria-label="Open projects"
        >
          <Icon name="menu" size={20} />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold sm:text-[15px]">
            {title}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-success sm:block">
            Saved locally
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary/40 hover:text-foreground"
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
        </button>
        <button
          type="button"
          onClick={logout}
          className="flex h-10 items-center gap-2 rounded-xl px-2 text-muted transition hover:bg-surface-hover hover:text-foreground sm:px-3"
          aria-label="Logout"
        >
          <span className="brand-mark flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-background">
            JD
          </span>
          <Icon name="logout" size={16} className="hidden sm:block" />
        </button>
      </div>
    </header>
  );
}
