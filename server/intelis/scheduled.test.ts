import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ authenticateRequest: vi.fn(), findTaskByScheduleUid: vi.fn(), runResearchPipeline: vi.fn() }));
vi.mock("../_core/sdk", () => ({ sdk: { authenticateRequest: mocks.authenticateRequest } }));
vi.mock("./repository", () => ({ findTaskByScheduleUid: mocks.findTaskByScheduleUid }));
vi.mock("./pipeline", () => ({ runResearchPipeline: mocks.runResearchPipeline }));

import { registerScheduledResearchHandler } from "./scheduled";

type Handler = (req: unknown, res: unknown) => Promise<unknown>;
function invoke() {
  let handler: Handler | undefined;
  registerScheduledResearchHandler({ post: (_path: string, fn: Handler) => { handler = fn; } } as never);
  const res = { statusCode: 200, body: undefined as unknown, status(code: number) { this.statusCode = code; return this; }, json(body: unknown) { this.body = body; return this; } };
  return handler!({ originalUrl: "/api/scheduled/research-run" }, res).then(() => res);
}

describe("scheduled research endpoint", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 403 (not 500) when the caller is unauthenticated", async () => {
    mocks.authenticateRequest.mockRejectedValue(new Error("Missing session cookie"));
    const res = await invoke();
    expect(res.statusCode).toBe(403);
    expect(mocks.runResearchPipeline).not.toHaveBeenCalled();
  });

  it("returns 403 for authenticated non-cron users", async () => {
    mocks.authenticateRequest.mockResolvedValue({ id: 1, isCron: false });
    expect((await invoke()).statusCode).toBe(403);
  });

  it("skips inactive tasks", async () => {
    mocks.authenticateRequest.mockResolvedValue({ isCron: true, taskUid: "t-1" });
    mocks.findTaskByScheduleUid.mockResolvedValue({ id: 3, status: "paused" });
    const res = await invoke();
    expect(res.body).toEqual({ ok: true, skipped: "orphan-or-inactive" });
    expect(mocks.runResearchPipeline).not.toHaveBeenCalled();
  });

  it("runs the pipeline for an active scheduled task", async () => {
    const task = { id: 3, status: "active" };
    mocks.authenticateRequest.mockResolvedValue({ isCron: true, taskUid: "t-1" });
    mocks.findTaskByScheduleUid.mockResolvedValue(task);
    mocks.runResearchPipeline.mockResolvedValue({ runId: 8, findingCount: 2 });
    const res = await invoke();
    expect(mocks.runResearchPipeline).toHaveBeenCalledWith(task, "scheduled");
    expect(res.body).toMatchObject({ ok: true, runId: 8 });
  });

  it("reports pipeline failures as 500", async () => {
    mocks.authenticateRequest.mockResolvedValue({ isCron: true, taskUid: "t-1" });
    mocks.findTaskByScheduleUid.mockResolvedValue({ id: 3, status: "active" });
    mocks.runResearchPipeline.mockRejectedValue(new Error("boom"));
    expect((await invoke()).statusCode).toBe(500);
  });
});
