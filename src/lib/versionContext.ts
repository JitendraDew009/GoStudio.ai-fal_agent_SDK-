import type { GeneratedMedia } from "../types/generation";
import type { ConversationMessage } from "../types/conversation";
import { resolveBrief } from "./resolveBrief";

// Keep the full transcript visible, but only replay this version's ancestry
// and new instructions that have not yet produced a version.
export function activeMessages(
  messages: ConversationMessage[],
  versions: GeneratedMedia[],
  id: string | null,
) {
  const selected = versions.find((v) => v.id === id)?.context;
  if (!selected) return messages;
  const active = new Set(selected.messageIds);
  const used = new Set(versions.flatMap((v) => v.context?.messageIds ?? []));
  return messages.filter((m) => active.has(m.id) || !used.has(m.id));
}

export function restoreVersion(
  messages: ConversationMessage[],
  versions: GeneratedMedia[],
  version: GeneratedMedia,
) {
  if (!version.context) return { instructionOverrides: null };
  const relevant = activeMessages(messages, versions, version.id);
  const brief = resolveBrief(version.context.brief, relevant);
  return {
    briefState: {
      ...brief,
      processed: messages.filter((m) => m.role === "user").length,
    },
    references: relevant.findLast((m) => m.role === "user")?.references ?? [],
    confirmed: false,
    instructionOverrides: version.context.instructionOverrides ?? null,
  };
}
