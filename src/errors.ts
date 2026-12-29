export type FanoutRelayErrorBody = {
  error?:
    | string
    | {
        code?: string;
        message?: string;
      };
};

export class FanoutRelayError extends Error {
  readonly status: number;
  readonly code: string;
  readonly body: unknown;

  constructor(status: number, code: string, message: string, body: unknown) {
    super(message);
    this.name = "FanoutRelayError";
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

export function errorFromResponse(status: number, body: unknown): FanoutRelayError {
  if (body && typeof body === "object" && "error" in body) {
    const error = (body as FanoutRelayErrorBody).error;
    if (typeof error === "string") {
      return new FanoutRelayError(status, error, error, body);
    }
    if (error && typeof error === "object") {
      const code = error.code ?? "request_failed";
      const message = error.message ?? `Request failed with status ${status}`;
      return new FanoutRelayError(status, code, message, body);
    }
  }
  return new FanoutRelayError(status, "request_failed", `Request failed with status ${status}`, body);
}
