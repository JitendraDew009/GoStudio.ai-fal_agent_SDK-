import type { Conversation } from "@/types/conversation";

// A missing cloud record that was once synced may have been deleted on
// another device. Keep the local bytes for recovery, but do not resurrect it.
export function shouldUploadMissingProject(project: Pick<Conversation, "cloudSyncedAt" | "productImageStoragePath">) {
  return !project.cloudSyncedAt && !project.productImageStoragePath;
}

// Share overlapping history reads without caching stale results after completion.
export function singleFlight<T>(read: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    if (pending) return pending;
    pending = read().finally(() => { pending = undefined; });
    return pending;
  };
}
