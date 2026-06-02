import { generateAppStoreJWT } from "./auth";
import { AppStoreConnectError } from "./errors";
import { parseSalesReportGzip } from "./parser";
import {
  ASC_BASE_URL,
  type AppStoreConnectCredentials,
  type SalesReportParams,
  type SalesReportRow,
} from "./types";

interface AuthedFetchOptions {
  query?: Record<string, string>;
  accept?: string;
  signal?: AbortSignal;
}

export class AppStoreConnectClient {
  constructor(private readonly credentials: AppStoreConnectCredentials) {}

  /**
   * Fetch one Sales (Summary) report.
   *
   * Returns `null` when Apple has no report for that date yet — today's data lands
   * D+1 (US Pacific afternoon), so "today" returns 404. That is not an error.
   */
  async getSalesReport(params: SalesReportParams): Promise<SalesReportRow[] | null> {
    const res = await this.authedFetch("v1/salesReports", {
      accept: "application/a-gzip",
      signal: params.signal,
      query: {
        "filter[vendorNumber]": this.credentials.vendorNumber,
        "filter[reportType]": "SALES",
        "filter[reportSubType]": "SUMMARY",
        "filter[frequency]": params.frequency ?? "DAILY",
        "filter[reportDate]": params.date,
        "filter[version]": "1_1",
      },
    });

    if (res.status === 404) return null;
    if (!res.ok) throw await this.toError(res);

    return parseSalesReportGzip(await res.arrayBuffer());
  }

  /** Low-level authenticated JSON GET for other endpoints (e.g. "v1/apps"). */
  async fetchJson<T>(
    path: string,
    query?: Record<string, string>,
    signal?: AbortSignal,
  ): Promise<T> {
    const res = await this.authedFetch(path, { query, signal });
    if (!res.ok) throw await this.toError(res);
    return (await res.json()) as T;
  }

  private async authedFetch(path: string, options: AuthedFetchOptions): Promise<Response> {
    const url = new URL(path, ASC_BASE_URL);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) url.searchParams.set(k, v);
    }
    const token = await generateAppStoreJWT(this.credentials);
    return fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: options.accept ?? "application/json",
      },
      signal: options.signal,
    });
  }

  private async toError(res: Response): Promise<AppStoreConnectError> {
    const body = await res.text().catch(() => "");
    if (res.status === 401) {
      return new AppStoreConnectError(
        "invalid_credentials",
        "Apple auth failed (401). Check keyId / issuerId / privateKey and that the key signs ES256.",
        { status: 401 },
      );
    }
    if (res.status === 403) {
      return new AppStoreConnectError(
        "permission_denied",
        "Apple returned 403. The API key needs Sales access (or higher).",
        { status: 403 },
      );
    }
    if (res.status === 429) {
      return new AppStoreConnectError("rate_limit", "Apple rate limit hit. Retry later.", {
        status: 429,
        retryable: true,
      });
    }
    if (res.status >= 500) {
      return new AppStoreConnectError("api_error", `Apple server error (${res.status}).`, {
        status: res.status,
        retryable: true,
      });
    }
    return new AppStoreConnectError(
      "api_error",
      `Apple API error (${res.status})${body ? `: ${body.slice(0, 200)}` : ""}`,
      { status: res.status },
    );
  }
}
