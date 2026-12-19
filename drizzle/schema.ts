import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openId: text("openId").notNull().unique(),
  name: text("name"),
  email: text("email"),
  loginMethod: text("loginMethod"),
  role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()).notNull(),
  lastSignedIn: integer("lastSignedIn", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
});

export const researchCollections = sqliteTable("research_collections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").default("#6E82FB").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()).notNull(),
}, table => [index("collections_user_idx").on(table.userId)]);

export const researchTasks = sqliteTable("research_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  collectionId: integer("collectionId"),
  name: text("name").notNull(),
  naturalLanguageRequest: text("naturalLanguageRequest").notNull(),
  sources: text("sources", { mode: "json" }).$type<string[]>().notNull(),
  keywords: text("keywords", { mode: "json" }).$type<string[]>().notNull(),
  topics: text("topics", { mode: "json" }).$type<string[]>().notNull(),
  sourceFilters: text("sourceFilters", { mode: "json" }).$type<{ include?: string[]; exclude?: string[] }>().notNull(),
  cronExpression: text("cronExpression").notNull(),
  scheduleCronTaskUid: text("schedule_cron_task_uid"),
  executionProfile: text("executionProfile", { enum: ["scheduled", "high_throughput"] }).default("scheduled").notNull(),
  status: text("status", { enum: ["active", "paused", "archived"] }).default("active").notNull(),
  emailEnabled: integer("emailEnabled", { mode: "boolean" }).default(false).notNull(),
  deliveryEmail: text("deliveryEmail"),
  lastRunAt: integer("lastRunAt", { mode: "timestamp_ms" }),
  nextRunAt: integer("nextRunAt", { mode: "timestamp_ms" }),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()).notNull(),
}, table => [
  index("tasks_user_idx").on(table.userId),
  index("tasks_collection_idx").on(table.collectionId),
  index("tasks_schedule_uid_idx").on(table.scheduleCronTaskUid),
]);

export const followedEntities = sqliteTable("followed_entities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  collectionId: integer("collectionId"),
  name: text("name").notNull(),
  entityType: text("entityType", { enum: ["company", "person", "topic"] }).notNull(),
  aliases: text("aliases", { mode: "json" }).$type<string[]>().notNull(),
  status: text("status", { enum: ["active", "paused"] }).default("active").notNull(),
  lastObservedAt: integer("lastObservedAt", { mode: "timestamp_ms" }),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()).notNull(),
}, table => [index("entities_user_idx").on(table.userId), index("entities_collection_idx").on(table.collectionId)]);

