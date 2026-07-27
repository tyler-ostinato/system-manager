CREATE TABLE `docker_containers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`container_name` text NOT NULL,
	`enabled` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `docker_containers_container_name_unique` ON `docker_containers` (`container_name`);