ALTER TABLE `attempts` MODIFY COLUMN `package_id` varchar(36);--> statement-breakpoint
ALTER TABLE `attempts` ADD `source_category_id` varchar(36);--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_source_category_id_categories_id_fk` FOREIGN KEY (`source_category_id`) REFERENCES `categories`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `attempts_source_category_idx` ON `attempts` (`source_category_id`);