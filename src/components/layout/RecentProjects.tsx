import { useEffect, useRef, useState } from "react";
import { getAllConversations } from "@/lib/conversationService";
import type { Conversation } from "@/types/conversation";

function recent(projects: Conversation[]) {
  return projects
    .filter((p) => p.productImage.type.startsWith("image/"))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
}

function Thumbnail({ project }: { project: Conversation }) {
  const ref = useRef<HTMLImageElement>(null);
  const blob = project.generatedMedia
    .filter((item) => item.type === "image" && item.blob)
    .at(-1)?.blob ?? project.productImage;
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // Browser-owned object URLs do not benefit from Next image optimization.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt="" width={72} height={72} loading="lazy" decoding="async" className="aspect-square w-1/4 rounded-lg object-cover" />;
}

export default function RecentProjects({
  onOpen,
  onViewAll,
}: {
  onOpen: (project: Conversation) => void;
  onViewAll: () => void;
}) {
  const [items, setItems] = useState<Conversation[]>([]);
  useEffect(() => {
    let active = true;
    const overrides = new Map<string, Conversation>();
    let loading = true;
    function saved(event: Event) {
      const project = (event as CustomEvent<Conversation>).detail;
      if (!project) return;
      if (loading) overrides.set(project.id, project);
      setItems((previous) => recent([
        ...previous.filter((item) => item.id !== project.id), project,
      ]));
    }
    window.addEventListener("studio-saved", saved);
    // Only load cloud history when the list initially mounts. Successful
    // autosaves carry the already saved record, requiring no second request.
    void getAllConversations()
      .then((projects) => {
        if (!active) return;
        const merged = new Map(projects.map((project) => [project.id, project]));
        for (const [id, project] of overrides) merged.set(id, project);
        setItems(recent([...merged.values()]));
      })
      .catch(() => {
        if (active) setItems(recent([...overrides.values()]));
      })
      .finally(() => {
        loading = false;
        overrides.clear();
      });
    return () => {
      active = false;
      window.removeEventListener("studio-saved", saved);
    };
  }, []);
  if (!items.length) return null;
  return (
    <div className="recent-projects">
      <div className="mb-3 flex items-center justify-between font-medium lg:text-sm lg:uppercase lg:text-muted">
        Recent projects
        <button className="text-sm text-muted lg:hidden" onClick={onViewAll}>
          View all →
        </button>
      </div>
      {items.map((project) => (
        <button
          key={project.id}
          onClick={() => onOpen(project)}
          className="mb-2 flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-hover"
        >
          <Thumbnail project={project} />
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
