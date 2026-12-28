import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "esbuild";

const source = await readFile(
  new URL("../src/lib/brevo-verification.ts", import.meta.url),
  "utf8",
);
const { code } = await transform(source, { loader: "ts", format: "esm" });
const {
  isBrevoRateLimitError,
  computeNextDaySchedule,
  computeLinkExpiry,
  generateVerificationToken,
  LINK_VALIDITY_HOURS,
} = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

test("detects Brevo rate limit and quota errors", () => {
  assert.equal(isBrevoRateLimitError(429, ""), true);
  assert.equal(isBrevoRateLimitError(402, "Payment required"), true);
  assert.equal(
    isBrevoRateLimitError(400, '{"code":"too_many_requests","message":"Daily quota exceeded"}'),
    true,
  );
  assert.equal(
    isBrevoRateLimitError(403, "Credit limit reached for today"),
    true,
  );
  assert.equal(isBrevoRateLimitError(400, '{"message":"Invalid email"}'), false);
  assert.equal(isBrevoRateLimitError(200, "OK"), false);
});

test("schedules queued verification for the next UTC day at 06:00", () => {
  const now = new Date("2026-12-28T15:30:00.000Z");
  const next = computeNextDaySchedule(now);
  assert.equal(next.toISOString(), "2026-12-29T06:00:00.000Z");
});

test("sets link expiry to exactly 24 hours after being sent", () => {
  assert.equal(LINK_VALIDITY_HOURS, 24);
  const sentAt = new Date("2026-12-29T06:00:00.000Z");
  const expiresAt = computeLinkExpiry(sentAt);
  assert.equal(expiresAt.toISOString(), "2026-12-30T06:00:00.000Z");
});

test("generates URL-safe unique verification tokens", () => {
  const a = generateVerificationToken();
  const b = generateVerificationToken();
  assert.notEqual(a, b);
  assert.ok(/^[A-Za-z0-9_-]{40,}$/.test(a));
});
