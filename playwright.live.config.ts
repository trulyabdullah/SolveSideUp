import { defineConfig } from "@playwright/test";
process.env.VERIFY_DEPLOYMENT = "yes";
export default defineConfig({
	testDir: "e2e",
	testMatch: "**/deployed.pw.ts",
	workers: 1,
	outputDir: "tmp/production-check",
	use: { channel: "chrome", headless: true },
});
