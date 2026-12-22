"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import {
  getAllConversations,
} from "@/lib/conversationService";
import type { Conversation } from "@/types/conversation";

type AppSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  onNewProject: () => void;
  onOpenProjects: () => void;
  onOpenProject: (project: Conversation) => void;
};

export default function AppSidebar({
  collapsed,
  onToggle,
  onNewProject,
  onOpenProjects,
  onOpenProject,
}: AppSidebarProps) {
  const [projects, setProjects] = useState<Conversation[]>([]);

  useEffect(() => {
    void getAllConversations()
      .then((items) => setProjects(items.slice(0, 4)))
      .catch(() => setProjects([]));
  }, []);

  const navItem =
    "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition";

  return (
    <aside
      className={`relative hidden shrink-0 border-r border-border bg-sidebar lg:flex lg:flex-col ${
        collapsed ? "w-[72px]" : "w-[232px]"
      } transition-[width] duration-200`}
    >
      <div className="flex h-16 items-center gap-3 px-4">
        <div className="brand-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-background">
          <Icon name="sparkles" size={19} />
        </div>
        {!collapsed && (
          <span className="truncate text-[17px] font-semibold tracking-tight">
            Product Studio
          </span>
        )}
      </div>

      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={onNewProject}
          className="primary-gradient flex h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#07120f] transition hover:brightness-105"
          title={collapsed ? "New project" : undefined}
        >
          <Icon name="plus" size={18} />
          {!collapsed && "New project"}
        </button>
      </div>

      <nav className="mt-5 space-y-1 px-3" aria-label="Primary navigation">
        <button type="button" className={`${navItem} bg-primary/10 text-primary`} title={collapsed ? "Studio" : undefined}>
          <Icon name="studio" size={18} />
          {!collapsed && "Studio"}
        </button>
        <button type="button" onClick={onOpenProjects} className={`${navItem} text-muted hover:bg-surface-hover hover:text-foreground`} title={collapsed ? "Projects" : undefined}>
          <Icon name="projects" size={18} />
          {!collapsed && "Projects"}
        </button>
        <button type="button" onClick={onOpenProjects} className={`${navItem} text-muted hover:bg-surface-hover hover:text-foreground`} title={collapsed ? "Library" : undefined}>
          <Icon name="library" size={18} />
          {!collapsed && "Library"}
        </button>
      </nav>

      {!collapsed && projects.length > 0 && (
        <div className="mt-7 px-3">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Recent
          </p>
          <div className="mt-2 space-y-1">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => onOpenProject(project)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface-hover"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-elevated text-primary">
                  <Icon name="image" size={16} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">
                    {project.title || "Untitled project"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Edited recently
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto p-3">
        <button
          type="button"
          onClick={onToggle}
          className={`${navItem} text-muted hover:bg-surface-hover hover:text-foreground`}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Icon name="menu" size={18} />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
