"use client";

import {
  useRef,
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

  const videoDialog = useRef<HTMLDialogElement>(null);
  const [preset,setPreset]=useState("");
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
    if (!selectedFile) {
      document.querySelector<HTMLInputElement>('[accept^="image/jpeg"]')?.click();
      return;
    }

    if (
      window.confirm(
        "Start a new project? Unsaved changes will be lost."
      )
    ) {
      handleRemove();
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
    setMobileMode("studio");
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
        onClose={() => {setIsHistoryOpen(false);setMobileMode("studio")}}
        aria-labelledby="projects-title"
        className="m-auto max-h-[88dvh] w-[94%] max-w-[1440px] overflow-hidden rounded-3xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/70"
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
    <div className="workspace flex h-dvh min-h-0 overflow-hidden bg-background">
      <AppSidebar
        key={String(isHistoryOpen)+projectTitle}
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
          title={selectedFile ? projectTitle : ""}
          onOpenProjects={openHistory}
        />

        {!selectedFile || !previewUrl ? (
          <main className="start-screen soft-scrollbar">
            <section>
              <h1 className="hidden sm:block">Create your next <span>product ad.</span></h1>
              <h1 className="sm:hidden">Start a project</h1>
              <p>Upload a product photo and describe your idea.</p>
                <ProductUpload
                  selectedFile={selectedFile}
                  previewUrl={previewUrl}
                  error={error}
                  onFileChange={handleFileChange}
                  onFileSelect={handleProductSelection}
                  onUrlImport={handleProductSelection}
                  onRemove={handleRemove}
                />
              <div className="preset-row">
                {["Premium studio","Instagram campaign","Minimal listing"].map((item,i)=>
                  <button key={item} aria-pressed={preset===item} onClick={()=>setPreset(preset===item?"":item)}>
                    <Icon name={i===0?"sparkles":i===1?"image":"grid"}/>{item}
                  </button>)}
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-5">
                <button onClick={async()=>{
                  try{openProject(await sampleProject())}catch{setError("Unable to load the sample photos.")}
                }}>Explore sample project →</button>
                <button className="text-muted" onClick={()=>videoDialog.current?.showModal()}>Upload video</button>
              </div>
              <dialog ref={videoDialog} aria-label="Upload video" className="m-auto w-[92%] max-w-lg rounded-2xl bg-sidebar p-4 text-foreground backdrop:bg-black/70">
                <form method="dialog" className="mb-2 text-right"><button aria-label="Close video upload">×</button></form>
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
                onRemove={handleRemove}
              />
            </div>
            <VideoChatPanel selectedFile={selectedFile} />
          </main>
        ) : (
          <PreviewProvider key={previewUrl}>
            <main className="image-editor grid min-h-0 flex-1 grid-cols-1 pb-16 lg:pb-0 lg:grid-cols-[minmax(0,1.8fr)_minmax(340px,400px)]">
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
                  initialPrompt={activeProject ? "" : preset ? "Create a "+preset+" for this product." : ""}
                  key={previewUrl}
                  selectedFile={selectedFile}
                />
              </div>
            </main>
          </PreviewProvider>
        )}
      </div>

      {!selectedFile?.type.startsWith("video/") && (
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
                if(!selectedFile && mode==="chat"){document.querySelector<HTMLInputElement>('[accept^="image/jpeg"]')?.click();return;}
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
