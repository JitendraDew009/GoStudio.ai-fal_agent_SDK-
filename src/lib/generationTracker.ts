import { randomUUID } from "node:crypto";

type TrackedGeneration = {
  requestId: string;
  ownerId: string;
  createdAt: number;
  expiresAt: number;
};

// Development-only generation tracking
const GENERATION_TTL = 60 * 60 * 1000;

const MAX_TRACKED_GENERATIONS = 100;

const globalTracker = globalThis as typeof globalThis & {
  productStudioGenerations?: Map<
    string,
    TrackedGeneration
  >;
};

// Preserve tracking across development hot reloads
const generations =
  globalTracker.productStudioGenerations ??
  new Map<string, TrackedGeneration>();

globalTracker.productStudioGenerations = generations;

// Remove expired generation records
function cleanExpiredGenerations(): void {
  const now = Date.now();

  for (const [key, generation] of generations) {
    if (generation.expiresAt <= now) {
      generations.delete(key);
    }
  }
}

// Create anonymous browser session identifier
export function createGenerationOwner(): string {
  return randomUUID();
}

// Register a submitted generation
export function registerGeneration(
  requestId: string,
  ownerId: string
): void {
  if (!requestId.trim() || !ownerId.trim()) {
    throw new Error(
      "Invalid generation tracking information."
    );
  }

  cleanExpiredGenerations();

  const existing = generations.get(requestId);

  if (existing && existing.ownerId !== ownerId) {
    throw new Error(
      "Generation ownership mismatch."
    );
  }

  if (
    !existing &&
    generations.size >= MAX_TRACKED_GENERATIONS
  ) {
    throw new Error(
      "Generation tracking capacity reached."
    );
  }

  const now = Date.now();

  generations.set(requestId, {
    requestId,
    ownerId,
    createdAt: now,
    expiresAt: now + GENERATION_TTL,
  });
}

// Verify generation ownership
export function canAccessGeneration(
  requestId: string,
  ownerId: string
): boolean {
  cleanExpiredGenerations();

  const generation = generations.get(requestId);

  if (!generation) {
    return false;
  }

  return generation.ownerId === ownerId;
}

// Count active tracked records
export function getTrackedGenerationCount(): number {
  cleanExpiredGenerations();

  return generations.size;
}