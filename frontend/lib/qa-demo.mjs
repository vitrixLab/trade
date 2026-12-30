// QA-V2-ONLINE-DEMO. A display preference for sample pages, never an account session.
export const demoCookie = "__Host-trade_qa_demo";

// Manual shutdown and earlier deadlines can only shorten the sample period.
export const demoCutoff = Date.parse("2027-01-09T00:00:00+08:00");

/** @param {string | null | undefined} host */
export function demoPreview(host, env = process.env, now = Date.now()) {
  const until = env.QA_DEMO_UNTIL ? Date.parse(env.QA_DEMO_UNTIL) : demoCutoff;
  if (!Number.isFinite(until) || !Number.isFinite(now) || now >= Math.min(until, demoCutoff)) return;
  const { VERCEL, VERCEL_ENV, VERCEL_GIT_COMMIT_REF, VERCEL_BRANCH_URL, QA_DEMO_ENABLED } = env;
  if (VERCEL !== "1" || VERCEL_GIT_COMMIT_REF !== "qa/fe-localhost-eye-test-v2" ||
      QA_DEMO_ENABLED !== "1" || !host) return;
  if (VERCEL_ENV === "production" && host === "trade.thekeithhopkins.com") {
    return { origin: "https://" + host, marker: "public-sample-v2" };
  }
  if (VERCEL_ENV !== "preview" || host !== VERCEL_BRANCH_URL || !/^[a-z0-9-]+\.vercel\.app$/.test(host)) return;
  return { origin: "https://" + host, marker: "sample-v2" };
}
