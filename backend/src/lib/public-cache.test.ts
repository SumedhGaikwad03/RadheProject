import assert from "node:assert/strict";
import test from "node:test";
import { clearPublicCache, getOrSetPublicCache } from "./public-cache.js";

test("getOrSetPublicCache caches hits, deduplicates concurrent misses, and skips rejected loads", async () => {
  clearPublicCache();

  let callCount = 0;
  const loader = async () => {
    callCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { items: [callCount] };
  };

  // Concurrent calls share a single underlying loader invocation
  const [first, second] = await Promise.all([
    getOrSetPublicCache("test:site", loader, 5_000),
    getOrSetPublicCache("test:site", loader, 5_000),
  ]);

  assert.equal(callCount, 1);
  assert.deepEqual(first, { items: [1] });
  assert.deepEqual(second, { items: [1] });

  // Subsequent warm call hits cache without invoking loader
  const third = await getOrSetPublicCache("test:site", loader, 5_000);
  assert.equal(callCount, 1);
  assert.deepEqual(third, { items: [1] });

  // Clearing cache invalidates stored entry cleanly
  clearPublicCache();
  const fourth = await getOrSetPublicCache("test:site", loader, 5_000);
  assert.equal(callCount, 2);
  assert.deepEqual(fourth, { items: [2] });

  // Rejected loads are never cached
  clearPublicCache();
  let errorCount = 0;
  const failingLoader = async () => {
    errorCount += 1;
    throw new Error("DB error");
  };

  await assert.rejects(() => getOrSetPublicCache("test:fail", failingLoader, 5_000), /DB error/);
  await assert.rejects(() => getOrSetPublicCache("test:fail", failingLoader, 5_000), /DB error/);
  assert.equal(errorCount, 2);
});
