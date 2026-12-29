import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { signWebhookPayload, verifyWebhookSignature } from "../dist/index.js";

describe("verifyWebhookSignature", () => {
  it("accepts a valid signature", async () => {
    const secret = "whsec_test_secret";
    const body = '{"type":"invoice.paid"}';
    const t = 1_767_000_000;
    const v1 = await signWebhookPayload(secret, t, body);
    const ok = await verifyWebhookSignature({
      secret,
      header: `t=${t},v1=${v1}`,
      body,
      nowSec: t + 10,
    });
    assert.equal(ok, true);
  });

  it("rejects a tampered body, stale timestamp, and missing parts", async () => {
    const secret = "whsec_test_secret";
    const body = '{"ok":true}';
    const t = 1_767_000_000;
    const v1 = await signWebhookPayload(secret, t, body);
    assert.equal(
      await verifyWebhookSignature({ secret, header: `t=${t},v1=${v1}`, body: '{"ok":false}', nowSec: t }),
      false,
    );
    assert.equal(
      await verifyWebhookSignature({ secret, header: `t=${t},v1=${v1}`, body, nowSec: t + 301 }),
      false,
    );
    assert.equal(await verifyWebhookSignature({ secret, header: "v1=abc", body, nowSec: t }), false);
  });
});
