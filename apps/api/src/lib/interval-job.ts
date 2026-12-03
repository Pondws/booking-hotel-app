/**
 * Runs `task` now and then every `intervalMs`, in-process. A run that is still going when the next tick
 * fires is not overlapped (that tick is skipped), a failure is logged and never crashes the server, and the
 * timer is unref'd so it never keeps the process alive. Returns a function that stops the job.
 */
export function startIntervalJob(name: string, intervalMs: number, task: () => Promise<void>): () => void {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await task();
    } catch (err) {
      console.error(`[job:${name}] failed:`, err);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(() => void tick(), intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
