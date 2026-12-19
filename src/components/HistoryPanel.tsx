"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useProject } from "@/context/ProjectContext";
import { getAllConversations } from "@/lib/conversationService";

import type { Conversation } from "@/types/conversation";

type HistoryProject = {
  conversation: Conversation;
  imageUrl: string;
};

export default function HistoryPanel() {
  const { openProject, selectedFile } = useProject();
  const [projects, setProjects] = useState<HistoryProject[]>([]);

  const [selectedProject, setSelectedProject] =
    useState<HistoryProject | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState("");

  // Load saved conversations
  useEffect(() => {
    let active = true;

    const imageUrls: string[] = [];

    async function loadProjects() {
      try {
        const conversations = await getAllConversations();

        if (!active) return;

        const savedProjects = conversations.map(
          (conversation) => {
            const imageUrl = URL.createObjectURL(
              conversation.productImage
            );

            imageUrls.push(imageUrl);

            return {
              conversation,
              imageUrl,
            };
          }
        );

        setProjects(savedProjects);
      } catch {
        if (active) {
          setError("Unable to load saved projects.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      active = false;

      imageUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        Loading projects...
      </p>
    );
  }

  // Error state
  if (error) {
    return (
      <p
        role="alert"
        className="py-10 text-center text-sm text-red-600"
      >
        {error}
      </p>
    );
  }

  // Empty history
  if (projects.length === 0) {
    return (
      <div className="py-16 text-center">
        <h3 className="font-medium">
          No saved projects yet
        </h3>

        <p className="mt-2 text-sm text-muted">
          Save your first creative brief to see it here.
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
          onClick={() => setSelectedProject(null)}
          className="text-sm font-medium text-primary hover:underline"
        >
          ← All projects
        </button>
        
        {/* Continue editing */}
        <button
        type="button"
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
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
        >
        Continue editing →
        </button>

        {/* Project title */}
        <h3 className="text-lg font-semibold break-words">
          {conversation.brief?.prompt || conversation.title}
        </h3>

        {/* Original product */}
        <div>
          <p className="mb-3 text-xs font-semibold tracking-widest text-muted uppercase">
            Original product
          </p>

          <div className="relative h-56 overflow-hidden rounded-2xl border border-border bg-background">
            <Image
              src={imageUrl}
              alt="Saved original product"
              fill
              unoptimized
              className="object-contain p-4"
            />
          </div>
        </div>

        {/* Saved creative brief */}
        {conversation.brief && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
            <h4 className="mb-4 text-sm font-semibold text-primary">
              Creative brief
            </h4>

            <div className="space-y-3 text-sm">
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

        {/* Previous chat messages */}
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
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm break-words whitespace-pre-wrap ${
                    message.role === "user"
                      ? "rounded-br-sm bg-primary text-white"
                      : "rounded-bl-sm bg-background text-foreground"
                  }`}
                >
                  {message.role === "assistant" && (
                    <p className="mb-1 text-xs font-medium text-muted">
                      Assistant · Mock
                    </p>
                  )}

                  {message.content}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Saved generation prompt */}
        {conversation.generationPrompt && (
          <details className="rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-sm font-medium text-primary">
              View creative instructions
            </summary>

            <p className="mt-4 text-xs leading-6 break-words whitespace-pre-wrap text-muted">
              {conversation.generationPrompt}
            </p>
          </details>
        )}
      </div>
    );
  }

  // Saved projects list
  return (
    <div className="space-y-3">
      {projects.map((project) => {
        const { conversation, imageUrl } = project;

        return (
          <button
            key={conversation.id}
            type="button"
            onClick={() => setSelectedProject(project)}
            className="flex w-full items-center gap-4 rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-primary hover:bg-background"
          >
            {/* Product thumbnail */}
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
              <h3 className="line-clamp-2 text-sm font-semibold break-words">
                {conversation.brief?.prompt ||
                  conversation.title}
              </h3>

              <p className="mt-2 text-xs font-medium text-primary">
                {conversation.brief?.platform}
                {" · "}
                {conversation.brief?.style}
              </p>

              <p className="mt-2 text-xs text-muted">
                {conversation.messages.length} messages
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
              className="text-xl text-muted"
            >
              →
            </span>
          </button>
        );
      })}
    </div>
  );
}