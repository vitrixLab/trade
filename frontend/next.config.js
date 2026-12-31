/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/api/images/**/*": ["./media/*.jpg"],
    "/api/news": ["./.news-photo-key"],
    "/api/news-photo/**/*": ["./.news-photo-key"],
  },
  async redirects() {
    return [{ source: "/evidence/:path*", destination: "/charts/:path*", permanent: true }];
  },
  async rewrites() {
    const { backendOrigin, aiBackendOrigin } = await import("./lib/backend-origin.mjs");
    const { demoCookie, demoPreview } = await import("./lib/qa-demo.mjs");
    if (process.env.QA_DEMO_ENABLED && process.env.VERCEL_ENV === "preview") {
      const sample = demoPreview(process.env.VERCEL_BRANCH_URL);
      console.info(sample ? "QA sample view enabled for " + sample.origin + " within the configured demo window"
        : "QA sample view inactive for this build.");
    }
    const { origin } = backendOrigin();
    const aiOrigin = aiBackendOrigin();
    const beforeFiles = [];
    // Keep the sample session out of both external APIs.
    const missing = [{ type: "cookie", key: demoCookie }];
    if (aiOrigin !== origin) {
      beforeFiles.push({
        source: "/api/v1/ai/:path*",
        missing,
        destination: aiOrigin + "/api/v1/ai/:path*",
      });
    }
    beforeFiles.push({ source: "/api/v1/:path*", missing, destination: origin + "/api/v1/:path*" });
    return { beforeFiles, afterFiles: [], fallback: [] };
  },
};

module.exports = phase => {
  const { PHASE_PRODUCTION_BUILD, PHASE_DEVELOPMENT_SERVER } = require("next/constants");
  if (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER) {
    const fs = require("node:fs");
    const file = require("node:path").join(__dirname, ".news-photo-key");
    if (!fs.existsSync(file)) fs.writeFileSync(file, require("node:crypto").randomBytes(32), {mode:0o600,flag:"wx"});
  }
  return config;
};
