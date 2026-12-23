import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "esbuild";

const source = await readFile(
  new URL("../src/lib/opportunity-entitlements.ts", import.meta.url),
  "utf8",
);
const { code } = await transform(source, { loader: "ts", format: "esm" });
const { hasActiveBasketSubscription } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

test("monthly subscription expires at the next calendar month", () => {
  const payment = {
    purpose: "basket_monthly",
    status: "succeeded",
    created_at: "2026-01-31T12:00:00.000Z",
  };

  assert.equal(
    hasActiveBasketSubscription([payment], new Date("2026-02-28T11:59:59.999Z")),
    true,
  );
  assert.equal(
    hasActiveBasketSubscription([payment], new Date("2026-02-28T12:00:00.000Z")),
    false,
  );
});

test("annual subscriptions last twelve calendar months", () => {
  const payment = {
    purpose: "basket_yearly",
    status: "succeeded",
    created_at: "2026-02-28T12:00:00.000Z",
  };

  assert.equal(
    hasActiveBasketSubscription([payment], new Date("2027-02-28T11:59:59.999Z")),
    true,
  );
  assert.equal(
    hasActiveBasketSubscription([payment], new Date("2027-02-28T12:00:00.000Z")),
    false,
  );
});

test("failed, refunded, invalid, and future payments do not grant access", () => {
  const now = new Date("2026-03-01T00:00:00.000Z");
  assert.equal(
    hasActiveBasketSubscription(
      [
        {
          purpose: "basket_monthly",
          status: "failed",
          created_at: "2026-02-20T00:00:00.000Z",
        },
        {
          purpose: "basket_yearly",
          status: "refunded",
          created_at: "2026-02-20T00:00:00.000Z",
        },
        {
          purpose: "basket_monthly",
          status: "succeeded",
          created_at: "not-a-date",
        },
        {
          purpose: "basket_monthly",
          status: "succeeded",
          created_at: "2026-03-02T00:00:00.000Z",
        },
      ],
      now,
    ),
    false,
  );
});

test("a later successful renewal extends an expired subscription", () => {
  assert.equal(
    hasActiveBasketSubscription(
      [
        {
          purpose: "basket_monthly",
          status: "succeeded",
          created_at: "2026-01-01T00:00:00.000Z",
        },
        {
          purpose: "basket_monthly",
          status: "succeeded",
          created_at: "2026-02-15T00:00:00.000Z",
        },
      ],
      new Date("2026-03-01T00:00:00.000Z"),
    ),
    true,
  );
});
