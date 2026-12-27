CREATE TABLE `attempt_answers` (
	`attempt_id` varchar(36) NOT NULL,
	`question_id` varchar(36) NOT NULL,
	`option_id` varchar(36),
	`flagged` boolean NOT NULL DEFAULT false,
	`audio_plays` int unsigned NOT NULL DEFAULT 0,
	`locked` boolean NOT NULL DEFAULT false,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `attempt_answers_pk` PRIMARY KEY(`attempt_id`,`question_id`)
);
--> statement-breakpoint
CREATE TABLE `attempts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`package_id` varchar(36) NOT NULL,
	`package_title` varchar(200) NOT NULL,
	`mode` enum('simulation','practice') NOT NULL,
	`status` enum('in_progress','submitted','expired') NOT NULL DEFAULT 'in_progress',
	`config` json NOT NULL,
	`snapshot` json NOT NULL,
	`current_section` enum('reading','listening'),
	`section_started_at` datetime(3),
	`section_deadlines` json NOT NULL,
	`scores` json,
	`started_at` datetime(3) NOT NULL,
	`submitted_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_attempt_id_attempts_id_fk` FOREIGN KEY (`attempt_id`) REFERENCES `attempts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_package_id_packages_id_fk` FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `attempt_answers_attempt_idx` ON `attempt_answers` (`attempt_id`);--> statement-breakpoint
CREATE INDEX `attempts_user_idx` ON `attempts` (`user_id`);--> statement-breakpoint
CREATE INDEX `attempts_package_idx` ON `attempts` (`package_id`);--> statement-breakpoint
CREATE INDEX `attempts_status_idx` ON `attempts` (`status`);--> statement-breakpoint
CREATE INDEX `attempts_user_status_idx` ON `attempts` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `attempts_started_idx` ON `attempts` (`started_at`);--> statement-breakpoint
-- Explicit Hangul-safe collations for externally provisioned databases.
ALTER TABLE `attempts` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
--> statement-breakpoint
ALTER TABLE `attempt_answers` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
