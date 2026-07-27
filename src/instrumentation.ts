export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { runMigrations } = await import("@/server/db/client");
  runMigrations();

  const { initScheduler } = await import("@/server/rclone/scheduler");
  await initScheduler();
}
