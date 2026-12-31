import "server-only";
import { createHmac, createHash } from "node:crypto";
import { cookies } from "next/headers";

// Called only after readAccess verifies the individual pilot session.
// A new login rotates the encryption key, even when the email is unchanged.
export async function memoSession() {
  const session = (await cookies()).get("trade_web_session")!.value;
  const key = createHmac("sha256", session).update("trade:market-memos:v2").digest();
  return { scope: createHash("sha256").update(key).digest("hex"), key: key.toString("base64") };
}
