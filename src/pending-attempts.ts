import type { PublicationOperation } from "./mocks";

// An attempt we have sent (or are about to send) to the service. The service cannot
// tell us that a response was lost, so we remember the operation ID ourselves: it lets
// us retry with the same ID instead of creating a duplicate publication (ADR 0004).
export interface PendingAttempt {
  announcementId: string;
  operationId: string;
}

export interface PendingAttemptStore {
  // Stable between changes, as `useSyncExternalStore` requires.
  getSnapshot(): readonly PendingAttempt[];
  subscribe(listener: () => void): () => void;
  add(attempt: PendingAttempt): void;
  // The service listing an operation confirms the attempt, so we stop tracking it.
  removeListed(operations: readonly PublicationOperation[]): void;
  // Forget everything, for when the service itself has been reset.
  clear(): void;
}

export const PENDING_ATTEMPTS_STORAGE_KEY = "announcement-publisher:pending-attempts:v1";

const isPendingAttempt = (value: unknown): value is PendingAttempt =>
  typeof value === "object" &&
  value !== null &&
  "announcementId" in value &&
  typeof value.announcementId === "string" &&
  "operationId" in value &&
  typeof value.operationId === "string";

const readAttempts = (storage: Pick<Storage, "getItem">): PendingAttempt[] => {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(PENDING_ATTEMPTS_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isPendingAttempt) : [];
  } catch {
    // Corrupt data must not break the app; the service is still the source of truth.
    return [];
  }
};

export const createPendingAttemptStore = (
  storage: Pick<Storage, "getItem" | "setItem">,
): PendingAttemptStore => {
  let attempts: readonly PendingAttempt[] = readAttempts(storage);
  const listeners = new Set<() => void>();

  const commit = (next: readonly PendingAttempt[]): void => {
    attempts = next;
    storage.setItem(PENDING_ATTEMPTS_STORAGE_KEY, JSON.stringify(next));
    listeners.forEach((listener) => listener());
  };

  return {
    getSnapshot: () => attempts,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    add: (attempt) => {
      // Retrying an attempt reuses its ID, so it is already tracked.
      if (attempts.some((entry) => entry.operationId === attempt.operationId)) return;
      commit([...attempts, { announcementId: attempt.announcementId, operationId: attempt.operationId }]);
    },
    removeListed: (operations) => {
      const listedIds = new Set(operations.map((operation) => operation.operationId));
      const remaining = attempts.filter((attempt) => !listedIds.has(attempt.operationId));
      if (remaining.length !== attempts.length) commit(remaining);
    },
    clear: () => {
      if (attempts.length > 0) commit([]);
    },
  };
};
