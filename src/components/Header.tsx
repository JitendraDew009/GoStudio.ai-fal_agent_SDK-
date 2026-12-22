"use client";
import { useProject } from "@/context/ProjectContext";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HistoryPanel from "./HistoryPanel";

export default function Header() {
    const { selectedFile, clearProject } = useProject();
    const router = useRouter();

    function handleNewProject() {
    if (!selectedFile) return;

    const confirmed = window.confirm(
        "Start a new project? Unsaved changes will be lost. Saved projects will remain in History."
    );

    if (!confirmed) return;

    clearProject();
    }

    async function handleLogout() {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    }
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  function openHistory() {
    setIsHistoryOpen(true);
    dialogRef.current?.showModal();
  }

  function closeHistory() {
    dialogRef.current?.close();
  }

  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-xl text-white"
            >
              ◈
            </div>

            <span className="text-lg font-semibold tracking-tight">
              Product Studio
            </span>
          </div>

          {/* Header actions */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={openHistory}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:border-primary hover:text-primary"
            >
              History
            </button>

            <button
                type="button"
                onClick={handleNewProject}
                disabled={!selectedFile}
                aria-label="New project"
                className="shrink-0 text-sm font-medium text-primary transition hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                + New<span className="hidden sm:inline"> project</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="text-sm font-medium text-muted transition hover:text-red-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* History modal */}
      <dialog
        ref={dialogRef}
        onClose={() => setIsHistoryOpen(false)}
        aria-labelledby="history-title"
        className="m-auto max-h-[85vh] w-[92%] max-w-xl overflow-y-auto rounded-3xl bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="p-6 sm:p-8">
          {/* Modal heading */}
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2
                id="history-title"
                className="text-2xl font-semibold tracking-tight"
              >
                Saved projects
              </h2>

              <p className="mt-2 text-sm text-muted">
                Your creative projects on this browser.
              </p>
            </div>

            <button
              type="button"
              onClick={closeHistory}
              aria-label="Close history"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-xl transition hover:bg-gray-200"
            >
              ×
            </button>
          </div>

          {isHistoryOpen && <HistoryPanel />}
        </div>
      </dialog>
    </>
  );
}