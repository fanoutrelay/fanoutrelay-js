import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FanoutRelay, FanoutRelayError } from "../dist/index.js";

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("FanoutRelay client", () => {
  it("sends bearer auth and maps list sources", async () => {
    const calls = [];
    const client = new FanoutRelay({
      apiKey: "rk_test_xxx",
      fetch: async (url, init) => {
        calls.push({ url: String(url), init });
        return jsonResponse(200, { data: [{ id: "src1", public_id: "src_abc", name: "demo" }] });
      },
    });
    const result = await client.listSources();
    assert.equal(result.data[0].public_id, "src_abc");
    assert.equal(calls[0].url, "https://hooks.fanoutrelay.com/v1/sources");
    assert.equal(calls[0].init.headers.Authorization, "Bearer rk_test_xxx");
  });

  it("ingests without an API key", async () => {
    const client = new FanoutRelay({
      fetch: async (url, init) => {
        assert.equal(String(url), "https://hooks.fanoutrelay.com/v1/ingest/src_abc");
        assert.equal(init.headers.Authorization, undefined);
        assert.equal(init.method, "POST");
        return jsonResponse(202, { id: "evt1", status: "queued", deliveries: 1 });
      },
    });
    const result = await client.ingest("src_abc", { type: "invoice.paid" });
    assert.equal(result.id, "evt1");
  });

  it("creates a test inbox endpoint and sends an event", async () => {
    const client = new FanoutRelay({
      apiKey: "rk_live_xxx",
      fetch: async (url, init) => {
        if (String(url).endsWith("/v1/endpoints")) {
          assert.deepEqual(JSON.parse(init.body), { test_inbox: true });
          return jsonResponse(201, { id: "ep1", url: "https://hooks.fanoutrelay.com/v1/test-inbox/tok", signing_secret: "whsec_x" });
        }
        if (String(url).endsWith("/v1/events")) {
          return jsonResponse(202, { id: "evt2", status: "queued" });
        }
        throw new Error(`unexpected ${url}`);
      },
    });
    const endpoint = await client.createEndpoint({ test_inbox: true });
    assert.equal(endpoint.signing_secret, "whsec_x");
    const event = await client.sendEvent({ payload: { ok: true } });
    assert.equal(event.id, "evt2");
  });

  it("throws FanoutRelayError for API failures and quota bodies", async () => {
    const client = new FanoutRelay({
      apiKey: "rk_test_xxx",
      fetch: async () => jsonResponse(402, { error: "quota_exceeded" }),
    });
    await assert.rejects(() => client.appendAuditEvent({ tenant_id: "t1", action: "a", actor_id: "u" }), (err) => {
      assert.equal(err instanceof FanoutRelayError, true);
      assert.equal(err.status, 402);
      assert.equal(err.code, "quota_exceeded");
      return true;
    });
  });

  it("downloads a PDF as bytes", async () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    const client = new FanoutRelay({
      apiKey: "rk_test_xxx",
      fetch: async () => new Response(pdf, { status: 200, headers: { "Content-Type": "application/pdf" } }),
    });
    const bytes = await client.downloadPdf("pdf1");
    assert.deepEqual(Array.from(bytes), [0x25, 0x50, 0x44, 0x46]);
  });

  it("covers remaining public endpoints with mocked HTTP", async () => {
    const seen = [];
    const client = new FanoutRelay({
      apiKey: "rk_test_xxx",
      baseUrl: "https://hooks.example.test",
      fetch: async (url, init) => {
        seen.push(`${init.method ?? "GET"} ${String(url).replace("https://hooks.example.test", "")}`);
        if (String(url).includes("/file") && String(url).includes("/pdf/")) {
          return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
        }
        return jsonResponse(200, { ok: true, data: [], id: "id1", status: "queued", checked: 1 });
      },
    });

    await client.health();
    await client.createSource({ name: "demo" });
    await client.updateSource("s1", { enabled: false });
    await client.deleteSource("s1");
    await client.listEndpoints();
    await client.updateEndpoint("e1", { rotate_secret: true });
    await client.deleteEndpoint("e1");
    await client.pingEndpoint("e1");
    await client.listEvents({ status: "dlq", limit: 10 });
    await client.getEventAttempts("evt");
    await client.replayEvent("evt");
    await client.replayDlqBatch({ limit: 5 });
    await client.listAlerts();
    await client.createAlert({ type: "webhook", target: "https://hooks.example.test/alerts" });
    await client.updateAlert("a1", { enabled: false });
    await client.deleteAlert("a1");
    await client.listTestInbox();
    await client.receiveTestInbox("tok", { ping: true });
    await client.listAuditEvents({ tenant_id: "t1" });
    await client.appendAuditEvents([{ tenant_id: "t1", action: "a", actor_id: "u" }]);
    await client.getAuditEvent("aud1");
    await client.verifyAuditChain("t1");
    await client.createAuditExport({ format: "jsonl" });
    await client.getAuditExport("ex1");
    await client.createPdf({ html: "<h1>Hi</h1>" });
    await client.listPdfJobs();
    await client.getPdfJob("pdf1");
    await client.deletePdfJob("pdf1");
    await client.listPdfTemplates();
    await client.createPdfTemplate({ name: "invoice", html: "<h1>{{title}}</h1>" });
    await client.deletePdfTemplate("tpl1");

    assert.equal(seen.includes("GET /health"), true);
    assert.equal(seen.includes("POST /v1/sources"), true);
    assert.equal(seen.includes("GET /v1/events?status=dlq&limit=10"), true);
    assert.equal(seen.includes("POST /v1/pdf"), true);
    assert.equal(seen.includes("GET /v1/audit/verify?tenant_id=t1"), true);
  });
});
