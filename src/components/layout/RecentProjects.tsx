import { useEffect, useState } from "react";
import Image from "next/image";
import { getAllConversations } from "@/lib/conversationService";
import type { Conversation } from "@/types/conversation";

type Recent = { project: Conversation; url: string };

export default function RecentProjects({
  onOpen,
  onViewAll,
}: {
  onOpen: (project: Conversation) => void;
  onViewAll: () => void;
}) {
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const reload = () => refresh((v) => v + 1);
    window.addEventListener("studio-saved", reload);
    return () => window.removeEventListener("studio-saved", reload);
  }, []);
  const [items, setItems] = useState<Recent[]>([]);
  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    void getAllConversations()
      .then((projects) => {
        if (!active) return;
        setItems(
          projects
            .filter((p) => p.productImage.type.startsWith("image/"))
            .slice(0, 3)
            .map((project) => {
              const blob =
                project.generatedMedia
                  ?.filter((item) => item.type === "image" && item.blob)
                  .at(-1)?.blob ?? project.productImage;
              const url = blob.type.startsWith("image/")
                ? URL.createObjectURL(blob)
                : "";
              if (url) urls.push(url);
              return { project, url };
            }),
        );
      })
      .catch(() => setItems([]));
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [revision]);
  if (!items.length) return null;
  return (
    <div className="recent-projects">
      <div className="mb-3 flex items-center justify-between font-medium lg:text-sm lg:uppercase lg:text-muted">
        Recent projects
        <button className="text-sm text-muted lg:hidden" onClick={onViewAll}>
          View all →
        </button>
      </div>
      {items.map(({ project, url }) => (
        <button
          key={project.id}
          onClick={() => onOpen(project)}
          className="mb-2 flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-hover"
        >
          {url ? (
            <Image
              src={url}
              unoptimized
              alt=""
              width={72}
              height={72}
              className="aspect-square w-1/4 rounded-lg object-cover"
            />
          ) : (
            <span>Video</span>
          )}
          <span className="min-w-0">
            <span className="block truncate font-medium">{project.title}</span>
            <span className="text-xs text-muted">
              Edited {new Date(project.updatedAt).toLocaleDateString()}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
