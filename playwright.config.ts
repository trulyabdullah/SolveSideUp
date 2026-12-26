import { defineConfig } from "@playwright/test";
const baseURL = "http://localhost:5188";
export default defineConfig({
	testDir: "e2e",
	testMatch: "**/*.pw.ts",
	workers: 1,
	outputDir: "tmp/playwright",
	use: { baseURL, channel: "chrome", headless: true },
	webServer: {
		command: "npm run preview:fixtures",
		url: baseURL,
		reuseExistingServer: true,
	},
});
