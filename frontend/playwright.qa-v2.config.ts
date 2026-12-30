import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:13001";

export default defineConfig({
  testDir: "./qa-v2",
  use: { baseURL },
  webServer: [{
    command: "npm run qa:v2:start",
    env: { PORT: "13001" },
    url: baseURL + "/research",
    reuseExistingServer: false,
  }, {
    command: "npm run start -- --hostname 127.0.0.1 --port 13004",
    env: {
      VERCEL: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "qa/fe-localhost-eye-test-v2",
      VERCEL_BRANCH_URL: "qa-fixture.vercel.app", BACKEND_ORIGIN: "https://127.0.0.1:18529",
      QA_DEMO_ENABLED: "1", QA_DEMO_UNTIL: new Date(Date.now() + 3600000).toISOString(), FINANCE_RESEARCH_PILOT: "1",
    },
    url: "http://127.0.0.1:13004/login",
    reuseExistingServer: false,
  }],
});
