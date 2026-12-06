import { describe, expect, it } from "vitest";
import type { PublicationOperation } from "./mocks";
import { derivePublicationView, type PublicationInputs } from "./publication-view";

const base = { operationId: "", announcementId: "ann-101", createdAt: "2026-01-01T00:00:00.000Z" };

const processing = (operationId: string, createdAt = base.createdAt, announcementId = "ann-101"): PublicationOperation => ({
  ...base, operationId, createdAt, announcementId, status: "processing", version: 1,
});
const published = (operationId: string, createdAt = base.createdAt): PublicationOperation => ({
  ...base, operationId, createdAt, status: "published", version: 2,
  publicationId: `pub-${operationId}`, publishedAt: createdAt,
});
const rejected = (operationId: string, createdAt = base.createdAt): PublicationOperation => ({
  ...base, operationId, createdAt, status: "rejected", version: 2, reason: "declined",
});

const view = (overrides: Partial<PublicationInputs>) =>
  derivePublicationView({
    announcementId: "ann-101",
    operations: [],
    checkFailed: false,
    pendingAttempts: [],
    sendingOperationIds: new Set(),
    ...overrides,
  });

describe("derivePublicationView", () => {
  it("is loading until the list was read once, then not started", () => {
    expect(view({ operations: undefined }).kind).toBe("loading");
    expect(view({ operations: [] }).kind).toBe("not-started");
  });

  it("does not say 'not started' for an announcement we have sent an attempt for", () => {
    const pendingAttempts = [{ announcementId: "ann-101", operationId: "op-1" }];
    expect(view({ operations: undefined, pendingAttempts }).kind).toBe("unconfirmed");
  });

  it("shows sending while the request is in flight, unconfirmed afterwards", () => {
    const pendingAttempts = [{ announcementId: "ann-101", operationId: "op-1" }];
    expect(view({ pendingAttempts, sendingOperationIds: new Set(["op-1"]) })).toMatchObject({
      kind: "sending", operationId: "op-1",
    });
    expect(view({ pendingAttempts })).toMatchObject({ kind: "unconfirmed", operationId: "op-1" });
  });

  it("trusts the list over our own knowledge once the operation is listed", () => {
    const pendingAttempts = [{ announcementId: "ann-101", operationId: "op-1" }];
    const result = view({
      operations: [published("op-1")], pendingAttempts, sendingOperationIds: new Set(["op-1"]),
    });
    expect(result.kind).toBe("published");
  });

  it("keeps each announcement's result separate", () => {
    const operations = [published("op-1"), processing("op-2", base.createdAt, "ann-102")];
    expect(view({ announcementId: "ann-101", operations }).kind).toBe("published");
    expect(view({ announcementId: "ann-102", operations }).kind).toBe("processing");
    expect(view({ announcementId: "ann-103", operations }).kind).toBe("not-started");
  });

  it("prefers published over processing over an unlisted attempt over rejected", () => {
    const pendingAttempts = [{ announcementId: "ann-101", operationId: "op-3" }];
    const operations = [rejected("op-1"), processing("op-2"), published("op-4")];
    expect(view({ operations, pendingAttempts }).kind).toBe("published");
    expect(view({ operations: operations.slice(0, 2), pendingAttempts }).kind).toBe("processing");
    expect(view({ operations: operations.slice(0, 1), pendingAttempts }).kind).toBe("unconfirmed");
    expect(view({ operations: operations.slice(0, 1) }).kind).toBe("rejected");
  });

  it("shows the newest of several rejections", () => {
    const operations = [
      rejected("old", "2026-01-01T00:00:00.000Z"),
      rejected("new", "2026-01-01T00:00:05.000Z"),
    ];
    const result = view({ operations });
    expect(result.kind === "rejected" && result.operation.operationId).toBe("new");
  });

  it("carries the failed-check flag without changing the result", () => {
    expect(view({ operations: [published("op-1")], checkFailed: true })).toMatchObject({
      kind: "published", checkFailed: true,
    });
    expect(view({ operations: [], checkFailed: true })).toMatchObject({
      kind: "not-started", checkFailed: true,
    });
  });
});
