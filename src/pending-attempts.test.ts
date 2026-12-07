import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicationOperation } from "./mocks";
import { createPendingAttemptStore, PENDING_ATTEMPTS_STORAGE_KEY } from "./pending-attempts";

const processing = (operationId: string, announcementId: string): PublicationOperation => ({
  operationId,
  announcementId,
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "processing",
  version: 1,
});

beforeEach(() => {
  sessionStorage.clear();
});

describe("pending attempt store", () => {
  it("starts empty", () => {
    expect(createPendingAttemptStore(sessionStorage).getSnapshot()).toEqual([]);
  });

  it("persists attempts so a new store (after a refresh) sees them", () => {
    createPendingAttemptStore(sessionStorage).add({ announcementId: "ann-101", operationId: "op-1" });

    const afterRefresh = createPendingAttemptStore(sessionStorage);
    expect(afterRefresh.getSnapshot()).toEqual([{ announcementId: "ann-101", operationId: "op-1" }]);
  });

  it("ignores a repeated add of the same operation ID", () => {
    const store = createPendingAttemptStore(sessionStorage);
    store.add({ announcementId: "ann-101", operationId: "op-1" });
    const snapshot = store.getSnapshot();

    store.add({ announcementId: "ann-101", operationId: "op-1" });

    expect(store.getSnapshot()).toBe(snapshot);
  });

  it("removes only the attempts the service lists", () => {
    const store = createPendingAttemptStore(sessionStorage);
    store.add({ announcementId: "ann-101", operationId: "op-1" });
    store.add({ announcementId: "ann-102", operationId: "op-2" });

    store.removeListed([processing("op-1", "ann-101")]);

    expect(store.getSnapshot()).toEqual([{ announcementId: "ann-102", operationId: "op-2" }]);
    expect(createPendingAttemptStore(sessionStorage).getSnapshot()).toHaveLength(1);
  });

  it("keeps the same snapshot and stays quiet when nothing was removed", () => {
    const store = createPendingAttemptStore(sessionStorage);
    store.add({ announcementId: "ann-101", operationId: "op-1" });
    const snapshot = store.getSnapshot();
    const listener = vi.fn();
    store.subscribe(listener);

    store.removeListed([processing("op-9", "ann-103")]);

    expect(store.getSnapshot()).toBe(snapshot);
    expect(listener).not.toHaveBeenCalled();
  });

  it("forgets every attempt, in memory and in storage", () => {
    const store = createPendingAttemptStore(sessionStorage);
    store.add({ announcementId: "ann-101", operationId: "op-1" });

    store.clear();

    expect(store.getSnapshot()).toEqual([]);
    expect(createPendingAttemptStore(sessionStorage).getSnapshot()).toEqual([]);
  });

  it("notifies subscribers until they unsubscribe", () => {
    const store = createPendingAttemptStore(sessionStorage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.add({ announcementId: "ann-101", operationId: "op-1" });
    unsubscribe();
    store.add({ announcementId: "ann-102", operationId: "op-2" });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("recovers from corrupt or malformed stored data", () => {
    sessionStorage.setItem(PENDING_ATTEMPTS_STORAGE_KEY, "{not json");
    expect(createPendingAttemptStore(sessionStorage).getSnapshot()).toEqual([]);

    sessionStorage.setItem(
      PENDING_ATTEMPTS_STORAGE_KEY,
      JSON.stringify([{ announcementId: "ann-101", operationId: "op-1" }, { operationId: 5 }, "x"]),
    );
    expect(createPendingAttemptStore(sessionStorage).getSnapshot()).toEqual([
      { announcementId: "ann-101", operationId: "op-1" },
    ]);
  });
});
