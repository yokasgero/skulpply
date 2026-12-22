import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "esbuild";

const source = await readFile(new URL("../src/lib/dgateway.ts", import.meta.url), "utf8");
const { code } = await transform(source, { loader: "ts", format: "esm" });
const { verifyWebhookSignature } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

const secret = "test-webhook-secret";
const payload = '{"event":"payment.succeeded"}';
const signature = createHmac("sha256", secret).update(payload).digest("hex");

test("accepts a matching HMAC-SHA256 signature", async () => {
  assert.equal(await verifyWebhookSignature(payload, signature, secret), true);
});

test("accepts a sha256-prefixed matching signature", async () => {
  assert.equal(
    await verifyWebhookSignature(payload, `sha256=${signature}`, secret),
    true,
  );
});

test("rejects a mismatched payload or signature", async () => {
  assert.equal(
    await verifyWebhookSignature(`${payload} `, signature, secret),
    false,
  );
  assert.equal(
    await verifyWebhookSignature(payload, "a".repeat(64), secret),
    false,
  );
});

test("rejects missing secrets and malformed signatures", async () => {
  assert.equal(await verifyWebhookSignature(payload, signature, ""), false);
  assert.equal(
    await verifyWebhookSignature(payload, "not-a-signature", secret),
    false,
  );
});
