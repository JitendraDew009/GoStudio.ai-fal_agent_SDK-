"use client";
import { useState, useEffect, useRef, type RefObject } from "react";
import { getDatabase } from "@/lib/database";
import { getAllConversations } from "@/lib/conversationService";
import {
  getHiddenLibraryTileIds,
  hideLibraryTile,
} from "@/lib/libraryVisibility";
import { prepareReference } from "./prepareReference";
import Icon from "../ui/Icon";

type Photo = { id: string; file: File; title: string; upload?: boolean };
type Props = {
  onUse: (file: File) => void;
  onAttach?: (file: File) => void;
  onClose: () => void;
  dragRef: RefObject<File | null>;
};

function Tile({
  photo,
  onUse,
  onAttach,
  dragRef,
  onRemove,
}: Omit<Props, "onClose"> & { photo: Photo; onRemove: () => void }) {
  const { file, title, upload } = photo;
  const img = useRef<HTMLImageElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    img.current!.src = url;
    link.current!.href = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <button
        type="button"
        className="group relative block w-full cursor-grab bg-black/5 active:cursor-grabbing"
        draggable={!!onAttach}
        onDragStart={(e) => {
          dragRef.current = file;
          e.dataTransfer.setData("application/x-studio-photo", photo.id);
          e.dataTransfer.effectAllowed = "copy";
        }}
        onDragEnd={() => {
          dragRef.current = null;
        }}
        aria-label={"Use " + title + " as product photo"}
        onClick={() => onUse(file)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={img}
          alt={title}
          draggable={false}
          className="aspect-[5/4] w-full object-contain"
        />
        <span className="absolute bottom-2 right-2 rounded-lg bg-black/75 px-2 py-1 text-xs text-white group-hover:bg-primary group-hover:text-background">
          Use photo
        </span>
      </button>
      <div className="border-t border-border p-3">
        <p title={title} className="truncate text-sm font-medium">
          {title}
        </p>
        <div className="mt-2 flex items-center gap-1">
          {onAttach && (
            <button
              type="button"
              aria-label={"Attach " + title}
              className="flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-2 text-sm font-semibold text-primary hover:bg-primary/20"
              onClick={() => onAttach(file)}
            >
              <Icon name="plus" size={15} />
              Attach
            </button>
          )}
          <a
            ref={link}
            download={file.name}
            aria-label={"Download " + title}
            className="ml-auto rounded-lg p-2 text-muted hover:bg-surface-hover"
          >
            <Icon name="download" size={17} />
          </a>
          <button
            type="button"
            aria-label={(upload ? "Remove " : "Remove from Library: ") + title}
            onClick={() => setConfirm(!confirm)}
            className="rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
        {confirm && (
          <div className="mt-2 rounded-lg border border-border bg-background p-3 text-sm">
            <p>
              {upload
                ? "Remove this uploaded photo from your Library?"
                : "Remove this tile from your Library? This does not delete the project, generated version, or Supabase asset."}
            </p>
            <div className="mt-2 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  setConfirm(false);
                }}
                className="font-medium text-danger"
              >
                {upload ? "Remove" : "Remove from Library"}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function PhotoLibrary({ onClose, ...props }: Props) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      const hidden = getHiddenLibraryTileIds(window.localStorage);
      const db = await getDatabase();
      try {
        const uploads = await db.getAll("photos");
        const items: Photo[] = uploads
          .sort((a, b) => b.createdAt - a.createdAt)
          .map(({ id, file }) => ({
            id,
            file,
            title: file.name,
            upload: true,
          }));
        for (const project of await getAllConversations()) {
          if (!project.productImage.type.startsWith("image/")) continue;
          items.push({
            id: project.id,
            title: project.title + " · Original",
            file: project.productImage,
          });
          let version = 0;
          for (const media of project.generatedMedia ?? []) {
            if (media.type !== "image" || !media.blob) continue;
            version++;
            const file = new File(
              [media.blob],
              media.fileName ||
                "version-" +
                  version +
                  "." +
                  (media.blob.type.split("/")[1] || "png"),
              { type: media.blob.type },
            );
            items.push({
              id: project.id + media.id,
              file,
              title: project.title + " · V" + version,
            });
          }
        }
        if (active) setPhotos(items.filter((item) => !hidden.has(item.id)));
      } finally {
        db.close();
      }
    }
    load()
      .catch(() => setError("Could not open your photo library."))
      .finally(() => setBusy(false));
    return () => {
      active = false;
    };
  }, []);
  async function upload(files: File[]) {
    if (!files.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const additions: Photo[] = [];
      for (const source of files) {
        const file = await prepareReference(source, 4_000_000);
        additions.push({
          id: crypto.randomUUID(),
          file,
          title: file.name,
          upload: true,
        });
      }
      const db = await getDatabase();
      try {
        const tx = db.transaction("photos", "readwrite");
        await Promise.all([
          ...additions.map(({ id, file }) =>
            tx.store.add({ id, file, createdAt: Date.now() }),
          ),
          tx.done,
        ]);
        setPhotos((old) => [...additions, ...old]);
      } finally {
        db.close();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your photos.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(photo: Photo) {
    try {
      if (photo.upload) {
        const db = await getDatabase();
        try {
          await db.delete("photos", photo.id);
        } finally {
          db.close();
        }
      } else {
        hideLibraryTile(photo.id, window.localStorage);
      }
      setPhotos((items) => items.filter((item) => item.id !== photo.id));
    } catch {
      setError("Unable to remove the photo.");
    }
  }
  return (
    <section
      className="mx-auto max-w-6xl p-4 pb-20 sm:p-6"
      aria-label="Photo library"
    >
      <div className="flex items-center gap-2">
        <h2 className="mr-auto text-xl font-semibold sm:text-2xl">Library</h2>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-background focus-within:ring-2">
          <Icon name="upload" size={17} />
          Upload photos
          <input
            aria-label="Upload library photos"
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            multiple
            disabled={busy}
            onChange={(e) => {
              void upload(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </label>
        <button
          aria-label="Close library"
          onClick={onClose}
          className="rounded-xl border border-border p-2"
        >
          <Icon name="plus" className="rotate-45" />
        </button>
      </div>
      <p className="my-4 text-sm leading-6 text-muted">
        {props.onAttach ? (
          <>
            <span className="hidden lg:inline">
              Drag a photo into your prompt or choose Attach.{" "}
            </span>
            <span className="lg:hidden">Tap Attach to add a reference. </span>
            Choose <strong>Use photo</strong> to start a new project.
          </>
        ) : (
          "Select a photo to start a new project. Uploads stay in this browser."
        )}
      </p>
      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      )}
      {busy && <p role="status">Preparing photos…</p>}
      {!busy && !photos.length && (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">
          Upload a photo or logo to use it in your projects.
        </p>
      )}
      {["Uploads", "Project photos"].map((group, index) => {
        const items = photos.filter((photo) =>
          index === 0 ? photo.upload : !photo.upload,
        );
        return (
          items.length > 0 && (
            <div key={group} className="mt-5">
              <h3 className="mb-3 font-semibold">
                {group}{" "}
                <span className="ml-1 text-sm font-normal text-muted">
                  {items.length}
                </span>
              </h3>
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))]">
                {items.map((photo) => (
                  <Tile
                    key={photo.id}
                    photo={photo}
                    {...props}
                    onRemove={() => void remove(photo)}
                  />
                ))}
              </div>
            </div>
          )
        );
      })}
    </section>
  );
}
