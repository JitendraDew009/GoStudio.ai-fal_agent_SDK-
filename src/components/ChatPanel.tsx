"use client";
import { useProject } from "@/context/ProjectContext";
import type {ConversationMessage,} from "@/types/conversation";
import { useState, type FormEvent } from "react";
import ClarificationPanel from "./ClarificationPanel";
// Props received from StudioWorkspace
type ChatPanelProps = {
  selectedFile: File;
};

// Conversation message structure
type ChatMessage = ConversationMessage;

// Creative suggestions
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
}: ChatPanelProps) {
  const [message, setMessage] = useState("");
  const { activeProject } = useProject();

  const [messages, setMessages] = useState<ChatMessage[]>(
    activeProject?.messages ?? []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Submit message and product image
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    const userMessage: ChatMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content: trimmedMessage,
    createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, userMessage]);

    setMessage("");
    setError("");
    setIsLoading(true);

    try {
      // Prepare image and message
      const formData = new FormData();

      formData.append("message", trimmedMessage);
      formData.append("image", selectedFile);

      // Send multipart request
      const response = await fetch("/api/chat", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to process your request."
        );
      }

      if (typeof data?.message !== "string") {
        throw new Error("Invalid response from server.");
      }

    const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.message,
        createdAt: new Date().toISOString(),
    };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <aside className="flex min-h-[480px] min-w-0 flex-col border-t border-border bg-surface p-6 lg:border-t-0 lg:border-l lg:p-8">
      {/* Heading */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Creative assistant
        </h2>

        <p className="mt-2 text-sm text-muted">
          What would you like to create with your product?
        </p>
      </div>

      {/* Conversation */}
      <div className="mt-8 flex-1 space-y-4">
        {/* Creative suggestions */}
        {messages.length === 0 && (
          <div className="space-y-3">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.title}
                type="button"
                onClick={() => setMessage(suggestion.prompt)}
                className="w-full rounded-xl border border-border p-4 text-left transition hover:border-primary hover:bg-background"
              >
                <p className="text-sm font-medium">
                  {suggestion.title}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {suggestion.description}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* User and assistant messages */}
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
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm break-words whitespace-pre-wrap ${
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

              {item.content}
            </div>
          </div>
        ))}

        {/* Creative clarification questions */}
        {messages.some((item) => item.role === "assistant") && (
            <ClarificationPanel
            prompt={messages[0].content}
            selectedFile={selectedFile}
            messages={messages}
            />
        )}

      {/* Loading indicator */}
        {isLoading && (
          <div
            role="status"
            className="animate-pulse text-sm text-muted"
          >
            Processing your request...
          </div>
        )}

        {/* Error message */}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

      {/* Message input */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-border p-4 focus-within:border-primary"
      >
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Describe your idea..."
          aria-label="Describe your creative idea"
          rows={3}
          className="w-full resize-none bg-transparent text-sm outline-none"
        />

        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-xs text-muted">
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