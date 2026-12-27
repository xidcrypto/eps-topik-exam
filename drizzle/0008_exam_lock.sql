ALTER TABLE `attempts` ADD `device_token_hash` varchar(64);
--> statement-breakpoint
ALTER TABLE `attempts` ADD `violation_count` int unsigned NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `attempts` ADD `violations` json NOT NULL DEFAULT (JSON_ARRAY());
