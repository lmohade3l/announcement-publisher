import type { PublicationOperation } from "./mocks";
import type { PendingAttempt } from "./pending-attempts";

type OperationOf<Status extends PublicationOperation["status"]> = Extract<
  PublicationOperation,
  { status: Status }
>;

// What the user is told about one announcement. See docs/decisions/0006.
export type PublicationView = { checkFailed: boolean } & (
  | { kind: "loading" }
  | { kind: "not-started" }
  | { kind: "sending"; operationId: string }
  | { kind: "unconfirmed"; operationId: string }
  | { kind: "processing"; operation: OperationOf<"processing"> }
  | { kind: "published"; operation: OperationOf<"published"> }
  | { kind: "rejected"; operation: OperationOf<"rejected"> }
);

export interface PublicationInputs {
  announcementId: string;
  // Last successfully read operations; undefined until the first successful read.
  operations: readonly PublicationOperation[] | undefined;
  // Whether the most recent status read failed (even if older data is available).
  checkFailed: boolean;
  pendingAttempts: readonly PendingAttempt[];
  // Operation IDs whose publish request is in flight right now.
  sendingOperationIds: ReadonlySet<string>;
}

const byCreatedAt = (a: PublicationOperation, b: PublicationOperation): number =>
  Date.parse(a.createdAt) - Date.parse(b.createdAt);

const newest = <T extends PublicationOperation>(operations: readonly T[]): T | undefined =>
  [...operations].sort(byCreatedAt).at(-1);

export const derivePublicationView = (inputs: PublicationInputs): PublicationView => {
  const { announcementId, operations, checkFailed, pendingAttempts, sendingOperationIds } = inputs;
  const own = (operations ?? []).filter((operation) => operation.announcementId === announcementId);
  const listedIds = new Set((operations ?? []).map((operation) => operation.operationId));

  const published = [...own.filter((operation) => operation.status === "published")].sort(byCreatedAt)[0];
  if (published?.status === "published") return { kind: "published", operation: published, checkFailed };

  const processing = newest(own.filter((operation) => operation.status === "processing"));
  if (processing?.status === "processing") return { kind: "processing", operation: processing, checkFailed };

  // An attempt we sent that the list does not show (yet).
  const unlisted = pendingAttempts.filter(
    (attempt) => attempt.announcementId === announcementId && !listedIds.has(attempt.operationId),
  );
  const lastUnlisted = unlisted.at(-1);
  if (lastUnlisted) {
    const kind = sendingOperationIds.has(lastUnlisted.operationId) ? "sending" : "unconfirmed";
    return { kind, operationId: lastUnlisted.operationId, checkFailed };
  }

  const rejected = newest(own.filter((operation) => operation.status === "rejected"));
  if (rejected?.status === "rejected") return { kind: "rejected", operation: rejected, checkFailed };

  return operations === undefined ? { kind: "loading", checkFailed } : { kind: "not-started", checkFailed };
};
