import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:13001";

export default defineConfig({
  testDir: "./qa-v2",
  use: { baseURL },
  webServer: {
    command: "npm run qa:v2:start",
    env: { PORT: "13001" },
    url: baseURL + "/research",
    reuseExistingServer: false,
  },
});
