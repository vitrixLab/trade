// Share the trusted API destination between Next.js rewrites and server-side session checks.
function validateOrigin(configured, name, hosted) {
  let url;
  try {
    url = new URL(configured);
  } catch {
    throw new Error(`${name} must be a bare HTTP(S) origin. Hosted deployments require HTTPS.`);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.username || url.password ||
      url.search || url.hash || (hosted && url.protocol !== "https:")) {
    throw new Error(`${name} must be a bare HTTP(S) origin. Hosted deployments require HTTPS.`);
  }
  return url.origin;
}

function hostedDeployment() {
  const onVercel =
    process.env.VERCEL === "1" &&
    process.env.VERCEL_ENV !== "development";

  const onNetlify =
    process.env.NETLIFY === "true" &&
    process.env.CONTEXT !== "dev";

  return onVercel || onNetlify;
}

export function backendOrigin() {
  const hosted = hostedDeployment();

  const configured =
    process.env.BACKEND_ORIGIN ||
    (hosted ? "https://vitrixlab.pythonanywhere.com" : undefined);

  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error(
      "Set BACKEND_ORIGIN for a production build outside Vercel or Netlify."
    );
  }

  const origin = validateOrigin(configured || "http://127.0.0.1:8000", "BACKEND_ORIGIN", hosted);
  return {
    origin,
    configured: Boolean(configured),
  };
}

export function marketBackendOrigin() {
  const configured = process.env.MARKET_BACKEND_ORIGIN;
  if (!configured) return backendOrigin();
  return { origin: validateOrigin(configured, "MARKET_BACKEND_ORIGIN", hostedDeployment()), configured: true };
}

export function aiBackendOrigin() {
  const configured = process.env.AI_BACKEND_ORIGIN;
  if (!configured) {
    return backendOrigin().origin;
  }
  return validateOrigin(configured, "AI_BACKEND_ORIGIN", hostedDeployment());
}
