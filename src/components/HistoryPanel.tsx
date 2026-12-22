"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import {
  getAllConversations,
  deleteConversation,
} from "@/lib/conversationService";

import { useProject } from "@/context/ProjectContext";
import type { Conversation } from "@/types/conversation";

type HistoryProject = {
  conversation: Conversation;
  imageUrl: string;
};

export default function HistoryPanel() {
  const { openProject, selectedFile } = useProject();

  // History states
  const [projects, setProjects] = useState<HistoryProject[]>([]);

  const [selectedProject, setSelectedProject] =
    useState<HistoryProject | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Delete states
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteConfirmationOpen, setDeleteConfirmationOpen] =
    useState(false);

  // Load saved projects from IndexedDB
  useEffect(() => {
    let cancelled = false;

    const objectUrls: string[] = [];

    async function loadProjects() {
      try {
        const conversations = await getAllConversations();

        if (cancelled) return;

        const historyProjects = conversations.map(
          (conversation) => {
            const imageUrl = URL.createObjectURL(
              conversation.productImage
            );

            objectUrls.push(imageUrl);

            return {
              conversation,
              imageUrl,
            };
          }
        );

        setProjects(historyProjects);
      } catch {
        if (!cancelled) {
          setError(
            "Could not load saved projects. Please try again."
          );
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

      setProjects((previous) =>
        previous.filter(
          (project) => project.conversation.id !== projectId
        )
      );

      setSelectedProject(null);
      setDeleteConfirmationOpen(false);
    } catch {
      setDeleteError(
        "Could not delete the project. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="py-12 text-center">
        <p
          role="status"
          className="text-sm text-muted"
        >
          Loading saved projects...
        </p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p
          role="alert"
          className="text-sm text-red-600"
        >
          {error}
        </p>
      </div>
    );
  }

  // Empty history state
  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-background p-8 text-center">
        <div
          aria-hidden="true"
          className="mb-4 text-3xl text-primary"
        >
          ◈
        </div>

        <h3 className="text-lg font-semibold">
          No saved projects yet
        </h3>

        <p className="mt-2 text-sm leading-6 text-muted">
          Save a project to revisit your conversations
          and creative preferences here.
        </p>
      </div>
    );
  }

  // Selected project details
  if (selectedProject) {
    const { conversation, imageUrl } = selectedProject;

    return (
      <div className="space-y-6">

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

        {/* Continue editing */}
        <button
          type="button"
          disabled={isDeleting}
          onClick={(event) => {
            if (
              selectedFile &&
              !window.confirm(
                "Open saved project? Unsaved changes in the current workspace will be lost."
              )
            ) {
              return;
            }

            openProject(conversation);

            event.currentTarget.closest("dialog")?.close();
          }}
          className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continue editing →
        </button>

        {/* Delete project */}
        {deleteConfirmationOpen ? (
          <div
            role="alertdialog"
            aria-labelledby="delete-project-title"
            className="rounded-2xl border border-danger/30 bg-danger/10 p-5"
          >
            <h4
              id="delete-project-title"
              className="text-sm font-semibold"
            >
              Delete this project?
            </h4>
            <p className="mt-2 text-xs leading-5 text-muted">
              This permanently removes the saved project and
              generated versions from this browser.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setDeleteConfirmationOpen(false)
                }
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
                {isDeleting
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              setDeleteConfirmationOpen(true)
            }
            disabled={isDeleting}
            className="w-full rounded-xl border border-danger/30 bg-danger/10 px-5 py-3 text-sm font-medium text-danger transition hover:bg-danger/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Delete project
          </button>
        )}

        {/* Delete error */}
        {deleteError && (
          <p
            role="alert"
            className="text-sm text-red-600"
          >
            {deleteError}
          </p>
        )}

        {/* Project title */}
        <div>
          <h3 className="break-words text-lg font-semibold leading-7">
            {conversation.brief?.prompt || conversation.title}
          </h3>

          <p className="mt-2 text-xs text-muted">
            Last updated{" "}
            {new Date(
              conversation.updatedAt
            ).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        {/* Original product image */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted">
            Original product
          </p>

          <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-border bg-background">
            <Image
              src={imageUrl}
              alt="Original product"
              fill
              unoptimized
              className="object-contain p-4"
            />
          </div>

          <p className="mt-2 break-all text-xs text-muted">
            {conversation.productImage.name}
          </p>
        </div>

        {/* Creative brief */}
        {conversation.brief && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
            <h4 className="text-sm font-semibold text-primary">
              Creative brief
            </h4>

            <div className="mt-4 space-y-3 text-sm">

              <div className="flex justify-between gap-4">
                <span className="text-muted">
                  Platform
                </span>

                <span className="font-medium">
                  {conversation.brief.platform}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted">
                  Visual style
                </span>

                <span className="font-medium">
                  {conversation.brief.style}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted">
                  Preserve product
                </span>

                <span className="font-medium">
                  {conversation.brief.preserveProduct
                    ? "Yes"
                    : "No"}
                </span>
              </div>

            </div>
          </div>
        )}

        {/* Conversation history */}
        <div>
          <h4 className="mb-4 text-sm font-semibold">
            Conversation
          </h4>

          <div className="space-y-4">
            {conversation.messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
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
            <h4 className="text-sm font-semibold">
              Generated versions
            </h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {conversation.generatedMedia.map(
                (media, index) => (
                  <span
                    key={media.id}
                    className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted"
                  >
                    V{index + 1} ·{" "}
                    {media.provider === "fal"
                      ? "fal AI"
                      : "Mock"}
                  </span>
                )
              )}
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

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="sr-only">Search saved projects</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search projects..."
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>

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
              setSelectedProject(project);
            }}
            className="flex w-full items-center gap-4 rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-primary hover:bg-primary/5"
          >
            {/* Thumbnail */}
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-background">
              <Image
                src={imageUrl}
                alt="Saved product"
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>

            {/* Project information */}
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 break-words text-sm font-semibold leading-5">
                {conversation.brief?.prompt ||
                  conversation.title}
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
                {conversation.messages.length === 1
                  ? "message"
                  : "messages"}

                {" · "}

                {conversation.generatedMedia?.length ?? 0}{" "}
                {(conversation.generatedMedia?.length ?? 0) === 1
                  ? "generation"
                  : "generations"}

                {" · "}

                {new Date(
                  conversation.updatedAt
                ).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>

            <span
              aria-hidden="true"
              className="shrink-0 text-xl text-muted"
            >
              →
            </span>
          </button>
        );
      })}
    </div>
  );
}