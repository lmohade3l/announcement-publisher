// Scenario tests: our query layer against the real mock, with fake timers.
import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnnouncementMock, type AnnouncementScenario, type PublicationOperation } from "./mocks";
import { createPendingAttemptStore } from "./pending-attempts";
import { forgetConfirmedAttempts, operationsQueryOptions, publishMutationOptions } from "./publication-queries";
import { derivePublicationView } from "./publication-view";

const stops: Array<() => void> = [];

// Creates the app's data layer the way the real app does, without React.
const setup = (scenario: AnnouncementScenario = "success") => {
  const service = createAnnouncementMock();
  service.setScenario(scenario);
  const pendingAttempts = createPendingAttemptStore(sessionStorage);
  const queryClient = new QueryClient();
  const dependencies = { service, pendingAttempts, queryClient };

  const start = () => {
    const observer = new QueryObserver(queryClient, operationsQueryOptions(dependencies));
    const unsubscribe = observer.subscribe(() => undefined);
    stops.push(unsubscribe);
    return observer;
  };
  const publisher = new MutationObserver(queryClient, publishMutationOptions(dependencies));
  const publish = (announcementId: string, operationId: string) =>
    publisher.mutate({ announcementId, operationId }).catch(() => undefined);

  stops.push(forgetConfirmedAttempts(dependencies), () => queryClient.clear());
  return { service, pendingAttempts, queryClient, start, publish };
};

const statusOf = (
  observer: { getCurrentResult(): { data: readonly PublicationOperation[] | undefined } },
  id: string,
) => observer.getCurrentResult().data?.find((operation) => operation.operationId === id)?.status;

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.useRealTimers();
});

describe("success", () => {
  it("follows an operation by itself from processing to published, then stops polling", async () => {
    const { start, publish, service } = setup();
    const observer = start();
    await vi.advanceTimersByTimeAsync(200);

    void publish("ann-101", "op-1");
    await vi.advanceTimersByTimeAsync(500);
    expect(statusOf(observer, "op-1")).toBe("processing");

    await vi.advanceTimersByTimeAsync(4_000);
    expect(statusOf(observer, "op-1")).toBe("published");

    const calls = vi.spyOn(service, "listOperations");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(calls).not.toHaveBeenCalled();
  });
});

describe("slow-response", () => {
  it("shows published before the slow publish response arrives and keeps it afterwards", async () => {
    const { start, publish, pendingAttempts } = setup("slow-response");
    const observer = start();
    await vi.advanceTimersByTimeAsync(200);

    const publishing = publish("ann-101", "op-1");
    // Publication finishes after 1.5 s; the publish response is due after 4.5 s.
    await vi.advanceTimersByTimeAsync(2_800);
    expect(statusOf(observer, "op-1")).toBe("published");

    // The stale `processing` response arrives at 4.5 s and must not change the display.
    await vi.advanceTimersByTimeAsync(2_500);
    await publishing;
    expect(statusOf(observer, "op-1")).toBe("published");
    expect(pendingAttempts.getSnapshot()).toEqual([]);
  });
});

describe("lost-response", () => {
  it("learns the real outcome from the list without creating a second operation", async () => {
    const { start, publish, pendingAttempts } = setup("lost-response");
    const observer = start();
    await vi.advanceTimersByTimeAsync(200);

    void publish("ann-101", "op-1");
    await vi.advanceTimersByTimeAsync(600);
    expect(statusOf(observer, "op-1")).toBe("processing");
    expect(observer.getCurrentResult().data).toHaveLength(1);
    expect(pendingAttempts.getSnapshot()).toEqual([]);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(statusOf(observer, "op-1")).toBe("published");
    expect(observer.getCurrentResult().data).toHaveLength(1);
  });
});

describe("status-check-failure", () => {
  it("keeps retrying a failed read and recovers an operation started before a refresh", async () => {
    const { service, start } = setup("status-check-failure");
    // A previous page load sent this publish; its response was lost.
    void service.publish("ann-101", "op-1").catch(() => undefined);
    await vi.advanceTimersByTimeAsync(700);

    const observer = start(); // the page after a refresh
    await vi.advanceTimersByTimeAsync(150);
    const failing = observer.getCurrentResult();
    expect(failing.data).toBeUndefined();
    expect(failing.failureCount).toBeGreaterThan(0);
    expect(failing.isError).toBe(false);

    await vi.advanceTimersByTimeAsync(1_500);
    expect(statusOf(observer, "op-1")).toBe("processing");
  });
});

describe("overlapping", () => {
  it("keeps every announcement's own result whatever order they finish in", async () => {
    const { start, publish } = setup("overlapping");
    const observer = start();
    await vi.advanceTimersByTimeAsync(200);

    void publish("ann-101", "op-101");
    void publish("ann-102", "op-102");
    void publish("ann-103", "op-103");

    await vi.advanceTimersByTimeAsync(3_500); // ann-102 takes 2 s, the others 6 s and 10 s
    expect(statusOf(observer, "op-102")).toBe("published");
    expect(statusOf(observer, "op-101")).toBe("processing");
    expect(statusOf(observer, "op-103")).toBe("processing");

    await vi.advanceTimersByTimeAsync(9_000);
    expect(["op-101", "op-102", "op-103"].map((id) => statusOf(observer, id))).toEqual([
      "published", "published", "published",
    ]);
    expect(observer.getCurrentResult().data).toHaveLength(3);
  });
});

