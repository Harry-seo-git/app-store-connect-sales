import { AppStoreConnectClient } from "./client";
import type { AppStoreConnectCredentials } from "./types";

export { AppStoreConnectClient } from "./client";
export { generateAppStoreJWT } from "./auth";
export { parseSalesReportGzip, parseSalesReportTsv } from "./parser";
export { AppStoreConnectError } from "./errors";
export type { ErrorCode } from "./errors";
export type {
  AppStoreConnectCredentials,
  ReportFrequency,
  SalesReportParams,
  SalesReportRow,
} from "./types";

/** Create a client for App Store Connect sales reports. */
export function createAppStoreConnectClient(
  credentials: AppStoreConnectCredentials,
): AppStoreConnectClient {
  return new AppStoreConnectClient(credentials);
}
