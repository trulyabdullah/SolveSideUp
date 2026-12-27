// Read-only verification after deploying dist. Never log request credentials.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
const site = "https://solvesideup.pages.dev";
const api = process.env.VITE_SUPABASE_URL;
const headers = { apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY };
assert.ok(
	api?.startsWith("https://") &&
		headers.apikey?.startsWith("sb_publishable_"),
);
const html = await readFile("dist/index.html", "utf8");
const paths = [
	"/privacy",
	"/terms",
	"/cookies",
	"/consent",
	"/copyright",
	"/settings/delete",
	"/settings",
	"/profile",
	"/community",
	"/insights",
	"/lists",
	"/calendar",
	"/leaderboard",
	"/badges",
	"/library",
	"/",
	"/u/check_unavailable",
	"/list/00000000-0000-4000-8000-000000000000",
];
for (const path of paths) {
	const res = await fetch(site + path, { redirect: "error" });
	assert.equal(res.status, 200, path);
	assert.equal(res.headers.get("x-frame-options"), "DENY");
	assert.match(
		res.headers.get("content-security-policy") ?? "",
		/frame-ancestors 'none'/,
	);
	assert.equal((await res.text()).trim(), html.trim());
	console.log(path, "matches release HTML and headers");
}
const assets = (await readdir("dist/assets")).map((name) => "/assets/" + name);
for (const file of ["/share.png", "/favicon.svg", ...assets]) {
	const res = await fetch(site + file);
	assert.equal(res.status, 200);
	assert.deepEqual(
		Buffer.from(await res.arrayBuffer()),
		await readFile("dist" + file),
	);
	console.log(file, "matches local build");
}
for (const table of [
	"practice_library",
	"account_settings",
	"library_entries",
	"practice_events",
	"profiles",
	"problem_lists",
	"badge_awards",
	"follows",
]) {
	const res = await fetch(api + "/rest/v1/" + table + "?select=*&limit=1", {
		headers,
		method: "HEAD",
	});
	assert.ok(
		[401, 403].includes(res.status),
		table + " expected denied access, got " + res.status,
	);
}
console.log("Signed-out read denied on 8 private resources");
const network = await fetch(api + "/rest/v1/rpc/my_network", {
	method: "POST",
	headers: { ...headers, "Content-Type": "application/json" },
	body: JSON.stringify({ p_tab: "followers", p_offset: 0 }),
});
assert.ok(
	[401, 403].includes(network.status),
	"Anonymous network lookup must be denied",
);
console.log("Signed-out network lookup denied");
const start = await fetch(
	api +
		"/auth/v1/authorize?provider=google&redirect_to=" +
		encodeURIComponent(site + "/"),
	{ headers, redirect: "manual" },
);
assert.ok([302, 303].includes(start.status));
const redirect = new URL(start.headers.get("location"));
assert.equal(redirect.origin, "https://accounts.google.com");
assert.equal(
	redirect.searchParams.get("redirect_uri"),
	api + "/auth/v1/callback",
);
console.log(
	"Google authorization endpoint and return target confirmed. User sign-in remains a separate step.",
);
