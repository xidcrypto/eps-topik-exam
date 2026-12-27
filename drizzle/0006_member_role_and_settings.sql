-- Rename role student → member (MySQL enum swap via intermediate value).
ALTER TABLE `users` MODIFY COLUMN `role` ENUM('student','member','admin') NOT NULL DEFAULT 'student';
--> statement-breakpoint
UPDATE `users` SET `role` = 'member' WHERE `role` = 'student';
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` ENUM('member','admin') NOT NULL DEFAULT 'member';
