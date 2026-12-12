CREATE TABLE `training_records` (
	`account` text NOT NULL,
	`record_key` text NOT NULL,
	`data` text NOT NULL,
	`version` integer NOT NULL,
	`modified` integer NOT NULL,
	PRIMARY KEY(`account`, `record_key`)
);
