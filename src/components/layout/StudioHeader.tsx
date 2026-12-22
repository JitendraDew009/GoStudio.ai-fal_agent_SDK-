"use client";

import Appearance from "./Appearance";
import Wordmark from "../ui/Wordmark";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";

function subscribeProfile(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

type StudioHeaderProps = {
  title: string;
  onOpenProjects: () => void;
};

export default function StudioHeader({
  title,
  onOpenProjects,
}: StudioHeaderProps) {
  const router = useRouter();
  const name = useSyncExternalStore(
    subscribeProfile,
    () => localStorage.getItem("studio-name"),
    () => null,
  );
  const initials =
    name
      ?.split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "JD";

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
        {!title ? (
          <div className="text-lg lg:hidden">
            <Wordmark />
          </div>
        ) : (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold sm:text-xl">{title}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <Appearance />
        <button
          type="button"
          onClick={logout}
          className="flex h-10 items-center gap-2 rounded-xl px-2 text-muted transition hover:bg-surface-hover hover:text-foreground sm:px-3"
          aria-label="Logout"
        >
          <span className="bg-indigo-600 text-white flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold">
            {initials}
          </span>
          <Icon name="logout" size={16} className="hidden sm:block" />
        </button>
      </div>
    </header>
  );
}
