import { sign } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export async function financeLogin(page: Page, subject = "fixture-member") {
  const origin = "http://127.0.0.1:13000";
  const headers = { Origin: origin };
  const challenge = await page.request.post(origin + "/api/v1/auth/google/challenge", {headers});
  const {client_id, nonce} = await challenge.json();
  const now = Math.floor(Date.now()/1000);
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString("base64url");
  const head = encode({alg:"RS256",kid:"local-fixture"});
  const body = encode({iss:"https://accounts.google.com",aud:client_id,sub:subject,
    email:subject+"@example.test",email_verified:true,nonce,iat:now,exp:now+120});
  const message = head + "." + body;
  const signature = sign("RSA-SHA256",Buffer.from(message),process.env.TRADE_E2E_SIGNING_KEY!);
  const response = await page.request.post(origin + "/api/v1/auth/google", {
    headers, data:{credential:message + "." + signature.toString("base64url")},
  });
  expect(response.ok()).toBeTruthy();
}

export async function installGoogleFixture(page: Page, subject = "fixture-member") {
  await page.exposeFunction("signedGoogleFixture", (clientId: string, nonce: string) => {
    const now = Math.floor(Date.now() / 1000);
    const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString("base64url");
    const head = encode({ alg: "RS256", kid: "local-fixture" });
    const body = encode({ iss: "https://accounts.google.com", aud: clientId, sub: subject,
      email: subject + "@example.test", email_verified: true, nonce, iat: now, exp: now + 120 });
    const signature = sign("RSA-SHA256", Buffer.from(head + "." + body), process.env.TRADE_E2E_SIGNING_KEY!);
    return [head, body, signature.toString("base64url")].join(".");
  });
  await page.route("https://accounts.google.com/gsi/client", route => route.fulfill({
    contentType: "application/javascript",
    body: `let config;
      window.google = {accounts: {id: {
        initialize(options) { config = options; },
        renderButton(element) {
          const button = document.createElement('button');
          button.textContent = 'Use test Google account';
          button.onclick = async () => config.callback({credential: await window.signedGoogleFixture(config.client_id,config.nonce)});
          element.append(button);
        }
      }}};`,
  }));
}
