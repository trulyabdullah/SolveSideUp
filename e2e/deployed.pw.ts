import { test, expect } from "@playwright/test";

test.skip(
	process.env.VERIFY_DEPLOYMENT !== "yes",
	"Run explicitly with npm run test:deployed",
);
test("deployed Google button, keyboard access, refresh and cancelled auth", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto("/");
	const signIn = page.getByRole("button", { name: "Continue with Google" });
	const sign = page.getByRole("button", { name: "Sign in", exact: true });
	await sign.press("Enter");
	await expect(signIn).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(sign).toBeFocused();
	await page.reload();
	await sign.click();
	await expect(signIn).toBeVisible();
	expect(
		await page
			.locator("body")
			.evaluate((el) => el.scrollWidth <= window.innerWidth),
	).toBe(true);
	await page.goto("/?error=access_denied");
	await expect(page.getByRole("alert")).toContainText("Sign-in didn't finish");
});
test("direct links recheck visibility after reload and recover from a network error", async ({
	page,
}) => {
	for (const path of [
		"/u/check_unavailable",
		"/list/00000000-0000-4000-8000-000000000000",
	]) {
		await page.goto(path);
		await expect(
			page.getByRole("heading", { name: "Page unavailable" }),
		).toBeVisible();
		await page.reload();
		await expect(
			page.getByRole("heading", { name: "Page unavailable" }),
		).toBeVisible();
	}
	const remote = "**/rest/v1/rpc/community";
	await page.route(remote, (route) =>
		route.fulfill({ status: 400, json: { code: "test_error" } }),
	);
	await page.reload();
	await expect(page.getByRole("alert")).toContainText(
		"Could not load this page.",
	);
	await page.unroute(remote);
	await page.getByRole("button", { name: "Retry" }).click();
	await expect(
		page.getByRole("heading", { name: "Page unavailable" }),
	).toBeVisible();
});
test("published demo, legal pages and unknown routes", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const intro = page.locator(".intro");
	await intro.getByRole("button", { name: "Try Two Sum" }).click();
	await intro.getByRole("button", { name: "Reviewed" }).click();
	await expect(intro.getByRole("status")).toContainText(
		"Next review in 3 days",
	);
	await page
		.locator("#journal")
		.getByRole("button", { name: "Insights" })
		.click();
	await expect(page.getByText("Reviewed 1")).toBeVisible();
	await page.goto("/#community");
	await page.reload();
	const social = page.locator("#community");
	await expect(
		social.getByRole("heading", { name: "Practice together." }),
	).toBeInViewport();
	await social.getByRole("button", { name: "Connections" }).click();
	await social.getByRole("button", { name: "Follow @vector" }).click();
	await social.getByRole("button", { name: "Leaderboard" }).click();
	await social.getByRole("switch", { name: "Join leaderboard" }).click();
	await expect(social.locator(".board-row").nth(1)).toContainText("@bytefold");
	for (const slug of ["terms", "privacy", "cookies", "consent", "copyright"]) {
		await page.goto("/" + slug);
		await expect(page.getByRole("heading", { level: 1 })).toContainText(
			new RegExp(slug, "i"),
		);
		await expect(
			page.getByRole("link", { name: "theabdullahcontact@gmail.com" }),
		).toBeVisible();
	}
	await page.goto("/unknown-page");
	await expect(
		page.getByRole("heading", { name: "Page unavailable" }),
	).toBeVisible();
});
test("Profile and connection data stay private when signed out", async ({
	page,
}) => {
	const privateReads: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("/rest/v1/"))
			privateReads.push(new URL(request.url()).pathname);
	});
	await page.goto("/profile");
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	await expect(
		page.getByRole("button", { name: "Continue with Google" }),
	).toBeVisible();
	await expect(page.getByRole("heading", { name: "Connections" })).toHaveCount(
		0,
	);
	expect(privateReads).toEqual([]);
});
test("mobile homepage loads the motion bundle and scrolls through the demos", async ({
	page,
}) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/");
	await expect(page.locator(".story-fx")).toHaveCount(2);
	for (const [id, name] of [
		["journal", "Badges"],
		["community", "Leaderboard"],
		["community", "Profile"],
		["journal", "Library"],
	]) {
		const section = page.locator("#" + id);
		await section.evaluate(
			(root, end) => {
				root.scrollIntoView({
					block: end ? "end" : "start",
					behavior: "instant",
				});
			},
			name === "Badges" || name === "Leaderboard",
		);
		const panel = section.locator('[data-scene="' + name + '"]');
		await expect(panel).toHaveCSS("opacity", "1");
		await expect(panel).toBeInViewport({ ratio: 0.97 });
	}
	expect(errors).toEqual([]);
});
