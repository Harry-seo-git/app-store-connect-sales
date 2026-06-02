import { importPKCS8, SignJWT } from "jose";

import { AppStoreConnectError } from "./errors";
import {
  ASC_AUDIENCE,
  ASC_JWT_TTL_SECONDS,
  type AppStoreConnectCredentials,
} from "./types";

/**
 * Sign an App Store Connect API JWT.
 *
 * Gotcha #1: the algorithm is ES256 (ECDSA P-256), NOT RS256. Most JWT libraries
 * default to RS256 — sign with anything else and Apple returns 401.
 */
export async function generateAppStoreJWT(
  credentials: Pick<AppStoreConnectCredentials, "keyId" | "issuerId" | "privateKey">,
): Promise<string> {
  // .p8 contents are a PKCS#8 PEM. importPKCS8 throws on a malformed/non-ES256 key.
  const key = await importPKCS8(credentials.privateKey, "ES256").catch((cause: unknown) => {
    throw new AppStoreConnectError(
      "invalid_credentials",
      "Private key is not a valid ES256 PKCS#8 key. Paste the full .p8 contents, including the BEGIN/END lines.",
      { cause },
    );
  });

  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: credentials.keyId, typ: "JWT" })
    .setIssuer(credentials.issuerId)
    .setIssuedAt(now)
    .setExpirationTime(now + ASC_JWT_TTL_SECONDS)
    .setAudience(ASC_AUDIENCE)
    .sign(key);
}
