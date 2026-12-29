import { errorFromResponse, FanoutRelayError } from "./errors.js";
import type {
  Alert,
  AuditEvent,
  AuditEventInput,
  AuditEventPage,
  AuditExportCreate,
  AuditExportJob,
  AuditVerifyResult,
  CreateAlert,
  CreateEndpoint,
  CreatedEndpoint,
  CreatedSource,
  CreateSource,
  Endpoint,
  EventAttempts,
  EventListItem,
  FanoutRelayOptions,
  Health,
  IngestAccepted,
  IngestOptions,
  ListAuditEventsQuery,
  ListEventsQuery,
  ListResponse,
  Ok,
  OutboundEvent,
  PatchAlert,
  PatchEndpoint,
  PatchedEndpoint,
  PatchSource,
  PdfCreate,
  PdfJob,
  PdfTemplate,
  PdfTemplateCreate,
  Queued,
  ReplayBatch,
  ReplayBatchResult,
  ReplayResult,
  Source,
} from "./types.js";

export const DEFAULT_BASE_URL = "https://hooks.fanoutrelay.com";

type Query = Record<string, string | number | boolean | undefined | null>;

type RequestOptions = {
  method?: string;
  path: string;
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  raw?: boolean;
};

function encodeQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

export class FanoutRelay {
  readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: FanoutRelayOptions = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (!fetchImpl) {
      throw new Error("fetch is required. Use Node 18+ or pass options.fetch.");
    }
    this.fetchImpl = fetchImpl.bind(globalThis);
  }

  health(): Promise<Health> {
    return this.request({ path: "/health", auth: false });
  }

  ingest(sourceId: string, payload: unknown, options: IngestOptions = {}): Promise<IngestAccepted> {
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    if (options.stripeSignature) headers["stripe-signature"] = options.stripeSignature;
    if (options.shopifyHmac) headers["x-shopify-hmac-sha256"] = options.shopifyHmac;
    return this.request({
      method: "POST",
      path: `/v1/ingest/${encodeURIComponent(sourceId)}`,
      body: payload,
      headers,
      auth: false,
    });
  }

  listSources(): Promise<ListResponse<Source>> {
    return this.request({ path: "/v1/sources" });
  }

  createSource(input: CreateSource): Promise<CreatedSource> {
    return this.request({ method: "POST", path: "/v1/sources", body: input });
  }

  updateSource(id: string, input: PatchSource): Promise<Ok> {
    return this.request({ method: "PATCH", path: `/v1/sources/${encodeURIComponent(id)}`, body: input });
  }

  deleteSource(id: string): Promise<Ok> {
    return this.request({ method: "DELETE", path: `/v1/sources/${encodeURIComponent(id)}` });
  }

  listEndpoints(): Promise<ListResponse<Endpoint>> {
    return this.request({ path: "/v1/endpoints" });
  }

  createEndpoint(input: CreateEndpoint): Promise<CreatedEndpoint> {
    return this.request({ method: "POST", path: "/v1/endpoints", body: input });
  }

  updateEndpoint(id: string, input: PatchEndpoint): Promise<PatchedEndpoint> {
    return this.request({ method: "PATCH", path: `/v1/endpoints/${encodeURIComponent(id)}`, body: input });
  }

  deleteEndpoint(id: string): Promise<Ok> {
    return this.request({ method: "DELETE", path: `/v1/endpoints/${encodeURIComponent(id)}` });
  }

  pingEndpoint(id: string): Promise<Queued> {
    return this.request({ method: "POST", path: `/v1/endpoints/${encodeURIComponent(id)}/ping` });
  }

  listEvents(query: ListEventsQuery = {}): Promise<ListResponse<EventListItem>> {
    return this.request({ path: "/v1/events", query });
  }

  sendEvent(input: OutboundEvent): Promise<Queued | { id: string; status: string }> {
    return this.request({ method: "POST", path: "/v1/events", body: input });
  }

  getEventAttempts(id: string): Promise<EventAttempts> {
    return this.request({ path: `/v1/events/${encodeURIComponent(id)}/attempts` });
  }

  replayEvent(id: string): Promise<ReplayResult> {
    return this.request({ method: "POST", path: `/v1/events/${encodeURIComponent(id)}/replay` });
  }

  replayDlqBatch(input: ReplayBatch = {}): Promise<ReplayBatchResult> {
    return this.request({ method: "POST", path: "/v1/dlq/replay-batch", body: input });
  }

  listAlerts(): Promise<ListResponse<Alert>> {
    return this.request({ path: "/v1/alerts" });
  }

  createAlert(input: CreateAlert): Promise<{ id: string }> {
    return this.request({ method: "POST", path: "/v1/alerts", body: input });
  }

  updateAlert(id: string, input: PatchAlert): Promise<Ok> {
    return this.request({ method: "PATCH", path: `/v1/alerts/${encodeURIComponent(id)}`, body: input });
  }

  deleteAlert(id: string): Promise<Ok> {
    return this.request({ method: "DELETE", path: `/v1/alerts/${encodeURIComponent(id)}` });
  }

  listTestInbox(): Promise<ListResponse<Record<string, unknown>>> {
    return this.request({ path: "/v1/test-inbox" });
  }

  receiveTestInbox(token: string, payload: unknown): Promise<Ok> {
    return this.request({
      method: "POST",
      path: `/v1/test-inbox/${encodeURIComponent(token)}`,
      body: payload,
      auth: false,
    });
  }

  appendAuditEvent(input: AuditEventInput, idempotencyKey?: string): Promise<AuditEvent> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    return this.request({ method: "POST", path: "/v1/audit/events", body: input, headers });
  }

  listAuditEvents(query: ListAuditEventsQuery = {}): Promise<AuditEventPage> {
    return this.request({ path: "/v1/audit/events", query });
  }

  appendAuditEvents(events: AuditEventInput[]): Promise<ListResponse<AuditEvent>> {
    return this.request({ method: "POST", path: "/v1/audit/events/batch", body: { events } });
  }

  getAuditEvent(id: string): Promise<AuditEvent> {
    return this.request({ path: `/v1/audit/events/${encodeURIComponent(id)}` });
  }

  verifyAuditChain(tenantId: string): Promise<AuditVerifyResult> {
    return this.request({ path: "/v1/audit/verify", query: { tenant_id: tenantId } });
  }

  createAuditExport(input: AuditExportCreate): Promise<Queued> {
    return this.request({ method: "POST", path: "/v1/audit/exports", body: input });
  }

  getAuditExport(id: string): Promise<AuditExportJob> {
    return this.request({ path: `/v1/audit/exports/${encodeURIComponent(id)}` });
  }

  async downloadAuditExport(downloadUrl: string): Promise<string> {
    const response = await this.fetchImpl(downloadUrl, { method: "GET" });
    const text = await response.text();
    if (!response.ok) {
      let body: unknown = text;
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        // keep text
      }
      throw errorFromResponse(response.status, body);
    }
    return text;
  }

  createPdf(input: PdfCreate): Promise<Queued> {
    return this.request({ method: "POST", path: "/v1/pdf", body: input });
  }

  listPdfJobs(): Promise<ListResponse<PdfJob>> {
    return this.request({ path: "/v1/pdf" });
  }

  getPdfJob(id: string): Promise<PdfJob> {
    return this.request({ path: `/v1/pdf/${encodeURIComponent(id)}` });
  }

  deletePdfJob(id: string): Promise<Ok> {
    return this.request({ method: "DELETE", path: `/v1/pdf/${encodeURIComponent(id)}` });
  }

  async downloadPdf(id: string): Promise<Uint8Array> {
    const buffer = await this.request<ArrayBuffer>({
      path: `/v1/pdf/${encodeURIComponent(id)}/file`,
      raw: true,
    });
    return new Uint8Array(buffer);
  }

  listPdfTemplates(): Promise<ListResponse<PdfTemplate>> {
    return this.request({ path: "/v1/pdf/templates" });
  }

  createPdfTemplate(input: PdfTemplateCreate): Promise<{ id: string; name: string }> {
    return this.request({ method: "POST", path: "/v1/pdf/templates", body: input });
  }

  deletePdfTemplate(id: string): Promise<Ok> {
    return this.request({ method: "DELETE", path: `/v1/pdf/templates/${encodeURIComponent(id)}` });
  }

  async waitForPdf(id: string, options: { timeoutMs?: number; intervalMs?: number } = {}): Promise<PdfJob> {
    const timeoutMs = options.timeoutMs ?? 30_000;
    const intervalMs = options.intervalMs ?? 1_000;
    const started = Date.now();
    while (Date.now() - started <= timeoutMs) {
      const job = await this.getPdfJob(id);
      if (job.status === "ready") return job;
      if (job.status === "failed") {
        throw new FanoutRelayError(409, "pdf_failed", job.error ?? "PDF job failed", job);
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
    throw new FanoutRelayError(408, "pdf_timeout", "PDF job did not become ready in time", { id });
  }

  private async request<T>(options: RequestOptions): Promise<T> {
    const auth = options.auth !== false;
    if (auth && !this.apiKey) {
      throw new FanoutRelayError(401, "unauthorized", "API key is required for this request", null);
    }
    const headers: Record<string, string> = { ...(options.headers ?? {}) };
    if (auth && this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    let body: string | undefined;
    if (options.body !== undefined) {
      headers["Content-Type"] = headers["Content-Type"] ?? "application/json";
      body = JSON.stringify(options.body);
    }
    const response = await this.fetchImpl(`${this.baseUrl}${options.path}${encodeQuery(options.query)}`, {
      method: options.method ?? "GET",
      headers,
      body,
    });
    if (options.raw) {
      if (!response.ok) {
        const text = await response.text();
        let parsed: unknown = text;
        try {
          parsed = JSON.parse(text) as unknown;
        } catch {
          // keep text
        }
        throw errorFromResponse(response.status, parsed);
      }
      return (await response.arrayBuffer()) as T;
    }
    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = text;
      }
    }
    if (!response.ok) throw errorFromResponse(response.status, parsed);
    return parsed as T;
  }
}
