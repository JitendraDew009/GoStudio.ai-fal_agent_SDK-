"use client";

import {
  useRef,
  useSyncExternalStore,
  useState,
  type ChangeEvent,
} from "react";
import { sampleProject } from "./studio/sample";
import VideoChatPanel from "./VideoChatPanel";
import ProductUpload from "./ProductUpload";
import StudioCanvas from "./StudioCanvas";
import ChatPanel from "./ChatPanel";
import VideoUpload from "./VideoUpload";
import VideoCanvas from "./VideoCanvas";
import RecentProjects from "./layout/RecentProjects";
import AppSidebar from "./layout/AppSidebar";
import StudioHeader from "./layout/StudioHeader";
import HistoryPanel from "./HistoryPanel";
import Icon from "./ui/Icon";

import { useProject } from "@/context/ProjectContext";
import { getConversationById } from "@/lib/conversationService";
import { usePreview, PreviewProvider } from "@/context/PreviewContext";

function observeSidebar(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("studio-sidebar", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("studio-sidebar", listener);
  };
}
const MAX_IMAGE_SIZE = 4_000_000;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function StudioWorkspace() {
  const { previewUrl, activeProject, selectedFile } = useProject();
  const [preset, setPreset] = useState("");
  return (
    <PreviewProvider
      key={previewUrl}
      initialPrompt={
        !activeProject && preset && selectedFile?.type.startsWith("image/")
          ? "Create a " + preset + " for this product."
          : ""
      }
    >
      <Workspace preset={preset} setPreset={setPreset} />
    </PreviewProvider>
  );
}
function Workspace({
  preset,
  setPreset,
}: {
  preset: string;
  setPreset: (p: string) => void;
}) {
  const {
    autosave: { save, projectId, label },
  } = usePreview();

  const {
    activeProject,
    selectedFile,
    previewUrl,
    selectProduct,
    openProject,
    clearProject,
  } = useProject();

  const newProjectDialog = useRef<HTMLDialogElement>(null);
  const videoDialog = useRef<HTMLDialogElement>(null);

  const [error, setError] = useState("");
  const sidebarCollapsed = useSyncExternalStore(
    observeSidebar,
    () => localStorage.getItem("product-studio-sidebar") === "collapsed",
    () => false,
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [mobileMode, setMobileMode] = useState<"studio" | "chat" | "projects">(
    "studio",
  );
  const historyDialogRef = useRef<HTMLDialogElement>(null);

  function toggleSidebar() {
    localStorage.setItem(
      "product-studio-sidebar",
      sidebarCollapsed ? "expanded" : "collapsed",
    );
    window.dispatchEvent(new Event("studio-sidebar"));
  }

  const [library, setLibrary] = useState(false);
  async function openHistory(asLibrary = false) {
    await save();
    setLibrary(asLibrary);
    setIsHistoryOpen(true);
    historyDialogRef.current?.showModal();
  }

  function closeHistory() {
    historyDialogRef.current?.close();
  }

  function handleNewProject() {
    if (!selectedFile) {
      document
        .querySelector<HTMLInputElement>('[accept^="image/jpeg"]')
        ?.click();
      return;
    }

    newProjectDialog.current?.showModal();
  }

  async function handleProductSelection(file: File) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (file.size === 0) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image exceeds 4 MB. Choose a smaller file.");
      return;
    }

    setError("");
    if (await save()) {
      setPreset("");
      selectProduct(file);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    handleProductSelection(file);
  }

  async function handleRemove(discard = false) {
    if (!discard && !(await save())) return;
    setMobileMode("studio");
    setPreset("");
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
        onClose={() => {
          setIsHistoryOpen(false);
          setMobileMode("studio");
        }}
        aria-labelledby="projects-title"
        className="projects-dialog m-auto max-h-[88dvh] w-[94%] max-w-[1440px] overflow-hidden rounded-3xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/70"
      >
        <div className="flex max-h-[94dvh] flex-col">
          <div className="flex items-start justify-between border-b border-border px-5 py-5 sm:px-6">
            <div>
              <h2 id="projects-title" className="text-3xl font-semibold">
                {library ? "Library" : "Projects"}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {library
                  ? "Select a photo to start a new edit, or download it below."
                  : "Continue a saved creative project."}
              </p>
            </div>
            <button
              type="button"
              onClick={closeHistory}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface-hover hover:text-foreground"
              aria-label={library ? "Close library" : "Close projects"}
            >
              <Icon
                name="plus"
                size={28}
                className="rotate-45 text-foreground"
              />
            </button>
          </div>
          <div className="soft-scrollbar overflow-y-auto p-5 sm:p-6">
            {library && error && (
              <p role="alert" className="mb-3 text-danger">
                {error}
              </p>
            )}
            {isHistoryOpen && (
              <HistoryPanel
                library={library}
                onUsePhoto={handleProductSelection}
              />
            )}
          </div>
        </div>
      </dialog>
    );
  }

  return (
    <div className="workspace flex h-dvh min-h-0 overflow-hidden bg-background">
      <AppSidebar
        key={String(isHistoryOpen) + projectTitle}
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        onNewProject={handleNewProject}
        onLibrary={() => {
          void openHistory(true);
        }}
        onOpenProjects={() => void openHistory()}
        onOpenProject={async (project) => {
          if (!(await save())) return;
          const latest =
            project.id === projectId
              ? await getConversationById(project.id)
              : project;
          if (latest) openProject(latest);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {label === "Retry save" && (
          <div
            role="alert"
            className="bg-danger/10 p-2 text-center text-sm text-danger"
          >
            Changes unsaved. Check browser storage or free space in Projects,
            then retry.
          </div>
        )}
        {selectedFile && error && (
          <div
            role="alert"
            className="bg-danger/10 p-2 text-center text-danger"
          >
            {error}
          </div>
        )}
        <StudioHeader
          title={selectedFile ? projectTitle : ""}
          onOpenProjects={() => void openHistory()}
        />

        {!selectedFile || !previewUrl ? (
          <main tabIndex={-1} className="start-screen soft-scrollbar">
            <section>
              <h1 className="hidden sm:block">
                Create your next <span>product ad.</span>
              </h1>
              <h1 className="sm:hidden">Start a project</h1>
              <p>Upload a product photo and describe your idea.</p>
              <ProductUpload
                selectedFile={selectedFile}
                previewUrl={previewUrl}
                error={error}
                onFileChange={handleFileChange}
                onFileSelect={handleProductSelection}
                onUrlImport={handleProductSelection}
                onRemove={() => void handleRemove()}
              />
              <div className="lg:hidden">
                <RecentProjects
                  key={String(isHistoryOpen)}
                  onOpen={openProject}
                  onViewAll={() => void openHistory()}
                />
              </div>
              <div className="preset-row">
                {[
                  "Premium studio",
                  "Instagram campaign",
                  "Minimal listing",
                ].map((item, i) => (
                  <button
                    key={item}
                    aria-pressed={preset === item}
                    onClick={() => setPreset(preset === item ? "" : item)}
                  >
                    <Icon
                      name={i === 0 ? "sparkles" : i === 1 ? "image" : "grid"}
                    />
                    {item}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-5">
                <button
                  onClick={async () => {
                    try {
                      openProject(await sampleProject());
                    } catch {
                      setError("Unable to load the sample photos.");
                    }
                  }}
                >
                  Explore sample project →
                </button>
                <button
                  className="text-muted"
                  onClick={() => videoDialog.current?.showModal()}
                >
                  Upload video
                </button>
              </div>
              <dialog
                ref={videoDialog}
                aria-label="Upload video"
                className="m-auto w-[92%] max-w-lg rounded-2xl bg-sidebar p-4 text-foreground backdrop:bg-black/70"
              >
                <form method="dialog" className="mb-2 text-right">
                  <button aria-label="Close video upload">×</button>
                </form>
                <VideoUpload
                  onVideoSelect={(file) => {
                    setError("");
                    selectProduct(file);
                  }}
                />
              </dialog>
            </section>
          </main>
        ) : selectedFile.type.startsWith("video/") ? (
          <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.8fr)_minmax(340px,400px)]">
            <div className="soft-scrollbar min-h-0 min-w-0 overflow-y-auto">
              <VideoCanvas
                file={selectedFile}
                previewUrl={previewUrl}
                onRemove={() => void handleRemove()}
              />
            </div>
            <VideoChatPanel selectedFile={selectedFile} />
          </main>
        ) : (
          <main
            tabIndex={-1}
            className="image-editor grid min-h-0 flex-1 grid-cols-1 pb-16 lg:pb-0 lg:grid-cols-[minmax(0,1.8fr)_minmax(340px,400px)]"
          >
            <div
              className={`soft-scrollbar min-h-0 min-w-0 overflow-y-auto ${
                mobileMode === "studio" ? "block" : "hidden"
              } lg:block`}
            >
              <StudioCanvas
                previewUrl={previewUrl}
                fileName={selectedFile.name}
                onFileChange={handleFileChange}
                onRemove={() => void handleRemove()}
              />
            </div>
            <div
              className={`min-h-0 ${
                mobileMode === "chat" ? "block" : "hidden"
              } lg:block`}
            >
              <ChatPanel key={previewUrl} selectedFile={selectedFile} />
            </div>
          </main>
        )}
      </div>

      {!selectedFile?.type.startsWith("video/") && (
        <nav
          aria-label="Mobile workspace"
          className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-3 border-t border-border bg-sidebar px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {(
            [
              ["studio", "Studio", "studio"],
              ["chat", "Chat", "chat"],
              ["projects", "Projects", "projects"],
            ] as const
          ).map(([mode, label, icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                if (mode === "projects") {
                  openHistory();
                  return;
                }
                if (!selectedFile && mode === "chat") {
                  document
                    .querySelector<HTMLInputElement>('[accept^="image/jpeg"]')
                    ?.click();
                  return;
                }
                setMobileMode(mode);
              }}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                mobileMode === mode ? "text-primary" : "text-muted"
              }`}
            >
              <Icon name={icon} size={18} />
              {label}
            </button>
          ))}
        </nav>
      )}

      <dialog
        ref={newProjectDialog}
        aria-labelledby="new-project-title"
        aria-describedby="new-project-description"
        className="m-auto w-[min(92vw,440px)] rounded-3xl border border-border bg-sidebar p-6 text-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        <form method="dialog">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Icon name="projects" size={24} />
            </span>
            <h2
              id="new-project-title"
              className="text-xl font-semibold tracking-tight"
            >
              Start a new project?
            </h2>
          </div>
          <p
            id="new-project-description"
            className="my-5 break-words text-sm leading-6 text-muted"
          >
            {label === "Retry save"
              ? "This browser couldn’t save your last changes. Starting over will discard them."
              : label === "Sample"
                ? "Leave this sample and start a new project?"
                : "Your project will stay saved in this browser."}
          </p>
          <div className="flex gap-3">
            <button className="flex-1 rounded-xl border border-border bg-surface py-3 font-medium hover:bg-surface-hover">
              Cancel
            </button>
            <button
              className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-background hover:bg-primary-hover"
              onClick={() => void handleRemove(label === "Retry save")}
            >
              <Icon name="plus" />
              {label === "Retry save" ? "Discard changes" : "New project"}
            </button>
          </div>
        </form>
      </dialog>
      {renderHistory()}
    </div>
  );
}
