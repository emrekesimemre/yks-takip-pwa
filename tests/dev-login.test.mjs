import test from "node:test";
import assert from "node:assert/strict";
import { devLoginEnabled } from "../lib/dev-login.ts";

test("dev login requires all three gates", () => {
  const prev = process.env;
  try {
    for (const NODE_ENV of ["development", "production", "test"]) {
      for (const VERCEL_ENV of ["production", "preview", undefined]) {
        for (const ENABLE_DEV_LOGIN of ["true", "false", undefined]) {
          process.env = { ...prev, NODE_ENV, VERCEL_ENV, ENABLE_DEV_LOGIN };
          assert.equal(devLoginEnabled(), NODE_ENV === "development" &&
            VERCEL_ENV !== "production" && ENABLE_DEV_LOGIN === "true");
        }
      }
    }
  } finally {
    process.env = prev;
  }
});
