CREATE TABLE `ask_conversations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`title` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `conversations_user_idx` ON `ask_conversations` (`userId`);--> statement-breakpoint
CREATE TABLE `ask_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`conversationId` integer NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`citations` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `messages_conversation_idx` ON `ask_messages` (`conversationId`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer,
	`action` text NOT NULL,
	`resourceType` text NOT NULL,
	`resourceId` integer,
	`detail` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_user_idx` ON `audit_logs` (`userId`);--> statement-breakpoint
CREATE INDEX `audit_resource_idx` ON `audit_logs` (`resourceType`,`resourceId`);--> statement-breakpoint
CREATE TABLE `delivery_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reportId` integer NOT NULL,
	`userId` integer NOT NULL,
	`channel` text NOT NULL,
	`recipient` text,
	`status` text DEFAULT 'queued' NOT NULL,
	`detail` text,
	`sentAt` integer,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `delivery_report_idx` ON `delivery_events` (`reportId`);--> statement-breakpoint
CREATE INDEX `delivery_user_idx` ON `delivery_events` (`userId`);--> statement-breakpoint
CREATE TABLE `entity_change_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entityId` integer NOT NULL,
	`taskId` integer NOT NULL,
	`runId` integer NOT NULL,
	`userId` integer NOT NULL,
	`changeType` text NOT NULL,
	`evidenceSummary` text NOT NULL,
	`significance` integer NOT NULL,
	`observedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entity_changes_entity_idx` ON `entity_change_events` (`entityId`);--> statement-breakpoint
CREATE INDEX `entity_changes_task_idx` ON `entity_change_events` (`taskId`);--> statement-breakpoint
CREATE INDEX `entity_changes_run_idx` ON `entity_change_events` (`runId`);--> statement-breakpoint
CREATE TABLE `followed_entities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`collectionId` integer,
	`name` text NOT NULL,
	`entityType` text NOT NULL,
	`aliases` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`lastObservedAt` integer,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entities_user_idx` ON `followed_entities` (`userId`);--> statement-breakpoint
CREATE INDEX `entities_collection_idx` ON `followed_entities` (`collectionId`);--> statement-breakpoint
CREATE TABLE `intelligence_reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`taskId` integer NOT NULL,
	`runId` integer NOT NULL,
	`userId` integer NOT NULL,
	`title` text NOT NULL,
	`reportType` text NOT NULL,
	`content` text NOT NULL,
	`format` text DEFAULT 'markdown' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_task_idx` ON `intelligence_reports` (`taskId`);--> statement-breakpoint
CREATE INDEX `reports_run_idx` ON `intelligence_reports` (`runId`);--> statement-breakpoint
CREATE TABLE `intelligence_trends` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`collectionId` integer,
	`label` text NOT NULL,
	`category` text NOT NULL,
	`momentum` integer NOT NULL,
	`findingCount` integer NOT NULL,
	`analysis` text NOT NULL,
	`status` text NOT NULL,
	`detectedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trends_user_idx` ON `intelligence_trends` (`userId`);--> statement-breakpoint
CREATE INDEX `trends_collection_idx` ON `intelligence_trends` (`collectionId`);--> statement-breakpoint
CREATE TABLE `research_collections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`color` text DEFAULT '#6E82FB' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `collections_user_idx` ON `research_collections` (`userId`);--> statement-breakpoint
CREATE TABLE `research_findings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`runId` integer NOT NULL,
	`taskId` integer NOT NULL,
	`userId` integer NOT NULL,
	`title` text NOT NULL,
	`sourceUrl` text NOT NULL,
	`sourceName` text NOT NULL,
	`publishedAt` integer,
	`contentExcerpt` text NOT NULL,
	`summary` text NOT NULL,
	`category` text NOT NULL,
	`entities` text NOT NULL,
	`qualityScore` integer NOT NULL,
	`relevanceScore` integer NOT NULL,
	`credibilityScore` integer NOT NULL,
	`noveltyScore` integer NOT NULL,
	`verificationStatus` text NOT NULL,
	`fingerprint` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `findings_task_idx` ON `research_findings` (`taskId`);--> statement-breakpoint
CREATE INDEX `findings_run_idx` ON `research_findings` (`runId`);--> statement-breakpoint
CREATE INDEX `findings_fingerprint_idx` ON `research_findings` (`fingerprint`);--> statement-breakpoint
CREATE TABLE `research_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`taskId` integer NOT NULL,
	`userId` integer NOT NULL,
	`trigger` text NOT NULL,
	`executionProfile` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`currentStage` text,
	`stageStates` text NOT NULL,
	`sourceCount` integer DEFAULT 0 NOT NULL,
	`findingCount` integer DEFAULT 0 NOT NULL,
	`errorMessage` text,
	`startedAt` integer,
	`completedAt` integer,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `runs_task_idx` ON `research_runs` (`taskId`);--> statement-breakpoint
CREATE INDEX `runs_user_idx` ON `research_runs` (`userId`);--> statement-breakpoint
CREATE TABLE `research_tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` integer NOT NULL,
	`collectionId` integer,
	`name` text NOT NULL,
	`naturalLanguageRequest` text NOT NULL,
	`sources` text NOT NULL,
	`keywords` text NOT NULL,
	`topics` text NOT NULL,
	`sourceFilters` text NOT NULL,
	`cronExpression` text NOT NULL,
	`schedule_cron_task_uid` text,
	`executionProfile` text DEFAULT 'scheduled' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`emailEnabled` integer DEFAULT false NOT NULL,
	`deliveryEmail` text,
	`lastRunAt` integer,
	`nextRunAt` integer,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tasks_user_idx` ON `research_tasks` (`userId`);--> statement-breakpoint
CREATE INDEX `tasks_collection_idx` ON `research_tasks` (`collectionId`);--> statement-breakpoint
CREATE INDEX `tasks_schedule_uid_idx` ON `research_tasks` (`schedule_cron_task_uid`);--> statement-breakpoint
CREATE TABLE `source_snapshots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`taskId` integer NOT NULL,
	`sourceUrl` text NOT NULL,
	`contentHash` text NOT NULL,
	`contentExcerpt` text NOT NULL,
	`changeSummary` text,
	`significantChange` integer DEFAULT false NOT NULL,
	`observedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `snapshots_task_idx` ON `source_snapshots` (`taskId`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`openId` text NOT NULL,
	`name` text,
	`email` text,
	`loginMethod` text,
	`role` text DEFAULT 'user' NOT NULL,
	`createdAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`lastSignedIn` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_openId_unique` ON `users` (`openId`);