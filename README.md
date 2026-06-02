# app-store-connect-sales

Pull **App Store Connect sales reports** directly from Apple — no RevenueCat, no SDK in your app. ES256 JWT signing, the Sales Reports endpoint, and gzipped‑TSV parsing in ~250 lines of TypeScript.

It only **reads** revenue numbers. If you need entitlements, receipt validation, or paywall A/B tests, use RevenueCat — this does not do that.

## Install

```bash
npm i app-store-connect-sales
# peer runtime: Node 18+ (uses global fetch + node:zlib)
```

## Setup (what you need from Apple)

1. App Store Connect → **Users and Access** → **Keys** → App Store Connect API → generate a key with **Sales** access (or higher).
2. Download the `.p8` file — you can only do this **once**.
3. Note the **Issuer ID** and **Key ID**.
4. Grab your **Vendor Number** from **Payments and Financial Reports**.

Keep the `.p8` contents in an env var. Never commit it.

## Usage

```ts
import { createAppStoreConnectClient } from "app-store-connect-sales";

const client = createAppStoreConnectClient({
  keyId: process.env.APP_STORE_KEY_ID!,
  issuerId: process.env.APP_STORE_ISSUER_ID!,
  privateKey: process.env.APP_STORE_P8_KEY!, // full .p8 PEM, BEGIN/END lines included
  vendorNumber: process.env.APP_STORE_VENDOR_NUMBER!,
});

// Apple publishes a day's report ~D+1, so "today" returns null (not an error).
const rows = await client.getSalesReport({ date: "2026-05-27" }); // YYYY-MM-DD

if (rows === null) {
  console.log("No report for that date yet.");
} else {
  for (const r of rows) {
    console.log(r.sku, r.units, r.developerProceeds, r.currencyOfProceeds);
  }
}
```

`WEEKLY`, `MONTHLY`, and `YEARLY` work the same way via `frequency`.

## Gotchas this handles for you

- **ES256, not RS256.** Apple rejects any other algorithm with a 401. Most JWT libs default to RS256.
- **20‑minute token cap.** A fresh token is signed per request (cheap with `jose`); we set 19 min to dodge clock skew.
- **`application/a-gzip` response.** `fetch` does not auto‑decompress this MIME type — it's gunzipped here.
- **TSV, not CSV.** Tab‑separated, header on line 1, 28 columns mapped by position; numeric columns coerced.
- **D+1 lag → 404.** Today's report doesn't exist yet; `getSalesReport` returns `null` instead of throwing.
- **`vendorNumber` ≠ appId.** It lives under Payments and Financial Reports.

## Limitations (on purpose)

- **Node only** (`node:zlib`). No edge/browser build yet.
- **Sales (Summary) reports only.** Subscription and Subscription Event reports aren't covered yet.
- **No currency conversion.** Rows come per `currencyOfProceeds`; convert with your own FX source.
- **Sandbox rows** are returned as‑is — filter on `provider` if you need production only.

## Errors

Failures throw `AppStoreConnectError` with a `code` (`invalid_credentials`, `permission_denied`, `rate_limit`, `data_format`, `api_error`), an optional `status`, and `retryable`.

## Why this exists

Extracted from [Horog](https://horog.app) — a tool that combines side‑project revenue with the hours you spend to show your real $/hour. The App Store revenue path was the gnarly part, so it lives here on its own. Write‑up of the gotchas: [horog.app/en/blog/app-store-connect-api-without-revenuecat](https://horog.app/en/blog/app-store-connect-api-without-revenuecat).

## License

MIT
