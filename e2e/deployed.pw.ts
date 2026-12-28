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
	await expect(signIn).toBeVisible();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(signIn).toBeFocused();
	await page.reload();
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
	const globe = page.getByRole("slider", { name: "Rotate the problem globe" });
	await expect(globe).toBeInViewport();
	await expect(page.getByRole("button", { name: "Play orbit" })).toBeVisible();
	await globe.press("ArrowRight");
	await expect(globe).toHaveAttribute("aria-valuenow", "20");
	await page
		.locator(".summit-art")
		.evaluate((image: HTMLImageElement) => image.decode());
	await page.getByRole("button", { name: "2", exact: true }).click();
	await page.getByRole("button", { name: "7", exact: true }).click();
	await expect(page.getByText(/Solved. Would you remember/)).toBeVisible();
	await page.getByRole("button", { name: /Revisit/ }).click();
	await page.getByRole("button", { name: "Need help" }).click();
	await expect(page.getByText("Try again tomorrow")).toBeVisible();
	await page.getByRole("button", { name: "Insights" }).click();
	await expect(
		page.getByRole("heading", { name: "See your week in detail." }),
	).toBeVisible();
	await page.getByRole("button", { name: "Preview shared list" }).click();
	await expect(page.getByText("Shared preview")).toBeVisible();
	await page.getByRole("button", { name: "Meet @vector" }).click();
	await expect(
		page.getByRole("button", { name: "Follow @vector" }),
	).toBeInViewport();
	await page
		.locator(".city img")
		.evaluate((image: HTMLImageElement) => image.decode());
	await page.goto("/#community");
	await page.reload();
	const social = page.locator("#community");
	await expect(social.locator(".social-print")).toBeInViewport();
	await social.getByRole("button", { name: "Connections" }).click();
	await social.getByRole("button", { name: "Follow @vector" }).click();
	await social.getByRole("button", { name: "Leaderboard" }).click();
	await social.getByRole("switch", { name: "Join demo leaderboard" }).click();
	await expect(social.getByText("#2 @bytefold · You")).toBeVisible();
	await page.getByRole("button", { name: "Advance one badge" }).click();
	await expect(page.locator(".medal-label h3")).toHaveText("Double Digits");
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
	await expect(
		page.getByRole("button", { name: "Continue with Google" }),
	).toBeVisible();
	await expect(page.getByRole("heading", { name: "Connections" })).toHaveCount(
		0,
	);
	expect(privateReads).toEqual([]);
});
