"use client";

import { useRef, useState } from "react";
import HistoryPanel from "./HistoryPanel";

export default function Header() {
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

            <span className="hidden text-sm text-muted sm:block">
              New project
            </span>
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