import { defineConfig } from "@playwright/test";
process.env.VERIFY_DEPLOYMENT = "yes";
const preview = process.env.RELEASE_PREVIEW === "yes";
const baseURL = preview
	? "http://localhost:4190"
	: "https://solvesideup.pages.dev";
export default defineConfig({
	testDir: "e2e",
	testMatch: "**/deployed.pw.ts",
	workers: 1,
	outputDir: "tmp/production-check",
	use: { baseURL, channel: "chrome", headless: true },
	webServer: preview
		? {
				command: "npm run preview -- --host localhost --port 4190 --strictPort",
				url: baseURL,
			}
		: undefined,
});
