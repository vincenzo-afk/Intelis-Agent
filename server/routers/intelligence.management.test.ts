import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "../routers";

const mocks = vi.hoisted(() => {
  const where = vi.fn();
  const set = vi.fn(() => ({ where }));
  return {
    db: { update: vi.fn(() => ({ set })), delete: vi.fn(() => ({ where })), insert: vi.fn(() => ({ values: vi.fn() })) },
    set,
    where,
    requireDb: vi.fn(),
    collectionBelongsToUser: vi.fn(),
    findConversation: vi.fn(),
    listConversations: vi.fn(),
    listConversationMessages: vi.fn(),
    deleteConversation: vi.fn(),
    findResearchTask: vi.fn(),
    listCollections: vi.fn(),
    listEntities: vi.fn(),
    listKnowledgeCandidates: vi.fn(),
    rankKnowledgeCandidates: vi.fn(),
    answerKnowledgeQuestion: vi.fn(),
    saveConversationMessage: vi.fn(),
    createConversation: vi.fn(),
    touchConversation: vi.fn(),
  };
});

vi.mock("../intelis/repository", () => ({
  collectionBelongsToUser: mocks.collectionBelongsToUser,
  createConversation: mocks.createConversation,
  deleteConversation: mocks.deleteConversation,
  findConversation: mocks.findConversation,
  findResearchTask: mocks.findResearchTask,
  listCollections: mocks.listCollections,
  listConversationMessages: mocks.listConversationMessages,
  listConversations: mocks.listConversations,
  listEntities: mocks.listEntities,
  listRecentFindings: vi.fn(),
  listRecentRuns: vi.fn(),
  listRecentTrends: vi.fn(),
  listResearchTasks: vi.fn(),
  listActiveTaskRuns: vi.fn(),
  requireDb: mocks.requireDb,
  saveConversationMessage: mocks.saveConversationMessage,
  listKnowledgeCandidates: mocks.listKnowledgeCandidates,
  taskDashboard: vi.fn(),
  touchConversation: mocks.touchConversation,
  updateTaskSchedule: vi.fn(),
}));
vi.mock("../_core/heartbeat", () => ({ createHeartbeatJob: vi.fn(), deleteHeartbeatJob: vi.fn(), updateHeartbeatJob: vi.fn() }));
vi.mock("../intelis/pipeline", () => ({ runResearchPipeline: vi.fn() }));
vi.mock("../intelis/groq", () => ({
  deriveTaskSignals: vi.fn(),
  rankKnowledgeCandidates: mocks.rankKnowledgeCandidates,
  answerKnowledgeQuestion: mocks.answerKnowledgeQuestion,
}));

const ctx = { user: { id: 1, openId: "test-user", role: "user", email: "owner@example.com" }, req: { headers: { cookie: "" } }, res: {} };
const caller = () => appRouter.createCaller(ctx as never);
const task = { id: 7, userId: 1, name: "Watch", cronExpression: "0 0 9 * * *", scheduleCronTaskUid: null, status: "active" };

