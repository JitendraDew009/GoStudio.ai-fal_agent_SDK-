"use client";

import { activeMessages } from "@/lib/versionContext";
import { postStudioForm } from "@/lib/studioRequest";
import { addPhotos } from "@/components/studio/prepareReference";
import {
  useImperativeHandle,
  type RefObject,
  type Ref,
  useMemo,
  useEffect,
  useRef,
  useState,
} from "react";

import Image from "next/image";
import { usePreview } from "@/context/PreviewContext";
import { useProject } from "@/context/ProjectContext";

import type { ConversationMessage } from "@/types/conversation";

import CampaignControls from "./studio/CampaignControls";
import { resolveBrief } from "@/lib/resolveBrief";
import { finalPrompt } from "@/lib/references";
import {
  buildDraftGenerationPrompt,
  extractRefinements,
} from "@/lib/promptBuilder";
import { isBriefComplete } from "@/lib/clarification";
import { MAX_REFERENCES } from "@/lib/references";
import MessageReferences from "./studio/MessageReferences";
import ReferenceTray from "./studio/ReferenceTray";
import { prepareReference } from "./studio/prepareReference";
import ClarificationPanel from "./ClarificationPanel";
import Icon from "./ui/Icon";

export type ChatHandle = { attach: (file: File) => void };
type ChatPanelProps = {
  ref: Ref<ChatHandle>;
  dragRef: RefObject<File | null>;
  selectedFile: File;
};

const suggestions = [
  {
    title: "Studio product shot",
    description: "Clean background and professional lighting.",
    prompt:
      "Create a premium studio product photo with a clean background and soft lighting.",
  },
  {
    title: "Lifestyle advertisement",
    description: "Show your product in a real-life setting.",
    prompt:
      "Create a lifestyle advertisement showing my product in a natural setting.",
  },
  {
    title: "Social media campaign",
    description: "Create an eye-catching promotional visual.",
    prompt:
      "Create a promotional image for an Instagram campaign featuring my product.",
  },
];

