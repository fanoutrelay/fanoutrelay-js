const DEFAULT_TOLERANCE_SEC = 300;

export type VerifyWebhookSignatureInput = {
  secret: string;
  header: string;
  body: string | Uint8Array;
  toleranceSec?: number;
  nowSec?: number;
};

function parseSignatureHeader(header: string): { t?: string; v1?: string } {
  const parts: Record<string, string> = {};
  for (const item of header.split(",")) {
    const trimmed = item.trim();
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    parts[key] = value;
  }
  return { t: parts.t, v1: parts.v1 };
}

function bodyToString(body: string | Uint8Array): string {
  if (typeof body === "string") return body;
  return new TextDecoder().decode(body);
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let hex = "";
  for (const byte of view) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error("Web Crypto is required to verify FanoutRelay signatures");
  }
  const encoder = new TextEncoder();
  const key = await cryptoObj.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await cryptoObj.subtle.sign("HMAC", key, encoder.encode(payload));
  return bytesToHex(signature);
}

/**
 * Verify an outbound FanoutRelay delivery.
 * HMAC-SHA256 is computed over `{timestamp}.{body}` with the endpoint signing secret.
 * Header format: `X-Relay-Signature: t=<unix>,v1=<hex>`. Default tolerance is 300 seconds.
 */
export async function verifyWebhookSignature(input: VerifyWebhookSignatureInput): Promise<boolean> {
  const { t, v1 } = parseSignatureHeader(input.header);
  if (!t || !v1) return false;
  const timestamp = Number(t);
  if (!Number.isFinite(timestamp)) return false;
  const now = input.nowSec ?? Math.floor(Date.now() / 1000);
  const tolerance = input.toleranceSec ?? DEFAULT_TOLERANCE_SEC;
  if (Math.abs(now - timestamp) > tolerance) return false;
  const expected = await hmacSha256Hex(input.secret, `${t}.${bodyToString(input.body)}`);
  return timingSafeEqualHex(expected, v1);
}

/** Compute the hex HMAC used by FanoutRelay outbound deliveries. Useful in tests. */
export async function signWebhookPayload(secret: string, timestamp: number | string, body: string | Uint8Array): Promise<string> {
  return hmacSha256Hex(secret, `${timestamp}.${bodyToString(body)}`);
}