describe("intelligence management procedures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireDb.mockResolvedValue(mocks.db);
    mocks.listCollections.mockResolvedValue([]);
    mocks.listEntities.mockResolvedValue([]);
    mocks.findResearchTask.mockResolvedValue(task);
  });

  it("renames an owned collection", async () => {
    mocks.collectionBelongsToUser.mockResolvedValue(true);
    await caller().intelligence.collections.update({ id: 3, name: "Renamed" });
    expect(mocks.collectionBelongsToUser).toHaveBeenCalledWith(3, 1);
    expect(mocks.set).toHaveBeenCalledWith({ name: "Renamed" });
  });

  it("refuses to change a collection owned by someone else", async () => {
    mocks.collectionBelongsToUser.mockResolvedValue(false);
    await expect(caller().intelligence.collections.update({ id: 3, name: "Nope" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.db.update).not.toHaveBeenCalled();
  });

  it("detaches tasks and entities before deleting a collection", async () => {
    mocks.collectionBelongsToUser.mockResolvedValue(true);
    await caller().intelligence.collections.remove({ id: 3 });
    expect(mocks.set).toHaveBeenCalledTimes(2);
    expect(mocks.set).toHaveBeenCalledWith({ collectionId: null });
    expect(mocks.db.delete).toHaveBeenCalledTimes(1);
  });

  it("deletes a followed entity", async () => {
    await caller().intelligence.entities.remove({ id: 5 });
    expect(mocks.db.delete).toHaveBeenCalledTimes(1);
    expect(mocks.listEntities).toHaveBeenCalledWith(1);
  });

  it("rejects filing an entity under a foreign collection", async () => {
    mocks.collectionBelongsToUser.mockResolvedValue(false);
    await expect(caller().intelligence.entities.create({ name: "Acme", entityType: "company", collectionId: 99 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.db.insert).not.toHaveBeenCalled();
  });

  it("clears the delivery email when email delivery is turned off", async () => {
    await caller().intelligence.tasks.update({ id: 7, values: { emailEnabled: false } });
    expect(mocks.set).toHaveBeenCalledWith(expect.objectContaining({ emailEnabled: false, deliveryEmail: null }));
  });

  it("rejects moving a task into a foreign collection", async () => {
    mocks.collectionBelongsToUser.mockResolvedValue(false);
    await expect(caller().intelligence.tasks.update({ id: 7, values: { collectionId: 99 } })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.db.update).not.toHaveBeenCalled();
  });
});

describe("Ask Mode conversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireDb.mockResolvedValue(mocks.db);
    mocks.listKnowledgeCandidates.mockResolvedValue([{ id: 1, title: "Finding", summary: "S", sourceUrl: "https://x.test", sourceName: "X" }]);
    mocks.rankKnowledgeCandidates.mockResolvedValue([1]);
    mocks.answerKnowledgeQuestion.mockResolvedValue({ answer: "Answer", citedFindingIds: [1] });
  });

  it("refuses to append to a conversation the caller does not own", async () => {
    mocks.findConversation.mockResolvedValue(null);
    await expect(caller().intelligence.ask.query({ question: "What changed?", conversationId: 12 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.saveConversationMessage).not.toHaveBeenCalled();
  });

  it("continues an owned conversation and bumps its recency", async () => {
    mocks.findConversation.mockResolvedValue({ id: 12, userId: 1, title: "t" });
    const result = await caller().intelligence.ask.query({ question: "What changed?", conversationId: 12 });
    expect(result).toMatchObject({ conversationId: 12, answer: "Answer", citations: [{ findingId: 1 }] });
    expect(mocks.createConversation).not.toHaveBeenCalled();
    expect(mocks.touchConversation).toHaveBeenCalledWith(12);
  });

  it("returns the message history of an owned conversation", async () => {
    mocks.findConversation.mockResolvedValue({ id: 12, userId: 1, title: "t" });
    mocks.listConversationMessages.mockResolvedValue([{ id: 1, role: "user", content: "q", citations: [] }]);
    const result = await caller().intelligence.ask.history({ conversationId: 12 });
    expect(mocks.findConversation).toHaveBeenCalledWith(12, 1);
    expect(result.messages).toHaveLength(1);
  });

  it("does not expose another user's conversation history", async () => {
    mocks.findConversation.mockResolvedValue(null);
    await expect(caller().intelligence.ask.history({ conversationId: 12 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.listConversationMessages).not.toHaveBeenCalled();
  });

  it("deletes an owned conversation", async () => {
    mocks.findConversation.mockResolvedValue({ id: 12, userId: 1, title: "t" });
    await expect(caller().intelligence.ask.removeConversation({ conversationId: 12 })).resolves.toEqual({ success: true });
    expect(mocks.deleteConversation).toHaveBeenCalledWith(12, 1);
  });
});
