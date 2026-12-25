import { useState, useCallback } from "react";
import type { Conversation, ConversationMessage } from "@/types/conversation";
import {
  initialCreativeBrief,
  type CreativeBrief,
  type InstructionOverrides,
} from "@/types/creative";

type Snapshot = {
  title: string;
  useOriginal: boolean;
  messages: ConversationMessage[];
  references: File[];
  briefState: CreativeBrief;
  instructionOverrides: InstructionOverrides | null;
  confirmed: boolean;
  selectedMediaId: string | null;
  falConversationId: string | null;
};
type History = { past: Snapshot[]; current: Snapshot; future: Snapshot[] };

export function useEdits(
  project: Conversation | null,
  initialId: string | null,
  generating: boolean,
) {
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState<ConversationMessage | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    future: [],
    current: {
      useOriginal: project?.useOriginal ?? false,
      title: project?.title ?? "",
      messages: project?.messages ?? [],
      references:
        project?.draftReferences ??
        project?.messages.findLast((m) => m.role === "user")?.references ??
        [],
      briefState: project?.brief ?? initialCreativeBrief,
      instructionOverrides: project?.instructionOverrides ?? null,
      confirmed: !!project?.generationPrompt,
      selectedMediaId: initialId,
      falConversationId: project?.falConversationId ?? null,
    },
  }));
  const { past, current, future } = history;
  const edit = useCallback((patch: Partial<Snapshot>) => {
    setRevision((value) => value + 1);
    setHistory((previous) => {
      const { current, past } = previous;
      if (
        (Object.keys(patch) as (keyof Snapshot)[]).every(
          (k) => current[k] === patch[k],
        )
      )
        return previous;
      return {
        current: { ...current, ...patch },
        past: [...past.slice(-49), current],
        future: [],
      };
    });
  }, []);
  const locked = !!pending || preparing || confirming || generating;
  const undo = locked ? undefined : past.at(-1);
  const redo = locked ? undefined : future.at(-1);
  function travel(direction: "undo" | "redo") {
    const target = direction === "undo" ? undo : redo;
    if (!target) return;
    setRevision((value) => value + 1);
    // A remote thread cannot be rewound. Fork the next submission after an undo.
    const next =
      direction === "undo" &&
      (target.messages !== current.messages || !current.falConversationId)
        ? { ...target, falConversationId: null }
        : target;
    setHistory(
      direction === "undo"
        ? {
            past: past.slice(0, -1),
            current: next,
            future: [...future, current],
          }
        : {
            past: [...past, current],
            current: next,
            future: future.slice(0, -1),
          },
    );
  }
  return {
    current,
    approvalRevision: revision,
    edit,
    pending,
    setPending,
    preparing,
    setPreparing,
    confirming,
    setConfirming,
    canUndo: !!undo,
    canRedo: !!redo,
    travel,
    undo,
    redo,
  };
}
