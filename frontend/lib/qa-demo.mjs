// QA-V2-ONLINE-DEMO. A display preference for sample pages, never an account session.
export const demoCookie = "__Host-trade_qa_demo";

/** @param {string | null | undefined} host */
export function demoPreview(host, env = process.env) {
  const { VERCEL, VERCEL_ENV, VERCEL_GIT_COMMIT_REF, VERCEL_BRANCH_URL, QA_DEMO_ENABLED } = env;
  if (VERCEL !== "1" || VERCEL_ENV !== "preview" || VERCEL_GIT_COMMIT_REF !== "qa/fe-localhost-eye-test-v2" ||
      !host || host !== VERCEL_BRANCH_URL || !/^[a-z0-9-]+\.vercel\.app$/.test(host) ||
      QA_DEMO_ENABLED !== "1") return;
  return { origin: "https://" + host, marker: "sample-v2" };
}
