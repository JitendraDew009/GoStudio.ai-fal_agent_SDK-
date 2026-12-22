"use client";

import { useEffect, useRef, useState } from "react";

import Image from "next/image";
import { usePreview } from "@/context/PreviewContext";
import { useProject } from "@/context/ProjectContext";

import type { ConversationMessage } from "@/types/conversation";

import ClarificationPanel from "./ClarificationPanel";
import Icon from "./ui/Icon";

type ChatPanelProps = {
  initialPrompt: string;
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
  initialPrompt,
}: ChatPanelProps) {
  const { activeProject, previewUrl } = useProject();
  const { generatedUrl, generatedMedia, selectedMediaId, status } =
    usePreview();
  const selectedIndex = generatedMedia.findIndex(
    (item) => item.id === selectedMediaId,
  );

  // Chat states
  const [message, setMessage] = useState(initialPrompt);

  const [messages, setMessages] = useState<ConversationMessage[]>(
    activeProject?.messages ?? [],
  );

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState("");

  // Restore remote conversation identity
  const [falConversationId, setFalConversationId] = useState<string | null>(
    activeProject?.falConversationId ?? null,
  );

  const messagesRef = useRef<HTMLDivElement>(null);

  const requestRef = useRef<AbortController | null>(null);

  // Scroll to latest message
  useEffect(() => {
    const container = messagesRef.current;

    if (container && (!activeProject || messages !== activeProject.messages)) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading, activeProject]);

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

    if (!trimmedMessage || isLoading) return;

    const userMessage: ConversationMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, userMessage]);

    setMessage("");
    setError("");
    setIsLoading(true);

    const controller = new AbortController();

    requestRef.current = controller;

    try {
      const formData = new FormData();

      formData.append("action", "chat");
      formData.append("message", trimmedMessage);
      formData.append("image", selectedFile);
      // Identify follow-up messages
      const isFollowUp = messages.some((item) => item.role === "user");

      formData.append("isFollowUp", String(isFollowUp));
      // Reuse existing fal conversation
      if (falConversationId) {
        formData.append("conversationId", falConversationId);
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const data = await response.json();

      if (controller.signal.aborted) return;

      // Retain the conversation if the server created it
      if (
        typeof data.conversationId === "string" &&
        data.conversationId.trim()
      ) {
        setFalConversationId(data.conversationId);
      }

      if (!response.ok) {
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

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (err) {
      if (controller.signal.aborted) return;

      // Remove failed submission and restore input
      setMessages((previous) =>
        previous.filter((item) => item.id !== userMessage.id),
      );

      setMessage(trimmedMessage);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to send message. Please try again.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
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
          <p className="mt-0.5 text-[11px] text-muted">Product-aware AI</p>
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
            prompt={messages[0].content}
            selectedFile={selectedFile}
            messages={messages}
            falConversationId={falConversationId}
          />
        )}
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="mx-4 mb-3 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* Message composer */}
      <form
        onSubmit={handleSubmit}
        className="m-4 mt-0 rounded-2xl border border-border bg-surface p-3 transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10"
      >
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={
            messages.length
              ? "Describe your next edit..."
              : "Describe your idea..."
          }
          aria-label="Describe your advertisement"
          disabled={isLoading}
          rows={1}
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

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-primary">
              <Icon name="image" size={15} />
            </span>
            <span
              title={selectedFile.name}
              className="max-w-32 truncate text-xs text-muted"
            >
              {selectedFile.name}
            </span>
            {message.length >= 9000 && (
              <span className="text-[11px] text-warning">
                {message.length}/10000
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!message.trim() || isLoading}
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
