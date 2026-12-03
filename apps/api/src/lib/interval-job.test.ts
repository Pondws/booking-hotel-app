import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { startIntervalJob } from "./interval-job";

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

describe("startIntervalJob", () => {
  beforeEach(() => mock.timers.enable({ apis: ["setInterval"] }));
  afterEach(() => mock.timers.reset());

  test("runs at once, then every interval, until stopped", async () => {
    let runs = 0;
    const stop = startIntervalJob("t", 1000, async () => {
      runs++;
    });
    await flush();
    assert.equal(runs, 1);

    mock.timers.tick(1000);
    await flush();
    mock.timers.tick(1000);
    await flush();
    assert.equal(runs, 3);

    stop();
    mock.timers.tick(5000);
    await flush();
    assert.equal(runs, 3);
  });

  test("skips a tick while the previous run is still going", async () => {
    let runs = 0;
    let finish = () => {};
    const stop = startIntervalJob("t", 1000, () => {
      runs++;
      return new Promise<void>((resolve) => {
        finish = resolve;
      });
    });
    mock.timers.tick(1000);
    mock.timers.tick(1000);
    await flush();
    assert.equal(runs, 1);

    finish();
    await flush();
    mock.timers.tick(1000);
    await flush();
    assert.equal(runs, 2);
    stop();
  });

  test("a failing run is logged and the job keeps going", async () => {
    const error = mock.method(console, "error", () => {});
    let runs = 0;
    const stop = startIntervalJob("t", 1000, async () => {
      runs++;
      throw new Error("boom");
    });
    await flush();
    mock.timers.tick(1000);
    await flush();
    assert.equal(runs, 2);
    assert.equal(error.mock.callCount(), 2);
    error.mock.restore();
    stop();
  });
});