describe("explicit-rejection", () => {
  it("shows the rejection and a deliberate new attempt creates a separate operation", async () => {
    const { start, publish } = setup("explicit-rejection");
    const observer = start();
    await vi.advanceTimersByTimeAsync(200);

    void publish("ann-101", "op-1");
    await vi.advanceTimersByTimeAsync(800);
    const first = observer.getCurrentResult().data?.[0];
    expect(first).toMatchObject({ operationId: "op-1", status: "rejected" });

    void publish("ann-101", "op-2");
    await vi.advanceTimersByTimeAsync(800);
    expect(observer.getCurrentResult().data?.map((operation) => operation.operationId)).toEqual(["op-1", "op-2"]);
  });
});

describe("refresh", () => {
  it("never starts a publication by itself and keeps an unlisted attempt tracked", async () => {
    // A previous page load stored the attempt, but the service never received it.
    createPendingAttemptStore(sessionStorage).add({ announcementId: "ann-101", operationId: "op-lost" });

    const { start, service, pendingAttempts } = setup();
    const observer = start();
    await vi.advanceTimersByTimeAsync(10_000);

    expect(observer.getCurrentResult().data).toEqual([]);
    expect(pendingAttempts.getSnapshot()).toEqual([{ announcementId: "ann-101", operationId: "op-lost" }]);
    const list = service.listOperations();
    await vi.advanceTimersByTimeAsync(200);
    expect(await list).toEqual([]);
  });
});

describe("superseded list read", () => {
  // Seen in the browser with `overlapping`: a read that lists the operation is replaced by
  // a newer one, its result is discarded, and the announcement briefly looked unpublished.
  it("keeps an attempt tracked until a list that contains it is stored", async () => {
    const listed: PublicationOperation[] = [
      { operationId: "op-1", announcementId: "ann-101", createdAt: "2026-01-01T00:00:00.000Z", status: "processing", version: 1 },
    ];
    const replies = [
      { delay: 10, operations: [] }, // first read: the page has loaded
      { delay: 10, operations: listed }, // older read, replaced before it finishes
      { delay: 200, operations: listed }, // newer read, finishes later
    ];
    const service = {
      listOperations: () => {
        const reply = replies.shift();
        if (!reply) throw new Error("unexpected extra read");
        return new Promise<PublicationOperation[]>((resolve) =>
          setTimeout(() => resolve(reply.operations), reply.delay),
        );
      },
    };
    const queryClient = new QueryClient();
    const pendingAttempts = createPendingAttemptStore(sessionStorage);
    const dependencies = {
      service: service as unknown as ReturnType<typeof createAnnouncementMock>,
      pendingAttempts,
      queryClient,
    };
    const options = operationsQueryOptions(dependencies);
    const observer = new QueryObserver(queryClient, options);
    stops.push(observer.subscribe(() => undefined), forgetConfirmedAttempts(dependencies), () => queryClient.clear());
    await vi.advanceTimersByTimeAsync(50);

    pendingAttempts.add({ announcementId: "ann-101", operationId: "op-1" });
    const viewNow = () =>
      derivePublicationView({
        announcementId: "ann-101",
        operations: observer.getCurrentResult().data,
        checkFailed: false,
        pendingAttempts: pendingAttempts.getSnapshot(),
        sendingOperationIds: new Set(),
      }).kind;

    void queryClient.invalidateQueries({ queryKey: options.queryKey }); // the older read starts
    await vi.advanceTimersByTimeAsync(5);
    void queryClient.invalidateQueries({ queryKey: options.queryKey }); // the newer read replaces it
    await vi.advanceTimersByTimeAsync(50); // the older read has finished; its result was discarded
    expect(viewNow()).toBe("unconfirmed");

    await vi.advanceTimersByTimeAsync(200);
    expect(viewNow()).toBe("processing");
    expect(pendingAttempts.getSnapshot()).toEqual([]);
  });
});

describe("out-of-order list responses", () => {
  // The mock's list reads always take the same time, so they cannot overtake each other.
  // This stub makes an older read finish after a newer one to check what the library does.
  it("ignores an older list response that arrives after a newer one", async () => {
    const operation = (status: "processing" | "published"): PublicationOperation =>
      status === "processing"
        ? { operationId: "op-1", announcementId: "ann-101", createdAt: "2026-01-01T00:00:00.000Z", status, version: 1 }
        : {
            operationId: "op-1", announcementId: "ann-101", createdAt: "2026-01-01T00:00:00.000Z",
            status, version: 2, publicationId: "pub-1", publishedAt: "2026-01-01T00:00:02.000Z",
          };
    const replies = [
      { delay: 10, operations: [] }, // first read: the page has loaded
      { delay: 1_000, operations: [operation("processing")] }, // older read, slow, stale
      { delay: 100, operations: [operation("published")] }, // newer read, fast, fresh
    ];
    const service = {
      listOperations: () => {
        const reply = replies.shift();
        if (!reply) throw new Error("unexpected extra read");
        return new Promise<PublicationOperation[]>((resolve) =>
          setTimeout(() => resolve(reply.operations), reply.delay),
        );
      },
    };
    const queryClient = new QueryClient();
    const pendingAttempts = createPendingAttemptStore(sessionStorage);
    const options = operationsQueryOptions({
      service: service as unknown as ReturnType<typeof createAnnouncementMock>,
      pendingAttempts,
      queryClient,
    });
    const observer = new QueryObserver(queryClient, options);
    stops.push(observer.subscribe(() => undefined), () => queryClient.clear());

    await vi.advanceTimersByTimeAsync(50);
    void queryClient.invalidateQueries({ queryKey: options.queryKey }); // the older read starts
    await vi.advanceTimersByTimeAsync(50);
    void queryClient.invalidateQueries({ queryKey: options.queryKey }); // the newer read replaces it
    await vi.advanceTimersByTimeAsync(200);
    expect(statusOf(observer, "op-1")).toBe("published");

    await vi.advanceTimersByTimeAsync(1_500); // the older read finishes now
    expect(statusOf(observer, "op-1")).toBe("published");
  });
});
