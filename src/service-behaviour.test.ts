// Documents how the supplied mock behaves, using fake timers and the real mock.
// The application design (docs/decisions/0004) relies on these behaviours.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnnouncementMockError, createAnnouncementMock } from "./mocks";

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("success scenario", () => {
  it("returns processing first and published once the duration has passed", async () => {
    const service = createAnnouncementMock();

    const publishing = service.publish("ann-101", "op-1");
    await vi.advanceTimersByTimeAsync(120);
    expect(await publishing).toMatchObject({ status: "processing", version: 1 });

    await vi.advanceTimersByTimeAsync(2_500);
    const status = service.getStatus("op-1");
    await vi.advanceTimersByTimeAsync(100);
    expect(await status).toMatchObject({ status: "published", version: 2 });
  });
});

describe("slow-response scenario", () => {
  it("delivers a stale processing response after the status already says published", async () => {
    const service = createAnnouncementMock();
    service.setScenario("slow-response");

    const publishing = service.publish("ann-101", "op-1");

    // Publication finishes after 1.5 s; the publish response is only due after 4.5 s.
    await vi.advanceTimersByTimeAsync(2_000);
    const status = service.getStatus("op-1");
    await vi.advanceTimersByTimeAsync(100);
    expect(await status).toMatchObject({ status: "published", version: 2 });

    await vi.advanceTimersByTimeAsync(3_000);
    expect(await publishing).toMatchObject({ status: "processing", version: 1 });
  });
});

describe("lost-response scenario", () => {
  it("rejects the first publish but keeps the operation; repeating the same ID creates no duplicate", async () => {
    const service = createAnnouncementMock();
    service.setScenario("lost-response");

    const first = service.publish("ann-101", "op-1").then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    );
    await vi.advanceTimersByTimeAsync(120);
    const outcome = await first;
    expect("error" in outcome && outcome.error).toBeInstanceOf(AnnouncementMockError);
    expect("error" in outcome && (outcome.error as AnnouncementMockError).code).toBe("RESPONSE_LOST");

    const repeated = service.publish("ann-101", "op-1");
    await vi.advanceTimersByTimeAsync(120);
    expect(await repeated).toMatchObject({ operationId: "op-1", status: "processing" });

    const list = service.listOperations();
    await vi.advanceTimersByTimeAsync(100);
    expect(await list).toHaveLength(1);
  });
});
