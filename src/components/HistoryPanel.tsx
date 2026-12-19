"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { getAllConversations } from "@/lib/conversationService";

import type { Conversation } from "@/types/conversation";

type HistoryProject = {
  conversation: Conversation;
  imageUrl: string;
};

export default function HistoryPanel() {
  const [projects, setProjects] = useState<HistoryProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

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
      <p role="alert" className="py-10 text-center text-sm text-red-600">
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

  // Saved projects
  return (
    <div className="space-y-3">
      {projects.map(({ conversation, imageUrl }) => (
        <article
          key={conversation.id}
          className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4"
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

          {/* Project details */}
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-semibold break-words">
              {conversation.brief?.prompt || conversation.title}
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
        </article>
      ))}
    </div>
  );
}