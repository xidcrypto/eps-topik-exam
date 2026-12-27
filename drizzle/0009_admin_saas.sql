ALTER TABLE `questions` ADD `deleted_at` datetime(3);
--> statement-breakpoint
ALTER TABLE `packages` ADD `deleted_at` datetime(3);
--> statement-breakpoint
ALTER TABLE `media` ADD `deleted_at` datetime(3);
--> statement-breakpoint
CREATE INDEX `questions_deleted_idx` ON `questions` (`deleted_at`);
--> statement-breakpoint
CREATE INDEX `questions_status_deleted_idx` ON `questions` (`status`,`deleted_at`);
--> statement-breakpoint
CREATE INDEX `packages_deleted_idx` ON `packages` (`deleted_at`);
--> statement-breakpoint
CREATE INDEX `media_deleted_idx` ON `media` (`deleted_at`);
--> statement-breakpoint
CREATE INDEX `attempts_status_started_idx` ON `attempts` (`status`,`started_at`);
--> statement-breakpoint
CREATE INDEX `attempts_submitted_idx` ON `attempts` (`submitted_at`);
--> statement-breakpoint
CREATE INDEX `users_role_created_idx` ON `users` (`role`,`created_at`);
--> statement-breakpoint
CREATE INDEX `users_role_active_idx` ON `users` (`role`,`active`);
--> statement-breakpoint
CREATE TABLE `question_revisions` (
	`id` varchar(36) NOT NULL,
	`question_id` varchar(36) NOT NULL,
	`actor_id` varchar(36),
	`snapshot` json NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `question_revisions_id` PRIMARY KEY(`id`)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
--> statement-breakpoint
ALTER TABLE `question_revisions` ADD CONSTRAINT `question_revisions_question_id_questions_id_fk` FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `question_revisions` ADD CONSTRAINT `question_revisions_actor_id_users_id_fk` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX `question_revisions_question_idx` ON `question_revisions` (`question_id`,`created_at`);
