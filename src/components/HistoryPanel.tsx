"use client";

import Image from "next/image";
import MessageReferences from "./studio/MessageReferences";
import Icon from "./ui/Icon";
import { useEffect, useState } from "react";

import {
  getAllConversations,
  deleteConversation,
} from "@/lib/conversationService";

import { usePreview } from "@/context/PreviewContext";
import { useProject } from "@/context/ProjectContext";
import type { Conversation } from "@/types/conversation";

type HistoryProject = {
  conversation: Conversation;
  imageUrl: string;
  versions: { id: string; url: string }[];
};

export default function HistoryPanel({
  library = false,
  onUsePhoto,
}: {
  library?: boolean;
  onUsePhoto?: (file: File) => void;
}) {
  const { openProject, clearProject } = useProject();
  const {
    autosave: { projectId: currentId, dirty },
  } = usePreview();

  // History states
  const [projects, setProjects] = useState<HistoryProject[]>([]);

  const [selectedProject, setSelectedProject] = useState<HistoryProject | null>(
    null,
  );

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState("recent");
  const [version, setVersion] = useState("");
  const [search, setSearch] = useState("");

  // Delete states
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);

  // Load saved projects from IndexedDB
  useEffect(() => {
    let cancelled = false;

    const objectUrls: string[] = [];

    async function loadProjects() {
      try {
        const conversations = await getAllConversations();

        if (cancelled) return;

        const historyProjects = conversations.map((conversation) => {
          const imageUrl = URL.createObjectURL(conversation.productImage);

          objectUrls.push(imageUrl);

          return {
            conversation,
            imageUrl,
            versions: (conversation.generatedMedia ?? []).flatMap((media) => {
              if (media.type !== "image" || !media.blob) return [];
              const url = URL.createObjectURL(media.blob);
              objectUrls.push(url);
              return [{ id: media.id, url }];
            }),
          };
        });

        setProjects(historyProjects);
      } catch {
        if (!cancelled) {
          setError("Could not load saved projects. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadProjects();

    // Clean up image URLs
    return () => {
      cancelled = true;

      objectUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Delete saved project
  async function handleDeleteProject() {
    if (!selectedProject || isDeleting) return;

    const projectId = selectedProject.conversation.id;

    setIsDeleting(true);
    setDeleteError("");

    try {
      await deleteConversation(projectId);
      if (projectId === currentId) clearProject();

      setProjects((previous) =>
        previous.filter((project) => project.conversation.id !== projectId),
      );

      setSelectedProject(null);
      setDeleteConfirmationOpen(false);
    } catch {
      setDeleteError("Could not delete the project. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="py-12 text-center">
        <p role="status" className="text-sm text-muted">
          Loading saved projects...
        </p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      </div>
    );
  }

  // Empty history state
  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-background p-8 text-center">
        <div aria-hidden="true" className="mb-4 text-3xl text-primary">
          ◈
        </div>

        <h3 className="text-lg font-semibold">
          {library ? "No saved assets yet" : "No saved projects yet"}
        </h3>

        <p className="mt-2 text-sm leading-6 text-muted">
          {library
            ? "Save a project to access its original and versions here."
            : "Save a project to revisit your conversations and creative preferences here."}
        </p>
      </div>
    );
  }

  // Selected project details
  if (library && onUsePhoto)
    return (
      <div className="project-grid">
        {projects.flatMap(({ conversation, imageUrl, versions }) =>
          [{ url: imageUrl, id: "original" }, ...versions].map(
            ({ id, url }, index) => {
              const media = conversation.generatedMedia?.find(
                (item) => item.id === id,
              );
              const title =
                conversation.title + " · " + (index ? "V" + index : "Original");
              const fileName = index
                ? media?.fileName ||
                  "version-" +
                    index +
                    "." +
                    (media?.blob?.type.split("/")[1] || "png")
                : conversation.productImage.name;
              return (
                <div
                  key={conversation.id + id}
                  className="overflow-hidden rounded-2xl border border-border bg-surface"
                >
                  {!index &&
                  conversation.productImage.type.startsWith("video/") ? (
                    <video controls src={url} className="h-52 w-full" />
                  ) : (
                    <button
                      type="button"
                      aria-label={"Use " + title + " as product photo"}
                      disabled={dirty}
                      onClick={() => {
                        const blob = media?.blob;
                        onUsePhoto(
                          blob
                            ? new File([blob], fileName, { type: blob.type })
                            : conversation.productImage,
                        );
                      }}
                      className="group relative block w-full overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                    >
                      <Image
                        src={url}
                        alt={title}
                        unoptimized
                        width={320}
                        height={240}
                        className="h-52 w-full object-contain"
                      />
                      <span className="absolute bottom-2 right-2 rounded-lg bg-black/80 px-3 py-1.5 text-xs font-medium text-white transition group-hover:bg-primary group-hover:text-background group-focus-visible:bg-primary group-focus-visible:text-background">
                        {dirty ? "Save first" : "Use photo"}
                      </span>
                    </button>
                  )}
                  <a
                    href={url}
                    className="block truncate border-t border-border p-4 text-primary"
                    title={title}
                    download={fileName}
                  >
                    ↓ {title}
                  </a>
                </div>
              );
            },
          ),
        )}
      </div>
    );
  function details(project: HistoryProject) {
    const { conversation, imageUrl, versions } = project;
    const selected =
      versions.find((item) => item.id === version) ?? versions.at(-1);
    return (
      <div className="project-details space-y-3">
        {/* Back button */}
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => {
            setSelectedProject(null);
            setDeleteError("");
            setDeleteConfirmationOpen(false);
          }}
          className="text-sm font-medium text-primary transition hover:underline disabled:opacity-50"
        >
          ← All projects
        </button>

        {/* Project title */}
        <div>
          <h3 className="break-words text-lg font-semibold leading-7">
            {conversation.title || conversation.brief?.prompt}
          </h3>

          <p className="mt-2 text-xs text-muted">
            Last updated{" "}
            {new Date(conversation.updatedAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            Original
            {conversation.productImage.type.startsWith("video/") ? (
              <video controls src={imageUrl} />
            ) : (
              <Image
                width={320}
                height={380}
                className="project-photo"
                src={imageUrl}
                alt="Original product"
                unoptimized
              />
            )}
          </div>
          {selected && (
            <div className="min-w-0 flex-1">
              Generated
              <Image
                width={320}
                height={380}
                className="project-photo"
                src={selected.url}
                alt="Generated version"
                unoptimized
              />
            </div>
          )}
        </div>
        {versions.length > 0 && (
          <div>
            <h4 className="mb-3 font-semibold">Versions</h4>
            <div className="flex gap-2 overflow-x-auto">
              {versions.map((item, i) => (
                <button
                  key={item.id}
                  aria-pressed={item === selected}
                  onClick={() => setVersion(item.id)}
                  className="relative w-[31%] shrink-0 rounded-xl border-2 border-transparent aria-pressed:border-primary"
                >
                  <Image
                    src={item.url}
                    alt=""
                    width={180}
                    height={120}
                    unoptimized
                    className="aspect-[1.35] w-full rounded-lg object-cover"
                  />
                  <span className="absolute bottom-1 left-1 rounded bg-black/75 px-2 text-sm text-white">
                    V{i + 1}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        <p
          className="truncate border-t border-border pt-4 text-sm text-muted"
          title={conversation.productImage.name}
        >
          Saved locally · {conversation.productImage.name}
        </p>
        <div className="project-actions">
          {!deleteConfirmationOpen && (
            <button
              type="button"
              disabled={isDeleting || dirty}
              title={
                dirty
                  ? "Save your changes before switching projects"
                  : undefined
              }
              onClick={(event) => {
                openProject(
                  version && selected
                    ? { ...conversation, selectedGenerationId: selected.id }
                    : conversation,
                );

                event.currentTarget.closest("dialog")?.close();
              }}
              className="bg-primary text-background transition hover:bg-primary-hover disabled:opacity-50"
            >
              <Icon name="projects" size={20} />{" "}
              {dirty ? "Save first" : "Open project"}
            </button>
          )}

          {/* Delete project */}
          {deleteConfirmationOpen ? (
            <div
              role="alertdialog"
              aria-labelledby="delete-project-title"
              className="rounded-2xl border border-danger/30 bg-danger/10 p-5"
            >
              <h4 id="delete-project-title" className="text-sm font-semibold">
                Delete this project?
              </h4>
              <p className="mt-2 text-xs leading-5 text-muted">
                This permanently removes the saved project and generated
                versions from this browser.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmationOpen(false)}
                  disabled={isDeleting}
                  className="h-10 flex-1 rounded-xl border border-border bg-surface text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteProject()}
                  disabled={isDeleting}
                  className="h-10 flex-1 rounded-xl bg-danger text-sm font-semibold text-white"
                >
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setDeleteConfirmationOpen(true)}
              disabled={isDeleting}
              className="border border-border bg-surface text-foreground transition hover:border-danger/60 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
            >
              <Icon name="trash" size={19} /> Delete project
            </button>
          )}
        </div>
        {/* Delete error */}
        {deleteError && (
          <p role="alert" className="text-sm text-red-600">
            {deleteError}
          </p>
        )}

        {/* Creative brief */}
        {conversation.brief && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
            <h4 className="text-sm font-semibold text-primary">
              Creative brief
            </h4>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted">Platform</span>

                <span className="font-medium">
                  {conversation.brief.platform}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted">Visual style</span>

                <span className="font-medium">{conversation.brief.style}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted">Preserve product</span>

                <span className="font-medium">
                  {conversation.brief.preserveProduct ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Conversation history */}
        <div>
          <h4 className="mb-4 text-sm font-semibold">Conversation</h4>

          <div className="space-y-4">
            {conversation.messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "rounded-br-sm bg-primary text-[#07120f]"
                      : "rounded-bl-sm bg-background text-foreground"
                  }`}
                >
                  {message.role === "assistant" && (
                    <p className="mb-1 text-xs font-medium text-muted">
                      Assistant
                    </p>
                  )}

                  <MessageReferences files={message.references} />
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Creative instructions */}
        {conversation.generationPrompt && (
          <details className="rounded-2xl border border-border bg-background p-5">
            <summary className="cursor-pointer text-sm font-medium text-primary">
              View creative instructions
            </summary>

            <div className="mt-4 max-h-64 overflow-y-auto">
              <p className="whitespace-pre-wrap break-words text-xs leading-6 text-foreground">
                {conversation.generationPrompt}
              </p>
            </div>
          </details>
        )}

        {conversation.generatedMedia?.length > 0 && (
          <div className="rounded-2xl border border-border bg-background p-5">
            <h4 className="text-sm font-semibold">Generated versions</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {conversation.generatedMedia.map((media, index) => (
                <span
                  key={media.id}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted"
                >
                  V{index + 1} · {media.provider === "fal" ? "fal AI" : "Mock"}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Saved projects list
  const normalizedSearch = search.trim().toLowerCase();

  const visibleProjects = projects.filter(({ conversation }) => {
    if (!normalizedSearch) return true;

    const searchable = [
      conversation.title,
      conversation.brief?.prompt,
      conversation.brief?.platform,
      conversation.brief?.style,
      conversation.productImage.name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(normalizedSearch);
  });

  visibleProjects.sort((a, b) =>
    sort === "name"
      ? a.conversation.title.localeCompare(b.conversation.title)
      : b.conversation.updatedAt.localeCompare(a.conversation.updatedAt),
  );
  return (
    <div className="project-browser">
      <div className="project-grid">
        <div className="col-span-full flex gap-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Search saved projects</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <select
            aria-label="Sort projects"
            className="rounded-xl border border-border bg-surface px-3 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="recent">Last edited</option>
            <option value="name">Name</option>
          </select>
        </div>

        {visibleProjects.length === 0 && (
          <p className="rounded-xl border border-border bg-background p-5 text-center text-sm text-muted">
            No saved projects match your search.
          </p>
        )}

        {visibleProjects.map((project) => {
          const { conversation, imageUrl } = project;

          return (
            <button
              key={conversation.id}
              type="button"
              onClick={() => {
                setDeleteError("");
                setDeleteConfirmationOpen(false);
                setVersion(conversation.selectedGenerationId ?? "");
                setSelectedProject(project);
              }}
              aria-pressed={selectedProject === project}
              className="project-tile flex w-full items-center gap-4 rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-primary hover:bg-primary/5"
            >
              {/* Thumbnail */}
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-background">
                <Image
                  src={project.versions.at(-1)?.url ?? imageUrl}
                  alt="Saved product"
                  fill
                  unoptimized
                  className="object-contain p-2"
                />
              </div>

              {/* Project information */}
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 break-words text-sm font-semibold leading-5">
                  {conversation.title || conversation.brief?.prompt}
                </h3>

                {conversation.brief && (
                  <p className="mt-2 text-xs font-medium text-primary">
                    {conversation.brief.platform}
                    {" · "}
                    {conversation.brief.style}
                  </p>
                )}

                <p className="mt-2 text-xs text-muted">
                  {conversation.messages.length}{" "}
                  {conversation.messages.length === 1 ? "message" : "messages"}
                  {" · "}
                  {conversation.generatedMedia?.length ?? 0}{" "}
                  {(conversation.generatedMedia?.length ?? 0) === 1
                    ? "generation"
                    : "generations"}
                  {" · "}
                  {new Date(conversation.updatedAt).toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    },
                  )}
                </p>
              </div>

              <span aria-hidden="true" className="shrink-0 text-xl text-muted">
                →
              </span>
            </button>
          );
        })}
      </div>
      {selectedProject && details(selectedProject)}
    </div>
  );
}
