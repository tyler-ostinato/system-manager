import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const watchedRepos = sqliteTable("watched_repos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  path: text("path").notNull().unique(),
  label: text("label").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const kubeNamespaces = sqliteTable("kube_namespaces", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  namespace: text("namespace").notNull().unique(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

export const dockerContainers = sqliteTable("docker_containers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  containerName: text("container_name").notNull().unique(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
});

export const rcloneJobs = sqliteTable("rclone_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  sourcePath: text("source_path").notNull(),
  remoteTarget: text("remote_target").notNull(),
  mode: text("mode", { enum: ["sync", "copy"] })
    .notNull()
    .default("copy"),
  scheduleCron: text("schedule_cron"),
  stalenessHours: integer("staleness_hours"),
  filterRules: text("filter_rules"),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const rcloneRuns = sqliteTable("rclone_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobId: integer("job_id")
    .notNull()
    .references(() => rcloneJobs.id, { onDelete: "cascade" }),
  trigger: text("trigger", { enum: ["scheduled", "manual"] }).notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  finishedAt: integer("finished_at", { mode: "timestamp" }),
  status: text("status", { enum: ["running", "success", "failure"] }).notNull(),
  exitCode: integer("exit_code"),
  bytesTransferred: integer("bytes_transferred"),
  logExcerpt: text("log_excerpt"),
});

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
