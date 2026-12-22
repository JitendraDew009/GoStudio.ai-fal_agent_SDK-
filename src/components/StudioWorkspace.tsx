"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import VideoChatPanel from "./VideoChatPanel";
import ProductUpload from "./ProductUpload";
import StudioCanvas from "./StudioCanvas";
import ChatPanel from "./ChatPanel";
import VideoUpload from "./VideoUpload";
import VideoCanvas from "./VideoCanvas";
import AppSidebar from "./layout/AppSidebar";
import StudioHeader from "./layout/StudioHeader";
import HistoryPanel from "./HistoryPanel";
import Icon from "./ui/Icon";

import { useProject } from "@/context/ProjectContext";
import { PreviewProvider } from "@/context/PreviewContext";

const MAX_IMAGE_SIZE = 4_000_000;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function StudioWorkspace() {
  const {
    activeProject,
    selectedFile,
    previewUrl,
    selectProduct,
    openProject,
    clearProject,
  } = useProject();

  const [error, setError] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(() =>
      typeof window !== "undefined" &&
      localStorage.getItem(
        "product-studio-sidebar"
      ) === "collapsed"
    );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [mobileMode, setMobileMode] =
    useState<"studio" | "chat" | "projects">("studio");
  const historyDialogRef =
    useRef<HTMLDialogElement>(null);

  function toggleSidebar() {
    setSidebarCollapsed((previous) => {
      const next = !previous;
      localStorage.setItem(
        "product-studio-sidebar",
        next ? "collapsed" : "expanded"
      );
      return next;
    });
  }

  function openHistory() {
    setIsHistoryOpen(true);
    historyDialogRef.current?.showModal();
  }

  function closeHistory() {
    historyDialogRef.current?.close();
  }

  function handleNewProject() {
    if (!selectedFile) return;

    if (
      window.confirm(
        "Start a new project? Unsaved changes will be lost."
      )
    ) {
      clearProject();
    }
  }

  function handleProductSelection(file: File) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (file.size === 0) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be 4 MB or smaller.");
      return;
    }

    setError("");
    selectProduct(file);
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    handleProductSelection(file);
  }

  function handleRemove() {
    clearProject();
    setError("");
  }

  const projectTitle =
    activeProject?.title ??
    (selectedFile
      ? selectedFile.name.replace(/\.[^.]+$/, "")
      : "Untitled project");

  function renderHistory() {
    return (
      <dialog
        ref={historyDialogRef}
        onClose={() => setIsHistoryOpen(false)}
        aria-labelledby="projects-title"
        className="m-auto max-h-[88dvh] w-[94%] max-w-5xl overflow-hidden rounded-3xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/70"
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-start justify-between border-b border-border px-5 py-5 sm:px-6">
            <div>
              <h2
                id="projects-title"
                className="text-xl font-semibold"
              >
                Projects
              </h2>
              <p className="mt-1 text-sm text-muted">
                Continue a saved creative project.
              </p>
            </div>
            <button
              type="button"
              onClick={closeHistory}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface-hover hover:text-foreground"
              aria-label="Close projects"
            >
              ×
            </button>
          </div>
          <div className="soft-scrollbar overflow-y-auto p-5 sm:p-6">
            {isHistoryOpen && <HistoryPanel />}
          </div>
        </div>
      </dialog>
    );
  }

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-background">
      <AppSidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        onNewProject={handleNewProject}
        onOpenProjects={openHistory}
        onOpenProject={(project) => {
          closeHistory();
          openProject(project);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <StudioHeader
          title={projectTitle}
          onOpenProjects={openHistory}
        />

        {!selectedFile || !previewUrl ? (
          <main className="soft-scrollbar flex flex-1 overflow-y-auto">
            <section className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
              <div className="mb-8 text-center">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  AI creative studio
                </p>
                <h1 className="text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
                  Create your next{" "}
                  <span className="primary-gradient bg-clip-text text-transparent">
                    product ad.
                  </span>
                </h1>
                <p className="mx-auto mt-4 max-w-xl text-base text-muted sm:text-lg">
                  Upload a product photo and describe the creative you want.
                </p>
              </div>

              <div className="grid w-full max-w-4xl gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(250px,0.35fr)]">
                <ProductUpload
                  selectedFile={selectedFile}
                  previewUrl={previewUrl}
                  error={error}
                  onFileChange={handleFileChange}
                  onFileSelect={handleProductSelection}
                  onUrlImport={handleProductSelection}
                  onRemove={handleRemove}
                />
                <VideoUpload
                  onVideoSelect={(file) => {
                    setError("");
                    selectProduct(file);
                  }}
                />
              </div>
            </section>
          </main>
        ) : selectedFile.type.startsWith("video/") ? (
          <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.8fr)_minmax(340px,400px)]">
            <div className="soft-scrollbar min-h-0 min-w-0 overflow-y-auto">
              <VideoCanvas
                file={selectedFile}
                previewUrl={previewUrl}
                onRemove={handleRemove}
              />
            </div>
            <VideoChatPanel selectedFile={selectedFile} />
          </main>
        ) : (
          <PreviewProvider key={previewUrl}>
            <main className="grid min-h-0 flex-1 grid-cols-1 pb-16 lg:pb-0 lg:grid-cols-[minmax(0,1.8fr)_minmax(340px,400px)]">
              <div
                className={`soft-scrollbar min-h-0 min-w-0 overflow-y-auto ${
                  mobileMode === "studio"
                    ? "block"
                    : "hidden"
                } lg:block`}
              >
                <StudioCanvas
                  previewUrl={previewUrl}
                  fileName={selectedFile.name}
                  onFileChange={handleFileChange}
                  onRemove={handleRemove}
                />
              </div>
              <div
                className={`min-h-0 ${
                  mobileMode === "chat"
                    ? "block"
                    : "hidden"
                } lg:block`}
              >
                <ChatPanel
                  key={previewUrl}
                  selectedFile={selectedFile}
                />
              </div>
            </main>
          </PreviewProvider>
        )}
      </div>

      {selectedFile && previewUrl && (
        <nav
          aria-label="Mobile workspace"
          className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-3 border-t border-border bg-sidebar px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {([
            ["studio", "Studio", "studio"],
            ["chat", "Chat", "chat"],
            ["projects", "Projects", "projects"],
          ] as const).map(([mode, label, icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                if (mode === "projects") {
                  openHistory();
                  return;
                }
                setMobileMode(mode);
              }}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                mobileMode === mode
                  ? "text-primary"
                  : "text-muted"
              }`}
            >
              <Icon
                name={icon}
                size={18}
              />
              {label}
            </button>
          ))}
        </nav>
      )}

      {renderHistory()}
    </div>
  );
}
