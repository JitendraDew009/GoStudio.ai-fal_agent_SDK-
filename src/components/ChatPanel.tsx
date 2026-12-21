"use client";

import { useEffect, useRef, useState } from "react";

import { useProject } from "@/context/ProjectContext";

import type {
  ConversationMessage,
} from "@/types/conversation";

import ClarificationPanel from "./ClarificationPanel";

type ChatPanelProps = {
  selectedFile: File;
};

const suggestions = [
  {
    title: "Studio product shot",
    description:
      "Clean background and professional lighting.",
    prompt:
      "Create a premium studio product photo with a clean background and soft lighting.",
  },
  {
    title: "Lifestyle advertisement",
    description:
      "Show your product in a real-life setting.",
    prompt:
      "Create a lifestyle advertisement showing my product in a natural setting.",
  },
  {
    title: "Social media campaign",
    description:
      "Create an eye-catching promotional visual.",
    prompt:
      "Create a promotional image for an Instagram campaign featuring my product.",
  },
];

export default function ChatPanel({
  selectedFile,
}: ChatPanelProps) {
  const { activeProject } = useProject();

  // Chat states
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState<
    ConversationMessage[]
  >(activeProject?.messages ?? []);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState("");

  // Restore remote conversation identity
  const [falConversationId, setFalConversationId] =
    useState<string | null>(
      activeProject?.falConversationId ?? null
    );

  const messagesRef = useRef<HTMLDivElement>(null);

  const requestRef = useRef<AbortController | null>(null);

  // Scroll to latest message
  useEffect(() => {
    const container = messagesRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading]);

  // Cancel pending request on unmount
  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  // Submit chat message
  async function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    const userMessage: ConversationMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedMessage,
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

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
      const isFollowUp = messages.some(
        (item) => item.role === "user"
      );

      formData.append(
        "isFollowUp",
        String(isFollowUp)
      );
      // Reuse existing fal conversation
      if (falConversationId) {
        formData.append(
          "conversationId",
          falConversationId
        );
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
        throw new Error(
          data.error || "Unable to send message."
        );
      }

      if (
        typeof data.message !== "string" ||
        !data.message.trim()
      ) {
        throw new Error(
          "Invalid response from server."
        );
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

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (err) {
      if (controller.signal.aborted) return;

      // Remove failed submission and restore input
      setMessages((previous) =>
        previous.filter(
          (item) => item.id !== userMessage.id
        )
      );

      setMessage(trimmedMessage);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to send message. Please try again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
        requestRef.current = null;
      }
    }
  }

  return (
    <aside className="flex min-h-0 min-w-0 flex-col border-t border-border bg-surface p-6 lg:border-t-0 lg:border-l lg:p-8">

      {/* Chat header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Creative assistant
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted">
          What would you like to create with your product?
        </p>
      </div>

      {/* Suggestions and conversation */}
      <div
        ref={messagesRef}
        className="mt-8 min-h-0 flex-1 space-y-4 overflow-y-auto"
      >
        {/* Suggested prompts */}
        {messages.length === 0 && (
          <div className="space-y-3">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.title}
                type="button"
                onClick={() =>
                  setMessage(suggestion.prompt)
                }
                className="w-full rounded-xl border border-border p-4 text-left transition hover:border-primary hover:bg-primary/5"
              >
                <p className="text-sm font-medium">
                  {suggestion.title}
                </p>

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
            className={`flex ${
              item.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-5 ${
                item.role === "user"
                  ? "rounded-br-sm bg-primary text-white"
                  : "rounded-bl-sm bg-background text-foreground"
              }`}
            >
              {item.role === "assistant" && (
                <p className="mb-1 text-xs font-medium text-muted">
                  {item.falResponseId
                    ? "Assistant · fal"
                    : "Assistant · Mock"}
                </p>
              )}

              <p className="whitespace-pre-wrap break-words">
                {item.content}
              </p>
            </div>
          </div>
        ))}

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
        {messages.some(
          (item) => item.role === "assistant"
        ) && (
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
          className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {/* Message composer */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-border bg-surface p-4 transition focus-within:border-primary"
      >
        <textarea
          value={message}
          onChange={(event) =>
            setMessage(event.target.value)
          }
          placeholder="Describe your idea..."
          aria-label="Describe your advertisement"
          disabled={isLoading}
          rows={3}
          className="w-full resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-muted disabled:opacity-60"
        />

        <div className="mt-3 flex items-center justify-between gap-3">
          <span
            title={selectedFile.name}
            className="min-w-0 truncate text-xs text-muted"
          >
            {selectedFile.name}
          </span>

          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="shrink-0 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "Sending..." : "Send ↑"}
          </button>
        </div>
      </form>
    </aside>
  );
}