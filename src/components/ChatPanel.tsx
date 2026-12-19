"use client";

import { useState, type FormEvent } from "react";

// Message structure
type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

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

export default function ChatPanel() {
  // React states
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Handle message submission
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    // Create user message
    const userMessage: ChatMessage = {
      role: "user",
      content: trimmedMessage,
    };

    // Display user message
    setMessages((previous) => [...previous, userMessage]);

    setMessage("");
    setError("");
    setIsLoading(true);

    try {
      // Send request to backend
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedMessage,
        }),
      });

      // Check HTTP status
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      // Read backend response
      const data = await response.json();

      if (typeof data?.message !== "string") {
        throw new Error("Invalid response from server.");
      }

      // Create assistant message
      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: data.message,
      };

      // Display assistant response
      setMessages((previous) => [...previous, assistantMessage]);
    } catch {
      setError("Could not get a response. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // Chat interface
  return (
    <aside className="flex min-h-[480px] min-w-0 flex-col border-t border-border bg-surface p-6 lg:border-t-0 lg:border-l lg:p-8">
      {/* Chat heading */}
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Creative assistant
        </h2>

        <p className="mt-2 text-sm text-muted">
          What would you like to create with your product?
        </p>
      </div>

      {/* Conversation area */}
      <div className="mt-8 flex-1 space-y-4">
        {/* Show suggestions when conversation is empty */}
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

        {/* Render user and assistant messages */}
        {messages.map((item, index) => (
          <div
            key={index}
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

        {/* Loading indicator */}
        {isLoading && (
          <div
            role="status"
            className="animate-pulse text-sm text-muted"
          >
            Getting a response...
          </div>
        )}

        {/* Error message */}
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

      {/* Message input form */}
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

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? "Sending..." : "Send ↑"}
          </button>
        </div>
      </form>
    </aside>
  );
}