export const entityChangeEvents = sqliteTable("entity_change_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entityId: integer("entityId").notNull(),
  taskId: integer("taskId").notNull(),
  runId: integer("runId").notNull(),
  userId: integer("userId").notNull(),
  changeType: text("changeType", { enum: ["new_signal", "updated_signal", "anomaly"] }).notNull(),
  evidenceSummary: text("evidenceSummary").notNull(),
  significance: integer("significance").notNull(),
  observedAt: integer("observedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("entity_changes_entity_idx").on(table.entityId), index("entity_changes_task_idx").on(table.taskId), index("entity_changes_run_idx").on(table.runId)]);

export const researchRuns = sqliteTable("research_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull(),
  userId: integer("userId").notNull(),
  trigger: text("trigger", { enum: ["scheduled", "manual", "retry"] }).notNull(),
  executionProfile: text("executionProfile", { enum: ["scheduled", "high_throughput"] }).notNull(),
  status: text("status", { enum: ["queued", "running", "completed", "failed", "partial"] }).default("queued").notNull(),
  currentStage: text("currentStage"),
  stageStates: text("stageStates", { mode: "json" }).$type<Record<string, { status: string; completedAt?: string; detail?: string }>>().notNull(),
  sourceCount: integer("sourceCount").default(0).notNull(),
  findingCount: integer("findingCount").default(0).notNull(),
  errorMessage: text("errorMessage"),
  startedAt: integer("startedAt", { mode: "timestamp_ms" }),
  completedAt: integer("completedAt", { mode: "timestamp_ms" }),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("runs_task_idx").on(table.taskId), index("runs_user_idx").on(table.userId)]);

export const researchFindings = sqliteTable("research_findings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: integer("runId").notNull(),
  taskId: integer("taskId").notNull(),
  userId: integer("userId").notNull(),
  title: text("title").notNull(),
  sourceUrl: text("sourceUrl").notNull(),
  sourceName: text("sourceName").notNull(),
  publishedAt: integer("publishedAt", { mode: "timestamp_ms" }),
  contentExcerpt: text("contentExcerpt").notNull(),
  summary: text("summary").notNull(),
  category: text("category").notNull(),
  entities: text("entities", { mode: "json" }).$type<{ name: string; type: string }[]>().notNull(),
  qualityScore: integer("qualityScore").notNull(),
  relevanceScore: integer("relevanceScore").notNull(),
  credibilityScore: integer("credibilityScore").notNull(),
  noveltyScore: integer("noveltyScore").notNull(),
  verificationStatus: text("verificationStatus", { enum: ["verified", "partially_verified", "unverified"] }).notNull(),
  fingerprint: text("fingerprint").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [
  index("findings_task_idx").on(table.taskId),
  index("findings_run_idx").on(table.runId),
  index("findings_fingerprint_idx").on(table.fingerprint),
]);

export const sourceSnapshots = sqliteTable("source_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull(),
  sourceUrl: text("sourceUrl").notNull(),
  contentHash: text("contentHash").notNull(),
  contentExcerpt: text("contentExcerpt").notNull(),
  changeSummary: text("changeSummary"),
  significantChange: integer("significantChange", { mode: "boolean" }).default(false).notNull(),
  observedAt: integer("observedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("snapshots_task_idx").on(table.taskId)]);

export const intelligenceTrends = sqliteTable("intelligence_trends", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  collectionId: integer("collectionId"),
  label: text("label").notNull(),
  category: text("category").notNull(),
  momentum: integer("momentum").notNull(),
  findingCount: integer("findingCount").notNull(),
  analysis: text("analysis").notNull(),
  status: text("status", { enum: ["emerging", "rising", "watching"] }).notNull(),
  detectedAt: integer("detectedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("trends_user_idx").on(table.userId), index("trends_collection_idx").on(table.collectionId)]);

export const intelligenceReports = sqliteTable("intelligence_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskId: integer("taskId").notNull(),
  runId: integer("runId").notNull(),
  userId: integer("userId").notNull(),
  title: text("title").notNull(),
  reportType: text("reportType", { enum: ["summary", "digest", "alert"] }).notNull(),
  content: text("content").notNull(),
  format: text("format", { enum: ["markdown", "html"] }).default("markdown").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("reports_task_idx").on(table.taskId), index("reports_run_idx").on(table.runId)]);

export const askConversations = sqliteTable("ask_conversations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId").notNull(),
  title: text("title").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).$onUpdate(() => new Date()).notNull(),
}, table => [index("conversations_user_idx").on(table.userId)]);

export const askMessages = sqliteTable("ask_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  conversationId: integer("conversationId").notNull(),
  role: text("role", { enum: ["user", "assistant"] }).notNull(),
  content: text("content").notNull(),
  citations: text("citations", { mode: "json" }).$type<{ findingId: number; title: string; url: string }[]>().notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("messages_conversation_idx").on(table.conversationId)]);

export const deliveryEvents = sqliteTable("delivery_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reportId: integer("reportId").notNull(),
  userId: integer("userId").notNull(),
  channel: text("channel", { enum: ["in_app", "email"] }).notNull(),
  recipient: text("recipient"),
  status: text("status", { enum: ["queued", "sent", "failed"] }).default("queued").notNull(),
  detail: text("detail"),
  sentAt: integer("sentAt", { mode: "timestamp_ms" }),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("delivery_report_idx").on(table.reportId), index("delivery_user_idx").on(table.userId)]);

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("userId"),
  action: text("action").notNull(),
  resourceType: text("resourceType").notNull(),
  resourceId: integer("resourceId"),
  detail: text("detail", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).default(sql`(unixepoch() * 1000)`).notNull(),
}, table => [index("audit_user_idx").on(table.userId), index("audit_resource_idx").on(table.resourceType, table.resourceId)]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ResearchTask = typeof researchTasks.$inferSelect;
export type ResearchRun = typeof researchRuns.$inferSelect;
export type ResearchFinding = typeof researchFindings.$inferSelect;
