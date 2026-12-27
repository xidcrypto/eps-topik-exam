CREATE TABLE `page_views` (
	`id` varchar(36) NOT NULL,
	`visitor_hash` varchar(64) NOT NULL,
	`path` varchar(500) NOT NULL,
	`referrer` varchar(500),
	`device` varchar(40) NOT NULL,
	`browser` varchar(40) NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `page_views_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_stats` (
	`date_key` varchar(10) NOT NULL,
	`page_views` int unsigned NOT NULL DEFAULT 0,
	`unique_visitors` int unsigned NOT NULL DEFAULT 0,
	`attempts` int unsigned NOT NULL DEFAULT 0,
	`average_score` int unsigned,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `daily_stats_date_key` PRIMARY KEY(`date_key`)
);
--> statement-breakpoint
CREATE TABLE `announcements` (
	`id` varchar(36) NOT NULL,
	`title` varchar(200) NOT NULL,
	`body` text NOT NULL,
	`status` enum('draft','scheduled','published','hidden') NOT NULL DEFAULT 'draft',
	`starts_at` datetime(3),
	`ends_at` datetime(3),
	`created_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL,
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `page_views_created_idx` ON `page_views` (`created_at`);
--> statement-breakpoint
CREATE INDEX `page_views_path_idx` ON `page_views` (`path`);
--> statement-breakpoint
CREATE INDEX `page_views_visitor_created_idx` ON `page_views` (`visitor_hash`,`created_at`);
--> statement-breakpoint
CREATE INDEX `announcements_status_idx` ON `announcements` (`status`);
--> statement-breakpoint
CREATE INDEX `announcements_starts_idx` ON `announcements` (`starts_at`);
--> statement-breakpoint
ALTER TABLE `page_views` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
--> statement-breakpoint
ALTER TABLE `daily_stats` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
--> statement-breakpoint
ALTER TABLE `announcements` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
