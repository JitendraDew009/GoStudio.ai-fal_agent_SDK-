"use client";

import { useRef, useState } from "react";
import Icon from "../ui/Icon";

type Props = {
  title: string;
  onRename: (name: string) => void | Promise<void>;
};

export default function ProjectName({ title, onRename }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(title);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      if (trimmed !== title) await onRename(trimmed);
      dialog.current?.close();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <button
        type="button"
        title={title + " — Rename project"}
        aria-label={"Rename project: " + title}
        onClick={() => {
          setName(title);
          setError(false);
          dialog.current?.showModal();
        }}
        className="group flex max-w-full min-w-0 items-center gap-1.5 rounded-md text-left hover:text-primary"
      >
        <span className="truncate">{title}</span>
        <Icon
          name="pencil"
          size={16}
          className="shrink-0 text-muted group-hover:text-primary"
        />
      </button>
      <dialog
        ref={dialog}
        aria-label="Rename project"
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
        className="m-auto w-[min(92vw,440px)] rounded-3xl border border-border bg-sidebar p-5 text-base font-normal text-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={submit}>
          <h2 className="mb-5 flex items-center gap-3 text-xl font-semibold">
            <Icon name="pencil" className="text-primary" />
            Rename project
          </h2>
          <label className="block text-sm font-medium">
            Project name
            <input
              onFocus={(event) => event.currentTarget.select()}
              required
              maxLength={80}
              value={name}
              placeholder="Enter a project name"
              onChange={(e) => {
                setName(e.target.value);
                setError(false);
              }}
              className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-3 text-base font-normal outline-none focus:border-primary"
            />
          </label>
          <p className="mt-2 text-right text-xs text-muted">{name.length}/80</p>
          {error && (
            <p role="alert" className="text-sm text-danger">
              Unable to save this name. Please try again.
            </p>
          )}
          <div className="mt-4 flex justify-end gap-3 text-sm font-semibold">
            <button
              type="button"
              disabled={saving}
              className="rounded-xl border border-border px-5 py-3 hover:bg-surface-hover"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!trimmed || saving}
              className="rounded-xl bg-primary px-5 py-3 text-background disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save name"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
