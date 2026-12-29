# FanoutRelay TypeScript SDK

Official TypeScript client for [FanoutRelay](https://fanoutrelay.com): webhook router, audit logs API, and HTML-to-PDF API.

- Docs: [https://fanoutrelay.com/docs](https://fanoutrelay.com/docs)
- Pricing: [https://fanoutrelay.com/pricing](https://fanoutrelay.com/pricing)
- Support: [https://fanoutrelay.com/contact](https://fanoutrelay.com/contact)

Works on Node.js 18+ and edge runtimes. Uses `fetch`. No runtime dependencies. Ships ESM and CommonJS builds.

## Install

```bash
npm install @fanoutrelay/sdk
```

## Quickstart

Create an API key at [https://fanoutrelay.com/app/keys](https://fanoutrelay.com/app/keys). Keys start with `rk_live_` or `rk_test_`.

```ts
import { FanoutRelay, verifyWebhookSignature } from "@fanoutrelay/sdk";

const client = new FanoutRelay({ apiKey: process.env.FANOUTRELAY_API_KEY });

const endpoint = await client.createEndpoint({ test_inbox: true });
const source = await client.createSource({ name: "quickstart", provider: "generic" });
const accepted = await client.ingest(source.public_id, { type: "invoice.paid", id: "evt_123" });
const attempts = await client.getEventAttempts(accepted.id);

const audit = await client.appendAuditEvent({
  tenant_id: "t1",
  action: "invoice.export",
  actor_id: "user_42",
});

const job = await client.createPdf({ html: "<h1>Invoice</h1><p>Paid</p>" });
await client.waitForPdf(job.id);
const pdf = await client.downloadPdf(job.id);

const valid = await verifyWebhookSignature({
  secret: endpoint.signing_secret,
  header: "t=1767000000,v1=replace_me",
  body: '{"type":"invoice.paid"}',
});
```

Outbound deliveries include `X-Relay-Signature: t=<unix>,v1=<hmac>`. HMAC-SHA256 is computed over `{timestamp}.{body}` with the endpoint `signing_secret`. Default tolerance is 300 seconds.

Ingest (`POST /v1/ingest/{source_id}`) does not use the API key. The path parameter is the source `public_id`.

## CommonJS

```js
const { FanoutRelay } = require("@fanoutrelay/sdk");
```

## Español

SDK oficial de FanoutRelay para Node.js 18+ y runtimes edge. Instala `@fanoutrelay/sdk`, crea una clave en el panel y usa el cliente para webhooks, auditoría y PDF. Documentación: [https://fanoutrelay.com/docs](https://fanoutrelay.com/docs). Precios: [https://fanoutrelay.com/pricing](https://fanoutrelay.com/pricing).

## License

MIT © FanoutRelay
