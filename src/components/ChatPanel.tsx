"use client";

import { useState, type FormEvent } from "react";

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
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<string[]>([]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage) return;

    setMessages((previous) => [...previous, trimmedMessage]);

    setMessage("");
  }
    return (
    <aside className="flex min-h-[480px] min-w-0 flex-col border-t border-border bg-surface p-6 lg:border-t-0 lg:border-l lg:p-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Creative assistant
        </h2>

        <p className="mt-2 text-sm text-muted">
          What would you like to create with your product?
        </p>
      </div>

      <div className="mt-8 flex-1 space-y-4">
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

        {messages.map((item, index) => (
          <div key={index} className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm break-words whitespace-pre-wrap text-white">
              {item}
            </div>
          </div>
        ))}
      </div>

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
            disabled={!message.trim()}
            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send ↑
          </button>
        </div>
      </form>
    </aside>
  );
}