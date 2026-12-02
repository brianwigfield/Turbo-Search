const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://127.0.0.1:4173/Turbo-Search/",
    screenshot: "only-on-failure"
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } }
  ],
  webServer: {
    command: "npm start",
    url: "http://127.0.0.1:4173/Turbo-Search/",
    reuseExistingServer: !process.env.CI
  }
});
