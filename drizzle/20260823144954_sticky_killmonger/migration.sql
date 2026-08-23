PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_categories` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL UNIQUE,
	`icon` text NOT NULL,
	`type` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_categories`(`id`, `name`, `icon`, `type`) SELECT `id`, `name`, `icon`, `type` FROM `categories`;--> statement-breakpoint
DROP TABLE `categories`;--> statement-breakpoint
ALTER TABLE `__new_categories` RENAME TO `categories`;--> statement-breakpoint
PRAGMA foreign_keys=ON;