export default function ChatPanel({
  selectedFile,
  ref,
  dragRef,
}: ChatPanelProps) {
  const { activeProject, previewUrl } = useProject();
  const { generatedUrl, generatedMedia, selectedMediaId, status } =
    usePreview();
  const selectedIndex = generatedMedia.findIndex(
    (item) => item.id === selectedMediaId,
  );

  // Chat states
  const {
    autosave: { message, setMessage },
  } = usePreview();

  const {
    edit,
    current,
    pending,
    setPending,
    preparing,
    setPreparing,
    confirming,
  } = usePreview();
  const { references, falConversationId, instructionOverrides } = current;
  const chosen = !current.useOriginal
    ? generatedMedia[selectedIndex]?.blob
    : undefined;
  const source = useMemo(
    () =>
      chosen
        ? new File(
            [chosen],
            "version-" + (selectedIndex + 1) + "." + chosen.type.split("/")[1],
            { type: chosen.type },
          )
        : selectedFile,
    [chosen, selectedIndex, selectedFile],
  );
  const messages = useMemo(
    () => (pending ? [...current.messages, pending] : current.messages),
    [pending, current.messages],
  );
  const isLoading = !!pending;
  const [error, setError] = useState("");
  function setReferences(fn: (prev: File[]) => File[]) {
    edit({ references: fn(references) });
  }
  const branch = activeMessages(messages, generatedMedia, selectedMediaId);
  const lastRequest = branch.findLast((m) => m.role === "user");
  const [expanded, setExpanded] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const busy = confirming || isLoading || preparing || status === "generating";
  const [dropping, setDropping] = useState(false);
  useImperativeHandle(ref, () => ({
    attach(file) {
      void attach([file]);
      editor.current?.focus();
    },
  }));
  async function attach(files: File[]) {
    if (busy || !files.length) return;
    if (references.length + files.length > MAX_REFERENCES) {
      setError("Use up to three references at once.");
      return;
    }
    setError("");
    setPreparing(true);
    try {
      const ready = await Promise.all(
        files.map((file) => prepareReference(file)),
      );
      setReferences((previous) => [...previous, ...ready]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to read this reference.",
      );
    } finally {
      setPreparing(false);
    }
  }
  const changedReferences =
    references.length !== (lastRequest?.references?.length ?? 0) ||
    references.some((file, index) => file !== lastRequest?.references?.[index]);
  const [showReferences, setShowReferences] = useState(false);
  const lastSent = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  const requestRef = useRef<AbortController | null>(null);

  // Scroll to latest message
  useEffect(() => {
    const container = messagesRef.current;

    if (container && (!activeProject || messages !== activeProject.messages)) {
      // A result and review controls can extend well past the latest reply.
      const sent = lastSent.current;
      if (sent && lastRequest?.references?.length) {
        container.scrollTop +=
          sent.getBoundingClientRect().top -
          container.getBoundingClientRect().top -
          12;
      } else {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages, isLoading, activeProject, lastRequest]);

  // Cancel pending request on unmount
  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  // Submit chat message
  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || busy) return;

    const userMessage: ConversationMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedMessage,
      references,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...current.messages, userMessage];
    const briefState = resolveBrief(
      {
        ...current.briefState,
        prompt: current.messages.length
          ? current.briefState.prompt
          : trimmedMessage,
      },
      nextMessages,
    );
    const nextOverrides = instructionOverrides
      ? {
          originalPrompt: instructionOverrides.originalPrompt,
          refinements: [...instructionOverrides.refinements, trimmedMessage],
        }
      : null;
    const estimated = buildDraftGenerationPrompt(
      {
        ...briefState,
        platform: briefState.platform ?? "Instagram",
        style: briefState.style ?? "Premium",
      },
      extractRefinements(
        activeMessages(nextMessages, generatedMedia, selectedMediaId),
      ),
      nextOverrides,
    );
    const length = finalPrompt(estimated, references.length).length;
    if (length > 10000) {
      setError(
        "Shorten the prompt by " +
          (length - 10000) +
          " characters to fit the combined brief.",
      );
      return;
    }
    setPending(userMessage);
    setError("");
    const controller = new AbortController();

    requestRef.current = controller;

    try {
      const formData = new FormData();

      formData.append("action", "chat");
      if (briefState.platform) formData.append("platform", briefState.platform);
      if (briefState.ratio) formData.append("ratio", briefState.ratio);
      if (briefState.style) formData.append("style", briefState.style);
      formData.append("message", trimmedMessage);
      await addPhotos(formData, "image", source, references);

      // Identify follow-up messages
      const isFollowUp = messages.some((item) => item.role === "user");

      formData.append("isFollowUp", String(isFollowUp));
      // Reuse existing fal conversation
      if (falConversationId) {
        formData.append("conversationId", falConversationId);
      }

      const response = await postStudioForm(
        "/api/chat",
        formData,
        controller.signal,
      );

      const data = await response.json();

      if (controller.signal.aborted) return;

      if (!response.ok) {
        if (response.status === 409 && falConversationId)
          edit({ falConversationId: null });
        throw new Error(data.error || "Unable to send message.");
      }

      if (typeof data.message !== "string" || !data.message.trim()) {
        throw new Error("Invalid response from server.");
      }

      const assistantMessage: ConversationMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.message,
        createdAt: new Date().toISOString(),

        ...(typeof data.responseId === "string"
          ? { falResponseId: data.responseId }
          : {}),
      };

      edit({
        messages: [...messages, userMessage, assistantMessage],
        briefState,
        instructionOverrides: nextOverrides,
        confirmed: current.confirmed && isBriefComplete(briefState),
        falConversationId:
          typeof data.conversationId === "string" && data.conversationId.trim()
            ? data.conversationId
            : falConversationId,
      });
      setMessage("");
      setExpanded(false);
      setShowReferences(false);
    } catch (err) {
      if (controller.signal.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Unable to send message. Please try again.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setPending(null);
        requestRef.current = null;
      }
    }
  }

  return (
    <aside className="assistant flex min-h-[480px] min-w-0 flex-col border-t border-border bg-sidebar lg:min-h-0 lg:border-t-0 lg:border-l">
      {/* Chat header */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-5">
        <div className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl text-background">
          <Icon name="sparkles" size={17} />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">
            Creative assistant
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Campaign settings and edits
          </p>
        </div>
      </div>

      {/* Suggestions and conversation */}
      <div
        ref={messagesRef}
        className="soft-scrollbar mt-0 min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5"
      >
        {previewUrl && (!messages.length || !generatedUrl || activeProject) && (
          <div
            className={`flex items-center gap-4 rounded-2xl border border-border bg-surface p-3 ${generatedUrl ? "lg:hidden" : ""}`}
          >
            <Image
              src={previewUrl}
              unoptimized
              width={112}
              height={96}
              className="h-24 w-28 rounded-xl object-cover"
              alt="Source photo"
            />
            <div className="min-w-0">
              <b>Source photo</b>
              <p className="mt-2 truncate text-sm text-muted">
                {selectedFile.name}
              </p>
            </div>
          </div>
        )}
        {/* Suggested prompts */}
        {messages.length === 0 && (
          <div className="space-y-3">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.title}
                type="button"
                onClick={() => setMessage(suggestion.prompt)}
                className="w-full rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-primary/40 hover:bg-surface-elevated"
              >
                <p className="text-sm font-medium">{suggestion.title}</p>

                <p className="mt-1 text-xs leading-5 text-muted">
                  {suggestion.description}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Conversation messages */}
        {messages.map((item) => (
          <div
            key={item.id}
            ref={item === lastRequest ? lastSent : undefined}
            data-role={item.role}
            className={`conversation-row flex ${
              item.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-5 ${
                item.role === "user"
                  ? "rounded-br-sm bg-primary text-[#07120f]"
                  : "rounded-bl-sm border border-border bg-surface-elevated text-foreground"
              } studio-message-enter`}
            >
              <MessageReferences files={item.references} />
              <p className="whitespace-pre-wrap break-words">{item.content}</p>
            </div>
          </div>
        ))}

        {generatedUrl && status === "completed" && (
          <div className="result-card">
            <Image
              src={generatedUrl}
              unoptimized
              width={320}
              height={320}
              className="w-full rounded-xl object-contain"
              alt="Selected version"
            />
            <p className="mt-3 rounded-xl border border-primary/20 bg-primary/10 py-3 text-center font-medium text-primary">
              ✓{" "}
              {generatedMedia[selectedIndex]?.provider === "mock"
                ? "Mock preview"
                : "Version " + (selectedIndex + 1)}{" "}
              ready
            </p>
          </div>
        )}
        {/* Loading indicator */}
        {isLoading && (
          <div
            role="status"
            className="w-fit rounded-2xl bg-background px-4 py-3 text-sm text-muted"
          >
            Thinking...
          </div>
        )}

        {/* Creative clarification */}
        {messages.some((item) => item.role === "assistant") && (
          <ClarificationPanel
            pendingReferences={changedReferences || isLoading || preparing}
            prompt={messages[0].content}
            selectedFile={source}
            sourceLabel={chosen ? "V" + (selectedIndex + 1) : "Original"}
            sourceUrl={
              chosen && generatedUrl ? generatedUrl : (previewUrl ?? "")
            }
            messages={branch}
          />
        )}
      </div>

      {/* Error message */}
      {error && !expanded && (
        <div
          role="alert"
          className="mx-4 mb-3 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* Message composer */}
      {expanded && (
        <button
          className="fixed inset-0 z-40 bg-black/60"
          aria-label="Close expanded prompt"
          type="button"
          onClick={() => setExpanded(false)}
        />
      )}
      <form
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded || undefined}
        aria-label="Creative prompt"
        onKeyDown={(event) => {
          if (!expanded) return;
          if (event.key === "Escape") {
            setExpanded(false);
            editor.current?.focus();
          }
          if (event.key === "Tab") {
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                "button:enabled:not(dialog *),textarea:enabled",
              ),
            );
            if (event.shiftKey && event.target === controls[0]) {
              event.preventDefault();
              controls.at(-1)?.focus();
            } else if (!event.shiftKey && event.target === controls.at(-1)) {
              event.preventDefault();
              controls[0]?.focus();
            }
          }
        }}
        onSubmit={handleSubmit}
        data-expanded={expanded}
        data-dropping={dropping}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          setDropping(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node))
            setDropping(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDropping(false);
          const internal =
            e.dataTransfer.getData("application/x-studio-photo") &&
            dragRef.current;
          void attach(internal ? [internal] : Array.from(e.dataTransfer.files));
          editor.current?.focus();
        }}
        className="m-4 mt-0 rounded-2xl border border-border bg-surface p-3 transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10"
      >
        <input
          hidden
          type="file"
          ref={picker}
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          aria-label="Reference files"
          onChange={(e) => {
            void attach(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        {references.length > 0 && !changedReferences && !isLoading && (
          <button
            type="button"
            aria-expanded={showReferences}
            className="flex w-fit items-center gap-2 text-xs font-medium text-primary"
            onClick={() => setShowReferences(!showReferences)}
          >
            <Icon name="image" size={16} />
            {references.length} active reference
            {references.length === 1 ? "" : "s"} ·{" "}
            {showReferences ? "Hide" : "Manage"}
          </button>
        )}
        {references.length > 0 && (changedReferences || showReferences) && (
          <ReferenceTray
            files={references}
            disabled={busy}
            remove={(i) =>
              setReferences((previous) =>
                previous.filter((_, index) => index !== i),
              )
            }
          />
        )}
        {preparing && <small role="status">Preparing references…</small>}
        <CampaignControls
          busy={busy}
          version={generatedMedia[selectedIndex]?.blob ? selectedIndex + 1 : 0}
        />
        <textarea
          ref={editor}
          onPaste={(e) => {
            if (e.clipboardData.files.length) {
              e.preventDefault();
              void attach(Array.from(e.clipboardData.files));
            }
          }}
          value={isLoading ? "" : message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={
            messages.length
              ? "Describe your next edit..."
              : "Describe your idea..."
          }
          aria-label="Describe your advertisement"
          disabled={isLoading}
          rows={2}
          maxLength={10000}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          className="soft-scrollbar max-h-28 w-full resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-muted disabled:opacity-60"
        />

        {changedReferences && (
          <small className="text-xs text-muted">
            Send a message to apply reference changes.
          </small>
        )}
        {error && expanded && (
          <small role="alert" className="text-danger">
            {error}
          </small>
        )}
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center border border-border hover:bg-surface-hover"
              disabled={busy}
              aria-label="Attach photos or logos"
              title="Attach photos or logos"
              onClick={() => picker.current?.click()}
            >
              <Icon name="plus" size={23} />
            </button>
            <button
              type="button"
              aria-label={expanded ? "Collapse prompt" : "Expand prompt"}
              aria-pressed={expanded}
              onClick={() => {
                setExpanded(!expanded);
                editor.current?.focus();
              }}
              className="flex h-10 w-10 items-center justify-center hover:bg-surface-hover"
            >
              <Icon name="fullscreen" />
            </button>
            {message.length >= 9000 && (
              <span className="text-[11px] text-warning">
                {message.length}/10000
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!message.trim() || busy}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-[#07120f] transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#07120f]/30 border-t-[#07120f]" />
            ) : (
              <Icon name="arrow" size={22} className="-rotate-90" />
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}
