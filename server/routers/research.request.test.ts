import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "../routers";

const mocks = vi.hoisted(() => {
  const returning = vi.fn(async () => [{ id: 11 }]);
  const values = vi.fn(() => ({ returning }));
  return {
    db: { insert: vi.fn(() => ({ values })) },
    values,
    countRecentEmailRequests: vi.fn(),
    countRecentRuns: vi.fn(),
    findResearchTask: vi.fn(),
    runResearchPipeline: vi.fn(),
    deriveTaskSignals: vi.fn(),
  };
});

vi.mock("../intelis/repository", () => ({
  countRecentEmailRequests: mocks.countRecentEmailRequests,
  countRecentRuns: mocks.countRecentRuns,
  findResearchTask: mocks.findResearchTask,
  requireDb: vi.fn(async () => mocks.db),
  collectionBelongsToUser: vi.fn(),
  listCollections: vi.fn(),
  listEntities: vi.fn(),
  listResearchTasks: vi.fn(),
  listRecentFindings: vi.fn(),
  listRecentRuns: vi.fn(),
  listRecentTrends: vi.fn(),
  listActiveTaskRuns: vi.fn(),
  taskDashboard: vi.fn(),
  updateTaskSchedule: vi.fn(),
  findConversation: vi.fn(),
  listConversations: vi.fn(),
  listConversationMessages: vi.fn(),
  createConversation: vi.fn(),
  saveConversationMessage: vi.fn(),
  touchConversation: vi.fn(),
  deleteConversation: vi.fn(),
  listKnowledgeCandidates: vi.fn(),
  saveReport: vi.fn(),
}));
vi.mock("../_core/heartbeat", () => ({ createHeartbeatJob: vi.fn(), deleteHeartbeatJob: vi.fn(), updateHeartbeatJob: vi.fn() }));
vi.mock("../intelis/pipeline", () => ({ runResearchPipeline: mocks.runResearchPipeline }));
vi.mock("../intelis/groq", () => ({ deriveTaskSignals: mocks.deriveTaskSignals, rankKnowledgeCandidates: vi.fn(), answerKnowledgeQuestion: vi.fn() }));

const ctx = { user: { id: 9, openId: "public-visitor", role: "user" }, req: { headers: { cookie: "" } }, res: {} };
const caller = () => appRouter.createCaller(ctx as never);
const query = "Track open-weight model releases this week";

describe("anonymous research requests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.countRecentEmailRequests.mockResolvedValue(0);
    mocks.countRecentRuns.mockResolvedValue(0);
    mocks.deriveTaskSignals.mockResolvedValue({ keywords: ["llm"], topics: ["ai"] });
    mocks.findResearchTask.mockResolvedValue({ id: 11, userId: 9, emailEnabled: true });
    mocks.runResearchPipeline.mockResolvedValue({ runId: 4, findingCount: 3, sourceCount: 5 });
  });

  it("rejects an invalid email before doing any work", async () => {
    await expect(caller().intelligence.research.request({ query, email: "not-an-email" })).rejects.toThrow(/valid email/);
    expect(mocks.runResearchPipeline).not.toHaveBeenCalled();
  });

  it("rejects vague requests", async () => {
    await expect(caller().intelligence.research.request({ query: "news", email: "a@b.co" })).rejects.toThrow();
  });

  it("stops an email after three requests in a day", async () => {
    mocks.countRecentEmailRequests.mockResolvedValue(3);
    await expect(caller().intelligence.research.request({ query, email: "a@b.co" })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
    expect(mocks.runResearchPipeline).not.toHaveBeenCalled();
  });

  it("pauses everything once the daily run cap is reached", async () => {
    mocks.countRecentRuns.mockResolvedValue(10_000);
    await expect(caller().intelligence.research.request({ query, email: "a@b.co" })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("runs the pipeline and always emails the report to the requested address", async () => {
    const result = await caller().intelligence.research.request({ query, email: "Reader@Example.com" });
    expect(mocks.values).toHaveBeenCalledWith(expect.objectContaining({ emailEnabled: true, deliveryEmail: "reader@example.com", status: "archived", userId: 9 }));
    expect(mocks.runResearchPipeline).toHaveBeenCalledWith(expect.objectContaining({ id: 11 }), "manual", { alwaysEmail: true });
    expect(result).toMatchObject({ runId: 4, email: "reader@example.com" });
  });
});
