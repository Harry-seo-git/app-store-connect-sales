/**
 * Fetch yesterday's sales and sum developer proceeds per currency.
 *
 *   APP_STORE_KEY_ID=... APP_STORE_ISSUER_ID=... APP_STORE_VENDOR_NUMBER=... \
 *   APP_STORE_P8_KEY="$(cat AuthKey_XXXX.p8)" npx tsx examples/daily-report.ts
 */
import { createAppStoreConnectClient } from "../src/index";

const client = createAppStoreConnectClient({
  keyId: process.env.APP_STORE_KEY_ID!,
  issuerId: process.env.APP_STORE_ISSUER_ID!,
  privateKey: process.env.APP_STORE_P8_KEY!,
  vendorNumber: process.env.APP_STORE_VENDOR_NUMBER!,
});

// Apple publishes a day's report D+1, so look at yesterday.
const d = new Date();
d.setUTCDate(d.getUTCDate() - 1);
const date = d.toISOString().slice(0, 10); // YYYY-MM-DD

const rows = await client.getSalesReport({ date });

if (rows === null) {
  console.log(`No report yet for ${date} (D+1 lag).`);
} else {
  const byCurrency = new Map<string, number>();
  for (const r of rows) {
    byCurrency.set(
      r.currencyOfProceeds,
      (byCurrency.get(r.currencyOfProceeds) ?? 0) + r.developerProceeds * r.units,
    );
  }
  console.log(`Proceeds for ${date}:`);
  for (const [currency, total] of byCurrency) {
    console.log(`  ${currency}: ${total.toFixed(2)}`);
  }
}
