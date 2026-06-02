import { describe, expect, it } from "vitest";

import { parseSalesReportTsv } from "../src/parser";

const HEADER = [
  "Provider",
  "Provider Country",
  "SKU",
  "Developer",
  "Title",
  "Version",
  "Product Type Identifier",
  "Units",
  "Developer Proceeds",
  "Begin Date",
  "End Date",
  "Customer Currency",
  "Country Code",
  "Currency of Proceeds",
  "Apple Identifier",
  "Customer Price",
  "Promo Code",
  "Parent Identifier",
  "Subscription",
  "Period",
  "Category",
  "CMB",
  "Device",
  "Supported Platforms",
  "Proceeds Reason",
  "Preserved Pricing",
  "Client",
  "Order Type",
];

function row(overrides: Partial<Record<number, string>> = {}): string {
  const base = [
    "APPLE",
    "US",
    "com.example.app",
    "My Co",
    "My App",
    "1.0",
    "1",
    "3", // Units
    "6.99", // Developer Proceeds
    "05/27/2026",
    "05/27/2026",
    "USD",
    "US",
    "USD",
    "123456789",
    "9.99", // Customer Price
    "",
    "",
    "",
    "",
    "",
    "",
    "iPhone",
    "iOS",
    "",
    "",
    "",
    "",
  ];
  for (const [idx, val] of Object.entries(overrides)) base[Number(idx)] = val ?? "";
  return base.join("\t");
}

describe("parseSalesReportTsv", () => {
  it("parses a row, coercing numeric columns", () => {
    const tsv = [HEADER.join("\t"), row()].join("\n");
    const rows = parseSalesReportTsv(tsv);

    expect(rows).toHaveLength(1);
    const r = rows[0]!;
    expect(r.sku).toBe("com.example.app");
    expect(r.countryCode).toBe("US");
    expect(r.units).toBe(3);
    expect(r.developerProceeds).toBeCloseTo(6.99);
    expect(r.customerPrice).toBeCloseTo(9.99);
    // string columns stay strings
    expect(typeof r.title).toBe("string");
  });

  it("returns [] for header-only or empty input", () => {
    expect(parseSalesReportTsv("")).toEqual([]);
    expect(parseSalesReportTsv(HEADER.join("\t"))).toEqual([]);
  });

  it("falls back to 0 for non-numeric values in numeric columns", () => {
    const tsv = [HEADER.join("\t"), row({ 7: "" })].join("\n"); // empty Units
    expect(parseSalesReportTsv(tsv)[0]!.units).toBe(0);
  });

  it("skips rows with too few columns", () => {
    const tsv = [HEADER.join("\t"), "APPLE\tUS\tonly-three"].join("\n");
    expect(parseSalesReportTsv(tsv)).toEqual([]);
  });

  it("parses multiple rows", () => {
    const tsv = [HEADER.join("\t"), row(), row({ 2: "com.example.two" })].join("\n");
    const rows = parseSalesReportTsv(tsv);
    expect(rows.map((r) => r.sku)).toEqual(["com.example.app", "com.example.two"]);
  });
});
