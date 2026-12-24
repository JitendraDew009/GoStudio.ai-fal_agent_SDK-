"use client";

import { useEffect } from "react";
import { usePreview } from "@/context/PreviewContext";
import ProjectName from "../studio/ProjectName";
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
  const {
    autosave: { save, label, error: saveError },
    edit,
    travel,
    canUndo,
    canRedo,
  } = usePreview();
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        e.defaultPrevented ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable]"))
      )
        return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      e.preventDefault();
      travel(k === "y" || e.shiftKey ? "redo" : "undo");
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [travel]);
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
    if (!(await save())) return;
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
          {title ? (
            <span className="text-lg">
              <Wordmark compact />
            </span>
          ) : (
            <Icon name="menu" size={20} />
          )}
        </button>
        {!title ? (
          <div className="text-lg lg:hidden">
            <Wordmark />
          </div>
        ) : (
          <div className="min-w-0 sm:flex sm:items-center sm:gap-4">
            <div className="min-w-0 text-sm font-semibold sm:text-xl">
              <ProjectName
                title={title}
                onRename={(title) => edit({ title })}
              />
            </div>
            <button
              type="button"
              aria-live="polite"
              title="Save this project and its images"
              onClick={() => void save(true)}
              className={
                "block whitespace-nowrap text-xs font-medium sm:rounded-full sm:border sm:px-3 sm:py-1 sm:text-sm " +
                (label === "Saved"
                  ? "text-primary border-primary/25 sm:bg-primary/10"
                  : label === "Retry save"
                    ? "text-danger border-danger/40 sm:bg-danger/10"
                    : label === "Unsaved"
                      ? "text-foreground border-border sm:bg-surface"
                      : "text-muted border-border")
              }
            >
              {label === "Saved" ? "✓ " : label === "Unsaved" ? "● " : ""}
              {label}
            </button>
            {saveError && (
              <span
                role="alert"
                title={saveError}
                className="max-w-40 truncate text-xs text-danger"
              >
                Save failed. Retry.
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {title &&
          (["undo", "redo"] as const).map((action) => (
            <button
              key={action}
              title={
                action === "undo" ? "Undo (Ctrl+Z)" : "Redo (Ctrl+Shift+Z)"
              }
              aria-label={action === "undo" ? "Undo" : "Redo"}
              disabled={action === "undo" ? !canUndo : !canRedo}
              className="grid size-8 place-items-center rounded-lg hover:bg-surface-hover disabled:opacity-35 sm:size-9"
              onClick={() => travel(action)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={action === "redo" ? "-scale-x-100" : ""}
                aria-hidden="true"
              >
                <path d="M9 4 3 10l6 6M3 10h11a6 6 0 0 1 6 6v3" />
              </svg>
            </button>
          ))}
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
