import type { PersistedConversation, StoredAsset } from "@/types/persistedProject";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function storedAsset(value: unknown): value is StoredAsset {
  return (
    record(value) &&
    typeof value.path === "string" &&
    value.path.length <= 512 &&
    typeof value.name === "string" &&
    value.name.length <= 512 &&
    typeof value.type === "string" &&
    imageTypes.has(value.type) &&
    typeof value.size === "number" &&
    Number.isSafeInteger(value.size) &&
    value.size > 0 &&
    value.size <= 4_000_000 &&
    (value.lastModified === undefined ||
      (typeof value.lastModified === "number" &&
        Number.isSafeInteger(value.lastModified) &&
        value.lastModified >= 0))
  );
}

function hasNoUrlFields(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(hasNoUrlFields);
  if (!record(value)) return true;
  if ("url" in value || "signedUrl" in value || "signedURL" in value)
    return false;
  return Object.values(value).every(hasNoUrlFields);
}

function storedMessage(value: unknown) {
  if (
    !record(value) ||
    typeof value.id !== "string" ||
    (value.role !== "user" && value.role !== "assistant") ||
    typeof value.content !== "string" ||
    typeof value.createdAt !== "string"
  )
    return false;
  return (
    value.references === undefined ||
    (Array.isArray(value.references) &&
      value.references.length <= 3 &&
      value.references.every(storedAsset))
  );
}

function instructionOverrides(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.originalPrompt === "string" &&
    value.originalPrompt.trim().length > 0 &&
    value.originalPrompt.length <= 10000 &&
    Array.isArray(value.refinements) &&
    value.refinements.length <= 500 &&
    value.refinements.every(
      (instruction) =>
        typeof instruction === "string" && instruction.length <= 10000,
    )
  );
}

function storedMedia(value: unknown) {
  return (
    record(value) &&
    typeof value.id === "string" &&
    value.type === "image" &&
    typeof value.storagePath === "string" &&
    typeof value.storageSize === "number" &&
    Number.isSafeInteger(value.storageSize) &&
    value.storageSize > 0 &&
    value.storageSize <= 4_000_000 &&
    (value.fileName === undefined || typeof value.fileName === "string") &&
    (value.mimeType === undefined ||
      (typeof value.mimeType === "string" && imageTypes.has(value.mimeType))) &&
    (value.context === undefined ||
      (record(value.context) &&
        (value.context.instructionOverrides === undefined ||
          value.context.instructionOverrides === null ||
          instructionOverrides(value.context.instructionOverrides)))) &&
    !("url" in value) &&
    !("blob" in value)
  );
}

export function isPersistedConversation(
  value: unknown,
): value is PersistedConversation {
  if (
    !record(value) ||
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    value.title.length > 200 ||
    typeof value.createdAt !== "string" ||
    typeof value.updatedAt !== "string" ||
    !storedAsset(value.productImage) ||
    !Array.isArray(value.messages) ||
    value.messages.length > 500 ||
    !value.messages.every(storedMessage) ||
    !Array.isArray(value.generatedMedia) ||
    value.generatedMedia.length > 100 ||
    !value.generatedMedia.every(storedMedia)
  )
    return false;
  return (
    hasNoUrlFields(value) &&
    (value.instructionOverrides === undefined ||
      value.instructionOverrides === null ||
      instructionOverrides(value.instructionOverrides)) &&
    (value.draftReferences === undefined ||
      (Array.isArray(value.draftReferences) &&
        value.draftReferences.length <= 3 &&
        value.draftReferences.every(storedAsset)))
  );
}
