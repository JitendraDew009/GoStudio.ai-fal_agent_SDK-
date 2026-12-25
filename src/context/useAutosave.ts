import { activeMessages } from "@/lib/versionContext";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProject } from "./ProjectContext";
import type { useEdits } from "./useEdits";
import { saveConversation } from "@/lib/conversationService";
import {
  buildDraftGenerationPrompt,
  extractRefinements,
} from "@/lib/promptBuilder";
import { isBriefComplete } from "@/lib/clarification";
import { resolveBrief } from "@/lib/resolveBrief";
import type { Conversation } from "@/types/conversation";

export function useAutosave(
  current: ReturnType<typeof useEdits>["current"],
  generatedMedia: Conversation["generatedMedia"],
  initialPrompt: string,
) {
  const { selectedFile, activeProject } = useProject();
  const [message, setMessage] = useState(activeProject?.draft ?? initialPrompt);
  const [identity] = useState(() => ({
    id: activeProject?.id ?? (selectedFile ? crypto.randomUUID() : ""),
    createdAt:
      activeProject?.createdAt ??
      (selectedFile ? new Date().toISOString() : ""),
  }));
  const snapshot = useMemo<Conversation | null>(() => {
    if (!selectedFile) return null;
    const {
      messages,
      briefState,
      confirmed,
      selectedMediaId,
      references,
      falConversationId,
      instructionOverrides,
    } = current;
    const video = selectedFile.type.startsWith("video/");
    const brief =
      video || (!messages.length && !briefState.platform)
        ? null
        : resolveBrief(briefState, messages);
    const generationPrompt = video
      ? messages
          .filter((m) => m.role === "user")
          .map((m, i) => i + 1 + ". " + m.content)
          .join("\n") || null
      : confirmed && brief && isBriefComplete(brief)
        ? buildDraftGenerationPrompt(
            brief,
            extractRefinements(
              activeMessages(messages, generatedMedia, selectedMediaId),
            ),
            instructionOverrides,
          )
        : null;
    return {
      ...identity,
      updatedAt: identity.createdAt,
      title:
        current.title ||
        messages[0]?.content.trim().slice(0, 60) ||
        selectedFile.name.replace(/\.[^.]+$/, "") ||
        "Untitled project",
      productImage: selectedFile,
      useOriginal: current.useOriginal,
      generatedMedia,
      selectedGenerationId: selectedMediaId,
      messages,
      brief,
      generationPrompt,
      instructionOverrides,
      falConversationId,
      draft: message,
      draftReferences: references,
    };
  }, [current, generatedMedia, identity, message, selectedFile]);
  const [initial] = useState(snapshot);
  const [saved, setSaved] = useState(
    activeProject && !activeProject.sample ? snapshot : null,
  );
  const [failure, setFailure] = useState<Conversation | null>(null);
  const [saveError, setSaveError] = useState("");
  const [writing, setWriting] = useState<Conversation | null>(null);
  const queue = useRef<{ record: Conversation; done: Promise<boolean> } | null>(
    null,
  );
  const sample = activeProject?.sample && initial === snapshot && !saved;
  const dirty = !!snapshot && snapshot !== saved && !sample;
  const save = useCallback(
    (manual = false) => {
      if (!snapshot || (!dirty && !manual) || snapshot === saved)
        return Promise.resolve(true);
      if (queue.current?.record === snapshot) return queue.current.done;
      setWriting(snapshot);
      setFailure(null);
      const write = async () => {
        try {
          const savedConversation = await saveConversation(snapshot);
          setSaved(snapshot);
          setSaveError("");
          window.dispatchEvent(new CustomEvent("studio-saved", { detail: savedConversation }));
          return true;
        } catch (error) {
          setFailure(snapshot);
          setSaveError(
            error instanceof Error ? error.message : "Could not save the project.",
          );
          return false;
        } finally {
          if (queue.current?.record === snapshot) {
            queue.current = null;
            setWriting(null);
          }
        }
      };
      // Serialize writes so a slower previous revision can never overwrite a later edit.
      const done = (queue.current?.done ?? Promise.resolve(true)).then(write);
      queue.current = { record: snapshot, done };
      return done;
    },
    [snapshot, dirty, saved],
  );
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => void save(), 750);
    const flush = () => {
      if (document.hidden) void save();
    };
    function warn(e: BeforeUnloadEvent) {
      void save();
      e.preventDefault();
      e.returnValue = true;
    }
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, save]);
  const label =
    writing && writing === snapshot
      ? "Saving…"
      : failure && failure === snapshot
        ? "Retry save"
        : sample
          ? "Sample"
          : dirty
            ? "Unsaved"
            : "Saved";
  return {
    title: snapshot?.title ?? "",
    save,
    label,
    error: saveError,
    message,
    setMessage,
    projectId: identity.id,
    dirty,
  };
}
