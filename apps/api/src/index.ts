import { app } from "./app";
import { env } from "./env";
import { startIntervalJob } from "./lib/interval-job";
import { deleteOrphanImages } from "./services/image-cleanup.service";
import { runMaintenance } from "./services/maintenance.service";

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
  console.log(`CORS web origins: ${env.WEB_ORIGINS.join(", ")}`);
  console.log(`CORS admin origins: ${env.ADMIN_ORIGINS.join(", ")}`);

  if (env.MAINTENANCE_INTERVAL_MS > 0) {
    startIntervalJob("maintenance", env.MAINTENANCE_INTERVAL_MS, async () => {
      const r = await runMaintenance();
      if (r.expiredHolds + r.deletedSessions + r.deletedResetTokens + r.refundedPayments > 0) {
        console.log(
          `[job:maintenance] expired ${r.expiredHolds} hold(s), deleted ${r.deletedSessions} session(s) ` +
            `and ${r.deletedResetTokens} reset token(s), refunded ${r.refundedPayments} stranded payment(s)`,
        );
      }
    });
  }

  if (env.IMAGE_CLEANUP_INTERVAL_MS > 0) {
    startIntervalJob("image-cleanup", env.IMAGE_CLEANUP_INTERVAL_MS, async () => {
      const deleted = await deleteOrphanImages();
      if (deleted > 0) console.log(`[job:image-cleanup] deleted ${deleted} unused image(s)`);
    });
  }
});
