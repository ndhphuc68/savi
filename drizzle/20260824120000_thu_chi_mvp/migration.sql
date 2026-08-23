PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_accounts` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL,
	`opening_balance` integer DEFAULT 0 NOT NULL,
	`opening_balance_date` integer NOT NULL,
	`currency` text DEFAULT 'VND' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `__new_categories` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL UNIQUE,
	`icon` text NOT NULL,
	`type` text NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`archived_at` integer
);
--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY,
	`account_id` text NOT NULL,
	`category_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`note` text,
	`date` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_transactions_account_id_accounts_id_fk` FOREIGN KEY (`account_id`) REFERENCES `__new_accounts`(`id`),
	CONSTRAINT `fk_transactions_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `__new_categories`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_accounts`(`id`, `name`, `balance`, `opening_balance`, `opening_balance_date`, `currency`, `created_at`)
SELECT `id`, `name`, `balance`, `balance`, `created_at`, `currency`, `created_at` FROM `accounts`;--> statement-breakpoint
INSERT INTO `__new_categories`(`id`, `name`, `icon`, `type`, `is_system`, `archived_at`)
SELECT `id`, `name`, `icon`, `type`, CASE WHEN `name` IN ('Salary', 'Food', 'Transport', 'Shopping', 'Bills') THEN true ELSE false END, NULL FROM `categories`;--> statement-breakpoint
INSERT INTO `__new_transactions`(`id`, `account_id`, `category_id`, `type`, `amount`, `note`, `date`, `created_at`, `updated_at`)
SELECT `transactions`.`id`, `transactions`.`account_id`, `transactions`.`category_id`, CASE `categories`.`type` WHEN 'income' THEN 'income' ELSE 'expense' END, abs(`transactions`.`amount`), `transactions`.`note`, `transactions`.`date`, `transactions`.`created_at`, `transactions`.`updated_at`
FROM `transactions` LEFT JOIN `categories` ON `categories`.`id` = `transactions`.`category_id`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
DROP TABLE `accounts`;--> statement-breakpoint
DROP TABLE `categories`;--> statement-breakpoint
ALTER TABLE `__new_accounts` RENAME TO `accounts`;--> statement-breakpoint
ALTER TABLE `__new_categories` RENAME TO `categories`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
CREATE INDEX `transactions_date_idx` ON `transactions` (`date`);--> statement-breakpoint
CREATE INDEX `transactions_category_id_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `transactions_account_id_idx` ON `transactions` (`account_id`);--> statement-breakpoint
PRAGMA foreign_keys=ON;
