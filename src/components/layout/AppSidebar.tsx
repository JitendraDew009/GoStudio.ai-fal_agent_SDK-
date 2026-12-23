"use client";

import RecentProjects from "./RecentProjects";
import Wordmark from "../ui/Wordmark";
import Icon from "@/components/ui/Icon";
import type { Conversation } from "@/types/conversation";

type AppSidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  onNewProject: () => void;
  library: boolean;
  onStudio: () => void;
  onLibrary: () => void;
  onOpenProjects: () => void;
  onOpenProject: (project: Conversation) => void;
};

export default function AppSidebar({
  collapsed,
  onToggle,
  onNewProject,
  library,
  onStudio,
  onLibrary,
  onOpenProjects,
  onOpenProject,
}: AppSidebarProps) {
  const navItem =
    "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition";

  return (
    <aside
      data-collapsed={collapsed}
      className={`studio-sidebar overflow-y-auto relative hidden shrink-0 border-r border-border bg-sidebar lg:flex lg:flex-col ${
        collapsed ? "w-[72px]" : "w-[19vw] min-w-[224px]"
      } transition-[width] duration-200`}
    >
      <div className="flex h-20 shrink-0 justify-center items-center gap-3 px-4 text-[clamp(18px,1.5vw,26px)]">
        <Wordmark compact={collapsed} />
      </div>

      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={onNewProject}
          className="primary-gradient flex h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-background transition hover:brightness-105"
          title={collapsed ? "New project" : undefined}
        >
          <Icon name="plus" size={18} />
          {!collapsed && "New project"}
        </button>
      </div>

      <nav className="mt-5 space-y-1 px-3" aria-label="Primary navigation">
        <button
          type="button"
          onClick={() => {
            onStudio();
            document.querySelector<HTMLElement>("main")?.focus();
          }}
          aria-current={library ? undefined : "page"}
          className={
            navItem + (library ? " text-muted" : " bg-primary/10 text-primary")
          }
          title={collapsed ? "Studio" : undefined}
        >
          <Icon name="studio" size={18} />
          {!collapsed && "Studio"}
        </button>
        <button
          type="button"
          onClick={onOpenProjects}
          className={`${navItem} text-muted hover:bg-surface-hover hover:text-foreground`}
          title={collapsed ? "Projects" : undefined}
        >
          <Icon name="projects" size={18} />
          {!collapsed && "Projects"}
        </button>
        <button
          type="button"
          onClick={onLibrary}
          aria-current={library ? "page" : undefined}
          className={
            navItem +
            (library
              ? " bg-primary/10 text-primary"
              : " text-muted hover:bg-surface-hover")
          }
          title={collapsed ? "Library" : undefined}
        >
          <Icon name="image" size={18} />
          {!collapsed && "Library"}
        </button>
      </nav>

      {!collapsed && (
        <RecentProjects onOpen={onOpenProject} onViewAll={onOpenProjects} />
      )}
      <div className="mt-auto p-3">
        <button
          type="button"
          onClick={onToggle}
          className={`${navItem} text-muted hover:bg-surface-hover hover:text-foreground`}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Icon name="menu" size={18} />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
