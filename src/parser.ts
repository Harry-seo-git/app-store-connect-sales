import { gunzipSync } from "node:zlib";

import { AppStoreConnectError } from "./errors";
import type { SalesReportRow } from "./types";

/**
 * Column order of Apple's DAILY SUMMARY SALES report.
 * Gotcha #4: the file is TSV (tab-separated), not CSV.
 */
const HEADER_KEYS: Array<keyof SalesReportRow> = [
  "provider",
  "providerCountry",
  "sku",
  "developer",
  "title",
  "version",
  "productTypeIdentifier",
  "units",
  "developerProceeds",
  "beginDate",
  "endDate",
  "customerCurrency",
  "countryCode",
  "currencyOfProceeds",
  "appleIdentifier",
  "customerPrice",
  "promoCode",
  "parentIdentifier",
  "subscription",
  "period",
  "category",
  "cmb",
  "device",
  "supportedPlatforms",
  "proceedsReason",
  "preservedPricing",
  "client",
  "orderType",
];

const NUMERIC_KEYS = new Set<keyof SalesReportRow>([
  "units",
  "developerProceeds",
  "customerPrice",
]);

/** Gunzip an `application/a-gzip` sales report and parse it into rows. */
export function parseSalesReportGzip(gzipped: ArrayBuffer): SalesReportRow[] {
  let tsv: string;
  try {
    tsv = gunzipSync(Buffer.from(gzipped)).toString("utf8");
  } catch (cause) {
    throw new AppStoreConnectError(
      "data_format",
      "Failed to gunzip the sales report. fetch() does not auto-decompress application/a-gzip.",
      { cause },
    );
  }
  return parseSalesReportTsv(tsv);
}

/** Parse an already-decompressed sales report (tab-separated, header on line 1). */
export function parseSalesReportTsv(tsv: string): SalesReportRow[] {
  const lines = tsv.split("\n").filter((l) => l.length > 0);
  if (lines.length < 2) return []; // header only, or empty

  const header = lines[0] ?? "";
  const headerCols = header.split("\t");
  if (headerCols.length < HEADER_KEYS.length) {
    throw new AppStoreConnectError(
      "data_format",
      `Unexpected column count (expected >= ${HEADER_KEYS.length}, got ${headerCols.length}).`,
    );
  }

  const rows: SalesReportRow[] = [];
  for (const line of lines.slice(1)) {
    const row = parseRow(line);
    if (row) rows.push(row);
  }
  return rows;
}

function parseRow(line: string): SalesReportRow | null {
  const cols = line.split("\t");
  if (cols.length < HEADER_KEYS.length) return null;

  const row: Record<string, string | number> = {};
  HEADER_KEYS.forEach((key, idx) => {
    const raw = (cols[idx] ?? "").trim();
    if (NUMERIC_KEYS.has(key)) {
      const num = Number.parseFloat(raw);
      row[key] = Number.isFinite(num) ? num : 0;
    } else {
      row[key] = raw;
    }
  });
  return row as unknown as SalesReportRow;
}
