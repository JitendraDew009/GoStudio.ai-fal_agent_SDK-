"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ConversationMessage,
} from "@/types/conversation";

type VideoChatPanelProps = {
  selectedFile: File;
};
import SaveVideoProjectButton from "./SaveVideoProjectButton";

const suggestions = [
  {
    title: "Cinematic product advertisement",
    description:
      "Create a premium commercial with cinematic lighting.",
    prompt:
      "Transform this video into a cinematic product advertisement with premium lighting and smooth transitions.",
  },
  {
    title: "Instagram Reel",
    description:
      "Create a short vertical promotional video.",
    prompt:
      "Create an engaging Instagram Reel with dynamic pacing and a vertical 9:16 composition.",
  },
  {
    title: "Background enhancement",
    description:
      "Improve the background and visual appearance.",
    prompt:
      "Enhance the background while preserving the original product, motion and visual identity.",
  },
  {
    title: "Color grading",
    description:
      "Improve colors, lighting and contrast.",
    prompt:
      "Apply professional cinematic color grading with balanced contrast and natural highlights.",
  },
];

export default function VideoChatPanel({
  selectedFile,
}: VideoChatPanelProps) {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState<
    ConversationMessage[]
  >([]);

  const [isLoading, setIsLoading] = useState(false);

  const messagesRef = useRef<HTMLDivElement>(null);

  const timerRef = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  // Extract video editing instructions
  const instructions = messages.filter(
    (item) => item.role === "user"
  );

  // Scroll to latest message
  useEffect(() => {
    const container = messagesRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading]);

  // Clean up pending mock responses
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Submit video editing instructions
  function handleSubmit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    const isFollowUp = instructions.length > 0;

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
    setIsLoading(true);

    // Simulate assistant response
    timerRef.current = setTimeout(() => {
      const assistantMessage: ConversationMessage = {
        id: crypto.randomUUID(),

        role: "assistant",

        content: isFollowUp
          ? `I've added your video refinement: "${trimmedMessage}". You can continue refining your editing instructions.`
          : `I've received your video editing request for ${selectedFile.name}. Your editing instructions are ready for review.`,

        createdAt: new Date().toISOString(),
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);

      setIsLoading(false);

      timerRef.current = null;
    }, 700);
  }

  return (
    <aside className="flex min-h-0 min-w-0 flex-col border-t border-border bg-surface p-6 lg:border-t-0 lg:border-l lg:p-8">

      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Creative assistant
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted">
          How would you like to transform your video?
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5">
          <span
            aria-hidden="true"
            className="text-xs text-primary"
          >
            ▶
          </span>

          <span className="text-xs font-medium text-primary">
            Video workspace
          </span>
        </div>
      </div>

      {/* Conversation area */}
      <div
        ref={messagesRef}
        className="mt-6 min-h-0 flex-1 space-y-4 overflow-y-auto"
      >

        {/* Video suggestions */}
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

        {/* Chat messages */}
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
                  Assistant · Mock
                </p>
              )}

              <p className="whitespace-pre-wrap break-words">
                {item.content}
              </p>
            </div>
          </div>
        ))}

        {/* Loading state */}
        {isLoading && (
          <div
            role="status"
            className="flex w-fit items-center gap-2 rounded-2xl bg-background px-4 py-3 text-sm text-muted"
          >
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />

            Preparing instructions...
          </div>
        )}

        {/* Video editing instructions */}
        {instructions.length > 0 && !isLoading && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">

            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-primary">
                Video editing instructions
              </h3>

              <span className="rounded-full bg-primary px-2.5 py-1 text-xs text-white">
                {instructions.length}
              </span>
            </div>

            <ol className="mt-4 space-y-4">
              {instructions.map((instruction, index) => (
                <li
                  key={instruction.id}
                  className="flex items-start gap-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                    {index + 1}
                  </span>

                  <p className="min-w-0 break-words text-sm leading-6">
                    {instruction.content}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-5 border-t border-primary/20 pt-4">
              <p className="text-xs leading-5 text-muted">
                Your instructions are ready for review.
                Add another message to refine them.
              </p>
              <SaveVideoProjectButton
                selectedFile={selectedFile}
                messages={messages}
                isLoading={isLoading}
                />
            </div>
          </div>
        )}
      </div>

      {/* Mock mode notice */}
      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3">
        <p className="text-xs leading-5 text-amber-800">
          Mock mode · Instructions only. Your video
          has not been edited or uploaded to an AI
          service.
        </p>
      </div>

      {/* Message composer */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 rounded-2xl border border-border bg-surface p-4 transition focus-within:border-primary"
      >
        <textarea
          value={message}
          onChange={(event) =>
            setMessage(event.target.value)
          }
          placeholder="Describe your video edit..."
          aria-label="Video editing instructions"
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
            disabled={
              !message.trim() || isLoading
            }
            className="shrink-0 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "Sending..." : "Send ↑"}
          </button>
        </div>
      </form>
    </aside>
  );
}