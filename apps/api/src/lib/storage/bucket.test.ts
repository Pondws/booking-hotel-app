import assert from "node:assert/strict";
import { test } from "node:test";
import { bucketProblem } from "./bucket";

test("each environment has its own bucket", () => {
  assert.equal(bucketProblem("images-dev", "development"), null);
  assert.equal(bucketProblem("images-dev", "test"), null);
  assert.equal(bucketProblem("images-stg", "development"), null);
  assert.equal(bucketProblem("images-stg", "production"), null);
  assert.equal(bucketProblem("images-prod", "production"), null);
});

test("a dev machine can't write into production, nor production into dev", () => {
  assert.match(bucketProblem("images-prod", "development") ?? "", /NODE_ENV=production/);
  assert.match(bucketProblem("images-prod", "test") ?? "", /NODE_ENV=production/);
  assert.match(bucketProblem("images-dev", "production") ?? "", /-dev/);
});

test("a bucket without an environment suffix is rejected", () => {
  for (const name of ["images", "images-production", "Images-dev", "-dev", "images_dev"]) {
    assert.notEqual(bucketProblem(name, "development"), null, name);
  }
});
