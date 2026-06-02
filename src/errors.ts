export type ErrorCode =
  | "invalid_credentials"
  | "permission_denied"
  | "rate_limit"
  | "data_format"
  | "api_error";

export class AppStoreConnectError extends Error {
  readonly code: ErrorCode;
  readonly status?: number;
  /** Safe to retry after a delay (rate limit / 5xx). */
  readonly retryable: boolean;

  constructor(
    code: ErrorCode,
    message: string,
    opts: { status?: number; retryable?: boolean; cause?: unknown } = {},
  ) {
    super(message, opts.cause !== undefined ? { cause: opts.cause } : undefined);
    this.name = "AppStoreConnectError";
    this.code = code;
    this.status = opts.status;
    this.retryable = opts.retryable ?? false;
  }
}
