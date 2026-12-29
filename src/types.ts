export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type Health = { ok: true };

export type Ok = { ok: boolean };

export type Queued = {
  id: string;
  status: "queued" | string;
  deliveries?: number;
  warning?: string;
};

export type IngestAccepted = {
  id: string;
  status: "queued" | string;
  deliveries?: number;
  warning?: "no_endpoints" | string;
};

export type SourceProvider = "generic" | "stripe" | "shopify";

export type Source = {
  id: string;
  public_id: string;
  name: string;
  provider: SourceProvider | string;
  enabled: number;
  created_at: number;
};

export type CreateSource = {
  name: string;
  provider?: SourceProvider;
  verify_secret?: string;
  endpoint_ids?: string[];
};

export type PatchSource = {
  name?: string;
  provider?: SourceProvider;
  verify_secret?: string | null;
  endpoint_ids?: string[];
  enabled?: boolean;
};

export type CreatedSource = {
  id: string;
  public_id: string;
  name: string;
  provider: string;
};

export type Endpoint = {
  id: string;
  url: string;
  description?: string | null;
  enabled: number;
  max_retries: number;
  timeout_ms: number;
  rate_limit_rpm?: number | null;
  created_at: number;
  is_test_inbox?: boolean;
};

export type CreateEndpoint = {
  url?: string;
  description?: string;
  timeout_ms?: number;
  max_retries?: number;
  rate_limit_rpm?: number | null;
  test_inbox?: boolean;
};

export type CreatedEndpoint = {
  id: string;
  url: string;
  signing_secret: string;
  is_test_inbox?: boolean;
};

export type PatchEndpoint = {
  url?: string;
  description?: string | null;
  enabled?: boolean;
  timeout_ms?: number;
  max_retries?: number;
  rate_limit_rpm?: number | null;
  rotate_secret?: boolean;
};

export type PatchedEndpoint = {
  ok: boolean;
  signing_secret?: string;
};

export type EventStatus = "queued" | "retrying" | "delivered" | "dlq" | "failed" | "no_destination";

export type EventListItem = {
  id: string;
  source_id?: string | null;
  endpoint_id?: string | null;
  direction: "in" | "out" | string;
  status: EventStatus | string;
  payload_bytes: number;
  last_error?: string | null;
  next_retry_at?: number | null;
  created_at: number;
  expires_at: number;
};

export type ListEventsQuery = {
  status?: EventStatus;
  endpoint_id?: string;
  source_id?: string;
  limit?: number;
  cursor?: string;
};

export type OutboundEvent = {
  payload: unknown;
  endpoint_ids?: string[];
  idempotency_key?: string;
};

export type EventAttempts = {
  event_id: string;
  payload: string | null;
  attempts: Array<Record<string, unknown>>;
};

export type ReplayResult = {
  ok: boolean;
  status: string;
};

export type ReplayBatch = {
  endpoint_id?: string;
  from?: number;
  to?: number;
  limit?: number;
};

export type ReplayBatchResult = {
  ok: boolean;
  replayed: number;
};

export type AlertType = "slack" | "discord" | "email" | "webhook";

export type Alert = {
  id: string;
  endpoint_id?: string | null;
  type: AlertType | string;
  target: string;
  fail_threshold: number;
  enabled: number;
  created_at: number;
};

export type CreateAlert = {
  type: AlertType;
  target: string;
  fail_threshold?: number;
  endpoint_id?: string | null;
  enabled?: boolean;
};

export type PatchAlert = {
  target?: string;
  fail_threshold?: number;
  enabled?: boolean;
};

export type AuditEventInput = {
  tenant_id: string;
  action: string;
  actor_id: string;
  actor_type?: string;
  target_id?: string;
  target_type?: string;
  metadata?: Record<string, unknown>;
  occurred_at?: number;
};

export type AuditEvent = {
  id: string;
  tenant_id: string;
  seq: number;
  action: string;
  actor_id: string;
  actor_type: string | null;
  target_id: string | null;
  target_type: string | null;
  metadata: unknown;
  occurred_at: number;
  created_at: number;
  prev_hash: string;
  event_hash: string;
};

export type ListAuditEventsQuery = {
  tenant_id?: string;
  action?: string;
  actor_id?: string;
  target_id?: string;
  from?: number;
  to?: number;
  cursor?: string;
  limit?: number;
};

export type AuditEventPage = {
  data: AuditEvent[];
  next_cursor: string | null;
};

export type AuditVerifyResult = {
  ok: boolean;
  checked: number;
  error?: "seq_gap" | "prev_hash_mismatch" | "event_hash_mismatch" | string;
};

export type AuditExportCreate = {
  format: "jsonl" | "csv";
  tenant_id?: string;
};

export type AuditExportJob = {
  id: string;
  status: string;
  format: string;
  row_count: number | null;
  error: string | null;
  created_at: number;
  completed_at: number | null;
  download_url: string | null;
};

export type PdfCreate = {
  html?: string;
  url?: string;
  template_id?: string;
  data?: Record<string, unknown>;
  callback_endpoint_id?: string;
};

export type PdfJob = {
  id: string;
  source_type: "html" | "url" | "template" | string;
  template_id: string | null;
  status: string;
  size_bytes: number | null;
  browser_ms: number | null;
  error: string | null;
  created_at: number;
  completed_at: number | null;
  expires_at: number;
};

export type PdfTemplate = {
  id: string;
  name: string;
  created_at?: number;
  updated_at?: number;
};

export type PdfTemplateCreate = {
  name: string;
  html: string;
};

export type ListResponse<T> = { data: T[] };

export type IngestOptions = {
  stripeSignature?: string;
  shopifyHmac?: string;
  headers?: Record<string, string>;
};

export type FanoutRelayOptions = {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
};
