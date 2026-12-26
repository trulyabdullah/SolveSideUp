// Only this test server renders fixtures. The production build always starts in src/main.tsx.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
	server: { host: "localhost", port: 5188, strictPort: true },
	define: {
		"import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
			"http://localhost:5188",
		),
		"import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(
			"sb_publishable_fixture",
		),
	},
	plugins: [
		react(),
		{
			name: "practice-fixtures",
			transformIndexHtml(html) {
				return html.replace("/src/main.tsx", "/e2e/fixture.tsx");
			},
			configureServer(server) {
				// Minimal read-only preview when Playwright isn't supplying its own responses.
				server.middlewares.use("/rest/v1", (req, res) => {
					res.setHeader("Content-Type", "application/json");
					const path = req.url?.split("?")[0];
					if (req.method !== "GET") {
						res.statusCode = 403;
						res.end("{}");
						return;
					}
					const rows = [
						"Two Sum",
						"Climbing Stairs",
						"Course Schedule",
					].map((title, index) => ({
						user_id: "demo",
						id: String(index),
						title,
						tags: ["revision"],
						url:
							"https://leetcode.com/problems/" +
							title.toLowerCase().replaceAll(" ", "-") +
							"/",
						personal_difficulty: "Medium",
						confidence: "Low",
						language: "TypeScript",
						practice_day: "2026-05-31",
						logged_at: "2026-05-31T18:00:00Z",
						due_day: ["2026-05-31", "2026-06-01", "2026-06-04"][
							index
						],
						version: 1,
					}));
					res.end(
						JSON.stringify(
							path === "/practice_library"
								? rows
								: path === "/practice_events"
									? rows.map((r) => ({
											entry_id: r.id,
											id: r.id,
											kind: "first_solve",
											practice_day: r.practice_day,
										}))
									: [],
						),
					);
				});
			},
		},
	],
});
