/** App Store Connect API credentials. */
export interface AppStoreConnectCredentials {
  /** Key ID from App Store Connect → Users and Access → Keys (10 chars). */
  keyId: string;
  /** Issuer ID (UUID) from the same Keys page. */
  issuerId: string;
  /** Full .p8 private key contents, PEM format, including the BEGIN/END lines. */
  privateKey: string;
  /** Vendor Number from Payments and Financial Reports (required for sales reports). */
  vendorNumber: string;
}

export type ReportFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface SalesReportParams {
  /** Report date. DAILY: YYYY-MM-DD. Apple publishes a day's report ~D+1 (US Pacific afternoon). */
  date: string;
  /** Defaults to "DAILY". */
  frequency?: ReportFrequency;
  signal?: AbortSignal;
}

/** One parsed row of a Sales (Summary) report. */
export interface SalesReportRow {
  provider: string;
  providerCountry: string;
  sku: string;
  developer: string;
  title: string;
  version: string;
  productTypeIdentifier: string;
  units: number;
  developerProceeds: number;
  beginDate: string; // MM/DD/YYYY (Apple format)
  endDate: string;
  customerCurrency: string;
  countryCode: string;
  currencyOfProceeds: string;
  appleIdentifier: string;
  customerPrice: number;
  promoCode: string;
  parentIdentifier: string;
  subscription: string;
  period: string;
  category: string;
  cmb: string;
  device: string;
  supportedPlatforms: string;
  proceedsReason: string;
  preservedPricing: string;
  client: string;
  orderType: string;
}

export const ASC_BASE_URL = "https://api.appstoreconnect.apple.com";
export const ASC_AUDIENCE = "appstoreconnect-v1";
/** Apple caps tokens at 20 min; we use 19 to stay safe against clock skew. */
export const ASC_JWT_TTL_SECONDS = 1140;
