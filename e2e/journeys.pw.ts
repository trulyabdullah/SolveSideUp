import { test, expect, type Page } from "@playwright/test";
import type { Collection, Profile } from "../src/lib/community";

const sample = {
	user_id: "a",
	id: "entry",
	version: 1,
	title: "Private title",
	tags: ["private-tag"],
	url: "https://leetcode.com/problems/two-sum/",
	personal_difficulty: "Hard",
	confidence: "Low",
	practice_day: "2026-05-31",
	logged_at: "2026-05-31T12:00:00Z",
	due_day: "2026-06-01",
};
function gate() {
	let release!: () => void;
	const wait = new Promise<void>((resolve) => { release = resolve; });
	return { wait, release };
}

for (const touch of [false, true]) {
	test.describe(touch ? "Touch" : "Desktop", () => {
		test.use({
			hasTouch: touch,
			isMobile: touch,
			viewport: { width: touch ? 390 : 1366, height: 820 },
		});
		test("Log opens from the button, reverses and restores focus", async ({ page }) => {
			await page.goto("/");
			const log = page.locator("[data-log-problem]");
			const dialog = page.getByRole("dialog", { name: "Log problem" });
			await expect(page.locator(".queue")).toBeVisible();
			// Inspect real keyframes at creation rather than relying on a fast test runner.
			await page.evaluate(() => {
				const animate = Element.prototype.animate;
				Element.prototype.animate = function (frames, options) {
					const animation = animate.call(this, frames, options);
					if (this.matches(".practice-dialog, .practice-dialog .dialog-body")) {
						const effect = animation.effect as KeyframeEffect;
						this.setAttribute("data-duration", String(effect.getTiming().duration));
						this.setAttribute("data-reveal", String(effect.getKeyframes()[1].offset));
					}
					return animation;
				};
			});
			if (touch) await log.tap();
			else await page.keyboard.press("l");
			await expect(dialog).toHaveAttribute("data-duration", touch ? "280" : "320");
			await expect(dialog.locator(".dialog-body")).toHaveAttribute("data-reveal", "0.25");
			if (touch) await expect(page.locator("#problem-url")).not.toBeFocused();
			else await expect(page.locator("#problem-url")).toBeFocused();
			await dialog.evaluate((el) => Promise.all(el.getAnimations().map(a => a.finished)).then(() => {}));
			await page.keyboard.press("Escape");
			await expect(dialog).toHaveAttribute("data-duration", touch ? "200" : "220");
			await expect(dialog).toHaveCount(0);
			await expect(log).toBeFocused();
			await log.click();
			await page.keyboard.press("Escape");
			await expect(dialog).toHaveCount(0);
			await expect(log).toBeFocused();
			await expect(log).toHaveCSS("opacity", "1");
			await page.emulateMedia({ reducedMotion: "reduce" });
			await log.click();
			await expect(dialog).toBeVisible();
			await expect(dialog).not.toHaveAttribute("data-duration", /.+/);
			await page.keyboard.press("Escape");
			await expect(log).toBeFocused();
		});
	});
}
test("Profile holds counts and dims only a previous page of the same list", async ({ page }) => {
	const incoming = gate(), second = gate();
	await page.setViewportSize({ width: 390, height: 800 });
	await page.route("**/rest/v1/profiles*", route => route.fulfill({
		json: [{ handle: "sample_log", links: [] }],
	}));
	await page.route("**/rest/v1/rpc/my_network", async route => {
		const { p_offset, p_tab } = route.request().postDataJSON();
		if (p_tab === "followers") await incoming.wait;
		if (p_offset) await second.wait;
		const outgoing = p_tab === "following";
		return route.fulfill({ json: {
			followers: 1,
			following: 21,
			people: Array.from({ length: outgoing && !p_offset ? 20 : 1 }, (_, i) => ({
				handle: outgoing ? "out_" + (p_offset + i) : "in_0",
				following: outgoing,
			})),
		} });
	});
	await page.goto("/profile");
	const panel = page.locator(".connections");
	const rows = panel.locator(".tab-rows");
	await expect(rows).toContainText("@out_0");
	await panel.getByRole("button", { name: "Next", exact: true }).click();
	await expect(rows).toHaveCSS("opacity", "0.6");
	await expect(rows).toContainText("Page 1");
	second.release();
	await expect(rows).toContainText("@out_20");
	await expect(rows).toContainText("Page 2");
	await panel.getByRole("button", { name: "Followers 1" }).click();
	await expect(panel.locator(".boot")).toBeVisible();
	await expect(panel).not.toContainText("@out_20");
	await expect(panel.getByRole("button", { name: "Following 21" })).toBeVisible();
	await expect(panel.getByRole("button", { name: "Followers 1" })).toBeVisible();
	incoming.release();
	await expect(rows).toContainText("@in_0");
	await expect(rows).toHaveCSS("animation-duration", "0.24s");
	await fits(page);
});

test("Friends reserves space, isolates slow tabs and ignores late responses", async ({ page }) => {
	const discover = gate(), comparison = gate();
	await page.route("**/rest/v1/rpc/community", async route => {
		const { p_page } = route.request().postDataJSON();
		if (p_page === "discover") await discover.wait;
		if (p_page === "comparison") await comparison.wait;
		const json = p_page === "feed"
			? Array.from({ length: 8 }, () => ({ handle: "activity", title: "Two Sum", happened: "2026-06-01T12:00:00Z" }))
			: p_page === "discover"
				? [{ handle: "late", following: false }]
				: [{ handle: p_page, rank: 1, points: 2, solved: 1 }];
		return route.fulfill({ json });
	});
	await page.goto("/community?activity");
	const feed = page.locator(".panel:has(.community-tabs)");
	const board = page.locator(".weekly");
	await expect(feed).toContainText("@activity");
	await expect(board).toContainText("@weekly");
	const feedHeight = () => feed.evaluate((el: HTMLElement) => el.offsetHeight);
	const height = await feedHeight();
	await feed.getByRole("button", { name: "Discover" }).click();
	await expect(feed.locator(".boot")).toBeVisible();
	await expect(feed).not.toContainText("@activity");
	expect(await feedHeight()).toBe(height);
	await board.getByRole("button", { name: "Following" }).click();
	await expect(board.locator(".boot")).toBeVisible();
	await expect(board).not.toContainText("@weekly");
	await feed.getByRole("button", { name: "Activity" }).click();
	await expect(feed).toContainText("@activity");
	discover.release();
	comparison.release();
	await expect(board).toContainText("@comparison");
	await expect(feed).not.toContainText("@late");
	await expect(feed).toContainText("@activity");
});

test("A pending or failed review never plays a success animation", async ({ page }) => {
	const response = gate();
	await page.route("**/rest/v1/rpc/review_result", async route => {
		await response.wait;
		return route.fulfill({ status: 400, json: { code: "temporary_failure" } });
	});
	await page.goto("/");
	const first = page.locator(".grade-row").first();
	const button = first.getByRole("button", { name: /Recalled/ });
	const heat = await first.locator(".heat-meter strong").innerText();
	await button.click();
	await expect(first).toContainText("Saving…");
	await expect(first).not.toHaveAttribute("data-grade", /.+/);
	await expect(first.locator(".heat-meter strong")).toHaveText(heat);
	response.release();
	await expect(button).toBeEnabled();
	await expect(first).not.toHaveAttribute("data-grade", /.+/);
	await expect(first.locator(".heat-meter strong")).toHaveText(heat);
});

test("Heat presets follow the curve, accept interruption and keep the chosen day", async ({ page }) => {
	await page.goto("/?as=visitor");
	const controls = page.getByRole("group", { name: "When did you last solve it?" });
	const plot = page.getByRole("slider");
	await controls.getByText("Last month").click();
	await controls.getByText("Yesterday").click();
	await expect(plot).toHaveAttribute("aria-valuetext", "1 day, heat 91");
	await plot.hover();
	await controls.hover();
	await expect(plot).toHaveAttribute("aria-valuenow", "1");
	await controls.getByText("Last week").click();
	await expect(plot).toHaveAttribute("aria-valuetext", "7 days, heat 50");
	await plot.press("ArrowUp");
	await expect(plot).toHaveAttribute("aria-valuenow", "8");
	await plot.press("ArrowDown");
	await expect(plot).toHaveAttribute("aria-valuenow", "7");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await controls.getByText("Last month").press("Enter");
	expect(await plot.getAttribute("aria-valuetext")).toBe("30 days, heat 5");
});

test("A horizontal finger drag changes heat and a vertical gesture scrolls", async ({ browser, baseURL }) => {
	const page = await browser.newPage({
		baseURL, viewport: { width: 390, height: 810 }, hasTouch: true, isMobile: true,
	});
	try {
		await page.goto("/?as=visitor");
		const plot = page.getByRole("slider");
		await plot.scrollIntoViewIfNeeded();
		const rect = (await plot.boundingBox())!;
		const y = rect.y + rect.height / 2;
		const client = await page.context().newCDPSession(page);
		async function swipe(dx: number, dy: number) {
			for (let i = 0; i <= 8; i++) {
				await client.send("Input.dispatchTouchEvent", {
					type: i === 0 ? "touchStart" : "touchMove",
					touchPoints: [{ x: 130 + i * dx / 8, y: y + i * dy / 8 }],
				});
			}
			await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
		}
		await swipe(130, 0);
		await expect(plot).toHaveAttribute("aria-valuenow", "20");
		const start = await page.evaluate(() => scrollY);
		await swipe(0, -120);
		await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(start);
		await expect(plot).toHaveAttribute("aria-valuenow", "20");
	} finally {
		await page.close();
	}
});

for (const reduced of [false, true]) {
	test("Confirmed queue changes, one clear and tab count · reduced " + reduced, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
		await page.addInitScript(() => {
			const animate = Element.prototype.animate;
			Element.prototype.animate = function (frames, options) {
				const motion = animate.call(this, frames, options);
				for (const [selector, key] of [[".resting", "clears"], ["[data-today]", "warms"], [".departing", "exits"]]) {
					if (this.matches(selector)) {
						sessionStorage.setItem(key, String(Number(sessionStorage.getItem(key)) + 1));
						if (key === "exits")
							sessionStorage.setItem("finalHeat", this.querySelector(".heat-meter strong")!.textContent!);
					}
				}
				return motion;
			};
		});
		const rows = [{ ...sample }, { ...sample, id: "two", title: "Second", url: "https://example.org/two" }];
		let calls = 0;
		await page.route("**/rest/v1/**", route => {
			const req = route.request();
			if (req.url().includes("/practice_library")) return route.fulfill({ json: rows });
			if (req.url().endsWith("/review_result")) {
				const row = rows.find(r => r.id === req.postDataJSON().p_targets[0].id)!;
				row.version++;
				if (++calls > 1) row.due_day = "2026-06-02";
				return route.fulfill({ json: { entries: [row], unlocked: [] } });
			}
			return route.fulfill({ json: [] });
		});
		await page.goto("/?as=a");
		const queue = page.locator(".queue");
		const grade = (name: RegExp) => queue.getByRole("button", { name }).first().click();
		await expect(page).toHaveTitle(/^\(2\) /);
		await grade(/Recalled/);
		await expect(queue.locator('[data-entry-id="entry"] button').first()).toBeEnabled();
		await expect(page).toHaveTitle(/^\(2\) /);
		await grade(/Recalled/);
		await expect(page).toHaveTitle(/^\(1\) /);
		if (!reduced) expect(await page.evaluate(() => sessionStorage.finalHeat)).toBe("100");
		await page.getByRole("link", { name: "Library", exact: true }).click();
		await expect(page).toHaveTitle(/^\(1\) /);
		await page.getByRole("link", { name: "Today", exact: true }).click();
		await grade(/Needed help/);
		await expect(page).not.toHaveTitle(/^\(\d+\)/);
		await expect(queue.locator(".resting")).toBeVisible();
		await expect(queue.locator(".departing")).toHaveCount(0);
		if (!reduced) expect(await page.evaluate(() => sessionStorage.finalHeat)).toBe("0");
		await page.getByRole("link", { name: "Library", exact: true }).click();
		await page.getByRole("link", { name: "Today", exact: true }).click();
		await expect(queue.locator(".resting")).toBeVisible();
		expect(await page.evaluate(() => ["clears", "warms", "exits"].map(k => Number(sessionStorage.getItem(k))))).toEqual(
			reduced ? [0, 0, 0] : [1, 1, 2],
		);
	});
}

test("a username moves from Discover to the matching public profile only on direct navigation", async ({ page }) => {
	const person = {
		handle: "byte_stream", name: "Byte Stream", discoverable: true,
		following: false, links: [], lists: [], badges: [],
	};
	await page.route("**/rest/v1/rpc/community", (route) => {
		const { p_page, p_key } = route.request().postDataJSON();
		return route.fulfill({
			json: p_page === "discover" ? [person]
				: p_page === "profile" && p_key === person.handle ? person : [],
		});
	});
	await page.addInitScript(() => {
		const animate = Element.prototype.animate;
		Element.prototype.animate = function (frames, options) {
			const animation = animate.call(this, frames, options);
			if (this.matches(".public-page .profile-hero p"))
				this.setAttribute("data-travel", String(animation.effect!.getTiming().duration));
			return animation;
		};
	});
	await page.goto("/community?discover");
	await page.getByRole("link", { name: /@byte_stream/ }).click();
	const handle = page.locator(".public-page .profile-hero p").first();
	await expect(handle).toHaveText("@byte_stream");
	await expect(handle).toHaveAttribute("data-travel", "280");
	await page.reload();
	await expect(handle).toHaveText("@byte_stream");
	await expect(handle).not.toHaveAttribute("data-travel", /.+/);
});

async function accountLink(page: Page, name: string) {
	await page.getByRole("button", { name: "Account" }).click();
	await page
		.getByRole("dialog")
		.getByRole("link", { name: new RegExp("^" + name) })
		.click();
}
async function fits(page: Page) {
	expect(
		await page
			.locator("body")
			.evaluate((el) => el.scrollWidth <= window.innerWidth),
	).toBe(true);
}
for (const [url, catalog] of [
	["https://codeforces.com/contest/4/problem/A", "late"],
	["https://codeforces.com/problemset/problem/4/A", "offline"],
	["https://example.org/?q=1", "manual"],
] as const)
	test(
		catalog +
			" · keyboard, mobile retry, review, move reminder, reload, calendar",
		async ({ page }) => {
			await page.setViewportSize({ width: 360, height: 800 });
			let saved = false;
			const calls: string[] = [];
			const events: object[] = [];
			const row = { ...sample };
			await page.route("**/rest/v1/**", async (route) => {
				const req = route.request();
				const body = req.postDataJSON();
				const reply = (json: unknown, status = 200) =>
					route.fulfill({ json, status });
				switch (new URL(req.url()).pathname.split("/").pop()) {
					case "practice_library":
						return reply(saved ? [row] : []);
					case "practice_events":
						return reply(events);
					case "problem_catalog":
						expect(catalog).not.toBe("manual");
						if (catalog === "offline") return reply({ code: "offline" }, 400);
						return reply([
							{
								title: "Watermelon",
								platform_difficulty: "800",
								topics: ["Math"],
							},
						]);
					case "save_practice": {
						calls.push(body.p_request_id);
						if (calls.length === 1)
							return reply({ code: "temporary_failure" }, 400);
						expect(body.p_account_id).toBe("a");
						expect(body.p_input.practiceDay).toBe("2026-05-31");
						expect(body.p_input.draft.title).toBe("My own title");
						expect(body.p_input.draft.url).toBe(url);
						Object.assign(row, {
							title: body.p_input.draft.title,
							url: body.p_input.draft.url,
						});
						saved = true;
						events.push({
							id: "first",
							entry_id: row.id,
							practice_day: row.practice_day,
							kind: "first_solve",
						});
						return reply({
							requestId: body.p_request_id,
							result: "solved",
							entry: row,
						});
					}
					case "review_result": {
						expect(body.p_owner).toBe("a");
						expect(body.p_targets).toEqual([
							{ id: row.id, version: row.version },
						]);
						if (body.p_action === "need_help")
							events.push({
								id: "retry",
								kind: "review",
								entry_id: row.id,
								practice_day: "2026-06-01",
								outcome: "need_help",
							});
						row.version++;
						row.due_day = body.p_date;
						return reply({ entries: [row], unlocked: [] });
					}
					default:
						return reply([], 404);
				}
			});
			await page.goto("/?as=a");
			const log = page.getByRole("button", {
				name: "Log a solve",
				exact: true,
			});
			await log.focus();
			await page.keyboard.press("Enter");
			const dialog = page.getByRole("dialog");
			const outage =
				catalog === "offline"
					? page.waitForResponse("**/problem_catalog?*")
					: null;
			await dialog.getByLabel("Problem URL").fill(url);
			const title = dialog.getByLabel("Problem title");
			await title.fill("My own title");
			if (catalog === "late")
				await expect(dialog.getByText(/Source rating 800/)).toBeVisible();
			if (outage) await outage;
			await expect(title).toHaveValue("My own title");
			await dialog.getByLabel("Yesterday").check();
			await fits(page);
			await dialog.getByRole("button", { name: "Mark solved" }).click();
			await expect(dialog.getByRole("alert")).toContainText("Retry");
			await dialog.getByRole("button", { name: "Retry save" }).click();
			await expect(dialog).toHaveCount(0);
			await expect(page.getByText(/Solve saved/)).toBeVisible();
			expect(calls).toHaveLength(2);
			expect(calls[0]).toBe(calls[1]);
			await page.getByRole("button", { name: /Needed help/ }).click();
			await expect(page.getByText("All caught up.")).toBeVisible();
			await expect(page.locator(".retry-line")).toContainText(
				"Retry 02 Jun 2026",
			);
			await page.getByRole("link", { name: "Library", exact: true }).click();
			const library = page.getByRole("region", { name: "Library" });
			await expect(library).toContainText("Due 02 Jun 2026");
			await library.getByLabel("Edit My own title").click();
			await dialog.getByText("Schedule and more").click();
			await dialog.getByRole("button", { name: "Move reminder" }).click();
			await dialog.getByLabel("Next review").fill("2026-06-04");
			await dialog.getByRole("button", { name: "Save changes" }).click();
			await expect(library).toContainText("Due 04 Jun 2026");
			await page.reload();
			await expect(library).toContainText("Due 04 Jun 2026");
			await accountLink(page, "Calendar");
			await expect(page.getByLabel("Practice calendar")).toContainText(
				"Needed help · My own title",
			);
			await expect(page.getByLabel("04 Jun 2026 due")).toBeVisible();
			await fits(page);
		},
	);
test("two tabs send the original version and a stale review shows a reload prompt", async ({
	page,
	context,
}) => {
	const second = await context.newPage();
	const versions: number[] = [];
	const current = { ...sample };
	await context.route("**/rest/v1/**", async (route) => {
		const req = route.request();
		const path = new URL(req.url()).pathname;
		if (path.endsWith("review_result")) {
			const submitted = req.postDataJSON().p_targets[0].version;
			versions.push(submitted);
			if (submitted !== current.version)
				return route.fulfill({
					status: 400,
					json: {
						code: "P0001",
						message:
							"This entry changed in another tab. Reload to see its latest schedule.",
					},
				});
			current.version++;
			current.due_day = "2026-06-04";
			return route.fulfill({ json: { entries: [current], unlocked: [] } });
		}
		return route.fulfill({
			json: path.endsWith("practice_library") ? [current] : [],
		});
	});
	for (const tab of [page, second]) {
		await tab.goto("/?as=a");

		await expect(
			tab.getByRole("link", { name: "Private title" }),
		).toHaveAttribute("href", sample.url);
	}
	await page.getByRole("button", { name: /Recalled/ }).click();
	await expect(page.getByText("04 Jun 2026", { exact: true })).toBeVisible();
	await second.getByRole("button", { name: /Recalled/ }).click();
	await expect(second.getByRole("alert")).toContainText("another tab");
	await second.reload();
	await expect(second.getByText("04 Jun 2026", { exact: true })).toBeVisible();
	expect(versions).toEqual([1, 1]);
});
test("owner, follower and anonymous visitor use separate sessions for sharing and revocation", async ({
	browser,
	baseURL,
}) => {
	const [a, b, visitor] = await Promise.all(
		[1, 2, 3].map(() => browser.newPage({ baseURL })),
	);
	let profile: Profile = {
		handle: "test_a",
		display_name: "Test A",
		links: [],
		activity: false,
		ranked: false,
		discoverable: false,
	};
	let list: Collection | undefined;
	let following = false;
	for (const [page, owner] of [
		[a, "a"],
		[b, "b"],
		[visitor, ""],
	] as const) {
		await page.route("**/rest/v1/**", async (route) => {
			const req = route.request();
			const body = req.postDataJSON();
			const send = (json: unknown) => route.fulfill({ json });
			const endpoint = new URL(req.url()).pathname.split("/").pop();
			if (endpoint === "my_network") {
				const outgoing = owner === "b" && following,
					incoming = owner === "a" && following;
				const people =
					body.p_tab === "following" && outgoing
						? [
								{
									handle: "test_a",
									name: profile.discoverable ? "Test A" : "",
									discoverable: profile.discoverable,
									following: true,
								},
							]
						: body.p_tab === "followers" && incoming
							? [
									{
										handle: "test_b",
										name: "",
										discoverable: false,
										following: false,
									},
								]
							: [];
				return send({
					following: Number(outgoing),
					followers: Number(incoming),
					people,
				});
			}
			if (endpoint === "community") {
				switch (body.p_page) {
					case "own_lists":
						return send(owner === "a" && list ? [list] : []);
					case "profile":
						return send(
							profile.discoverable
								? {
										handle: "test_a",
										name: "Test A",
										links: [],
										badges: [],
										lists: [],
									}
								: null,
						);
					case "list":
						return send(
							list?.published
								? {
										title: list.title,
										description: "",
										handle: "test_a",
										items: [
											{
												title: list.items[0].title,
												url: sample.url,
											},
										],
									}
								: null,
						);
					case "discover":
						return send(
							profile.discoverable
								? [
										{
											handle: "test_a",
											name: "Test A",
											following,
										},
									]
								: [],
						);
					case "weekly":
						return send(
							profile.ranked
								? [
										{
											handle: "test_a",
											points: 1,
											rank: 1,
											solved: 1,
										},
									]
								: [],
						);
					case "feed":
						return send(
							list?.published && following
								? [
										{
											title: list.title,
											handle: "test_a",
											list_id: list.id,
											happened: sample.logged_at,
										},
									]
								: [],
						);
				}
			}
			expect(owner).toBeTruthy();
			if (endpoint === "practice_library")
				return send(owner === "a" ? [sample] : []);
			if (endpoint === "profiles") {
				if (body) {
					expect(body.user_id).toBe(owner);
					profile = body;
				}
				return send(owner === "a" ? [profile] : []);
			}
			if (endpoint === "edit_community") {
				expect(body.p_owner).toBe(owner);
				if (body.p_action === "save_list")
					list = { ...body.p_input, id: "public-list" };
				else following = body.p_action === "follow";
				return send(null);
			}
			return send([]);
		});
	}
	await a.goto("/settings?as=a");
	await a.getByLabel(/Make profile public/).check();
	await a.getByLabel(/Join the leaderboard/).check();
	await a.getByRole("button", { name: "Save profile" }).click();
	await expect(a.getByText("Profile saved.")).toBeVisible();
	await accountLink(a, "My lists");
	await a.getByText("New list").click();
	await a.getByLabel("List title").fill("Dynamic practice");
	await a.getByLabel("Add from library").selectOption("entry");
	await a.getByText("Add to list").click();
	await a.getByLabel("Public title").fill("Two Sum");
	await a.getByLabel(/Publish to anyone/).check();
	await a.getByText("Save and publish").click();
	await expect(a.getByText(/Open public link/)).toBeVisible();
	await visitor.goto("/u/test_a");
	await expect(visitor.getByRole("heading", { name: "Test A" })).toBeVisible();
	await visitor.goto("/list/public-list");
	await visitor.reload();
	await expect(visitor.getByRole("link", { name: /Two Sum/ })).toBeVisible();
	await expect(visitor.locator("body")).not.toContainText(
		/private-tag|Private title|Confidence/,
	);
	await b.goto("/?as=b");
	await expect(b.getByText("No reviews due.")).toBeVisible();
	await b.getByRole("link", { name: "Friends" }).click();
	await b.getByRole("link", { name: /Discover profiles/ }).click();
	await b.getByRole("button", { name: "Follow", exact: true }).click();
	await expect(b.getByText("Unfollow")).toBeVisible();
	await b.locator(".community-tabs").getByText("Following").click();
	await b.reload();
	await expect(b.locator(".connections").getByText("@test_a")).toBeVisible();
	await b.getByRole("button", { name: "Activity" }).click();
	await expect(b.getByText("Dynamic practice")).toBeVisible();
	await accountLink(a, "Profile");
	await a.getByRole("button", { name: /Followers 1/ }).click();
	await expect(a.getByText("@test_b")).toBeVisible();
	await accountLink(a, "My lists");
	await accountLink(b, "Leaderboard");
	await expect(b.getByRole("cell", { name: "@test_a" })).toBeVisible();
	await a.getByRole("button", { name: "Edit" }).click();
	await a.getByLabel(/Publish to anyone/).uncheck();
	await a.getByText("Save privately").click();
	await expect(a.getByText("1 problem · Private")).toBeVisible();
	await visitor.reload();
	await expect(visitor.getByText("Page unavailable")).toBeVisible();
	await accountLink(a, "Settings");
	await a.getByLabel(/Join the leaderboard/).uncheck();
	await a.getByLabel(/Make profile public/).uncheck();
	await a.getByRole("button", { name: "Save profile" }).click();
	await expect(a.getByText("Profile saved.")).toBeVisible();
	await b.goto("/leaderboard?as=b");
	await expect(b.getByText(/No shared scores/)).toBeVisible();
	await b.getByRole("link", { name: "Friends" }).click();
	await b.locator(".community-tabs").getByText("Following").click();
	await expect(b.getByText("Private profile")).toBeVisible();
	await b.getByRole("button", { name: "Unfollow" }).click();
	await expect(b.getByText(/not following anyone/)).toBeVisible();
	await b.getByRole("button", { name: "Activity" }).click();
	await expect(b.getByText(/No shared activity/)).toBeVisible();
	await visitor.goto("/u/test_a");
	await expect(visitor.getByText("Page unavailable")).toBeVisible();
	await Promise.all([a, b, visitor].map((page) => page.close()));
});
test("dashboard fits narrow, tablet and desktop screens", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByText("2 due · Coldest first")).toBeVisible();
	for (const width of [1440, 1024, 940, 768, 390, 360, 320]) {
		await page.setViewportSize({ width, height: 860 });
		await fits(page);
		if ([1440, 360].includes(width))
			await page.screenshot({
				animations: "disabled",
				path: "tmp/dashboard-" + width + ".png",
			});
	}
});

test("all twelve badge designs, progress, permanent awards and sharing controls", async ({
	page,
}) => {
	let unlocked = false;
	let visible = false;
	let failWrite = false;
	await page.route("**/rest/v1/**", async (route) => {
		const req = route.request();
		const send = (json: unknown) => route.fulfill({ json });
		const resource = new URL(req.url()).pathname.split("/").pop();
		if (resource === "practice_library")
			return send([{ ...sample, archived: true, topics: ["Arrays", "Math"] }]);
		if (resource === "practice_events")
			return send([
				{
					entry_id: sample.id,
					id: "one",
					practice_day: "2026-05-31",
					kind: "first_solve",
				},
			]);
		if (resource === "badge_awards") {
			expect(new URL(req.url()).searchParams.get("user_id")).toBe("eq.a");
			if (req.method() === "PATCH") {
				if (failWrite)
					return route.fulfill({
						status: 403,
						json: { code: "42501" },
					});
				expect(new URL(req.url()).searchParams.get("code")).toBe("eq.streak10");
				visible = req.postDataJSON().visible;
				return send({ visible });
			}
			return send(
				unlocked
					? [
							{
								code: "streak10",
								earned_on: "2026-05-01",
								visible,
								badge_definitions: { title: "10-day streak" },
							},
						]
					: [],
			);
		}
		return send([]);
	});
	await page.goto("/?as=a");
	await accountLink(page, "Badges");
	await expect(page.getByText("0 of 12 earned")).toBeVisible();
	await expect(page.getByText("Locked", { exact: true })).toHaveCount(12);
	await expect(page.locator("article .badge-art")).toHaveCount(12);
	for (const [title, value] of [
		["10-day streak", "1"],
		["100-day streak", "1"],
		["50 problems solved", "1"],
		["20 topics practiced", "2"],
	]) {
		await expect(
			page.getByRole("progressbar", {
				name: title + " progress",
				exact: true,
			}),
		).toHaveAttribute("value", value);
	}
	for (const width of [1366, 1024, 768, 360, 320]) {
		await page.setViewportSize({ width, height: 900 });
		await fits(page);
		if ([1366, 360].includes(width))
			await page.screenshot({
				animations: "disabled",
				path: "tmp/badges-" + width + ".png",
			});
	}

	await page.getByRole("link", { name: "Stats" }).click();
	unlocked = true;
	await page.getByRole("link", { name: "View badges" }).click();
	await expect(page.getByText("1 of 12 earned")).toBeVisible();
	await page.getByRole("button", { name: /Sunrise/ }).click();
	await expect(page.getByText("Earned 01 May 2026")).toBeVisible();
	const checkbox = page.getByRole("checkbox", {
		name: "Show 10-day streak on public profile",
	});
	await expect(checkbox).not.toBeChecked();
	await checkbox.check();
	await expect(page.getByText("Badge visibility saved.")).toBeVisible();
	await expect(checkbox).toBeChecked();
	await checkbox.uncheck();
	await expect(checkbox).not.toBeChecked();
	await expect.poll(() => visible).toBe(false);
	await expect(checkbox).toBeEnabled();
	failWrite = true;
	await checkbox.click();
	await expect(page.getByRole("alert")).toContainText("Could not save");
	await expect(checkbox).not.toBeChecked();
	expect(visible).toBe(false);
});
test("public home, interactive review demo, policy links and missing page", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/?as=visitor");
	await expect(page.getByRole("slider")).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	for (const width of [1280, 768, 390, 320]) {
		await page.setViewportSize({ width, height: 855 });
		await fits(page);
		if (width === 1280 || width === 390)
			await page.screenshot({
				path: "tmp/landing-" + width + ".png",
				fullPage: true,
			});
	}
	if (process.env.UPDATE_SOCIAL) {
		await page.setViewportSize({ width: 1200, height: 630 });
		const style = await page.addStyleTag({
			content: `
				html { scrollbar-width: none }
				.landing .mast > *:not(.brand), .demo-jump, .curve-controls, .cooling p { display: none }
				.landing .mast .brand { font-size: 24px }
				.instrument { padding-top: 32px }
				.landing main h1 { font-size: 94px; margin: 16px 0 }
				.landing main .hero-text p { font-size: 23px; max-width: none }
				.cooling { margin-top: 40px }
				.scope-plot { height: 190px; margin-inline: 0 }
			`,
		});
		await page.evaluate(() => document.fonts.ready);
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
		);
		await expect(page.locator(".time-axis")).toBeInViewport({ ratio: 1 });
		await page.screenshot({ path: "public/share.png" });
		await style.evaluate((el) => el.parentNode?.removeChild(el));
	}
	for (const name of ["Terms", "Privacy", "Cookies", "Consent", "Copyright"]) {
		await page.getByRole("contentinfo").getByRole("link", { name }).click();
		await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
		await expect(
			page.getByRole("link", { name: "theabdullahcontact@gmail.com" }),
		).toBeVisible();
		await fits(page);
	}
	await page.goto("/missing?as=visitor");
	await expect(
		page.getByRole("heading", { name: "Page unavailable" }),
	).toBeVisible();
});
test("username rules, availability and saving a private profile together with the practice zone", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 900 });
	let saved = false;
	await page.route("**/rest/v1/**", async (route) => {
		const req = route.request();
		const body = req.postDataJSON();
		const path = new URL(req.url()).pathname;
		if (path.endsWith("handle_available"))
			return route.fulfill({ json: body.candidate !== "taken" });
		if (path.endsWith("finish_setup")) {
			expect(body).toMatchObject({
				p_owner: "new",
				p_handle: "new_user",
				p_name: "Demo",
				p_zone: "UTC",
			});
			saved = true;
			return route.fulfill({ status: 204 });
		}
		return route.fulfill({ json: [] });
	});
	await page.goto("/?as=new");
	const username = page.getByLabel("Username");
	const submit = page.getByRole("button", { name: "Continue" });
	await expect(page.getByText("Skip for now")).toHaveCount(0);
	await username.fill("2!");
	await expect(submit).toBeDisabled();
	await expect(page.locator("#rules .success")).toHaveCount(0);
	await username.fill("taken");
	await expect(page.getByText(/Taken. Try/)).toBeVisible();
	await expect(submit).toBeDisabled();
	await username.fill("New_User");
	await expect(page.locator("#rules .success")).toHaveCount(3);
	await expect(page.getByText("Available", { exact: true })).toBeVisible();
	await page.getByLabel("Display name").fill("Demo");
	await page.getByLabel("Practice time zone").selectOption("UTC");
	await fits(page);
	await page.screenshot({ path: "tmp/signup.png", fullPage: true });
	await submit.click();
	await expect(page.getByText("No reviews due.")).toBeVisible();
	await expect(
		page.getByRole("group", { name: "Default review intervals" }),
	).toBeVisible();
	await fits(page);
	await page.screenshot({ path: "tmp/first-day.png", animations: "disabled" });
	await page
		.getByRole("button", { name: "Fourth review after 14 days" })
		.click();
	await expect(page.locator(".review-path p")).toContainText(
		"14 days after the previous review",
	);
	await page.getByRole("button", { name: "Add your first problem" }).click();
	await expect(page.getByRole("dialog", { name: "Log problem" })).toBeVisible();
	expect(saved).toBe(true);
});
test("account deletion requires exact confirmation and handles an expired verification", async ({
	page,
}) => {
	let verified = false;
	let attempts = 0;
	await page.route("**/rest/v1/rpc/account_removal", async (route) => {
		const body = route.request().postDataJSON();
		if (body.p_step === "delete") {
			expect(body.p_confirm).toBe("DELETE");
			attempts++;
			return route.fulfill({ json: false });
		}
		expect(body.p_step).toBe("check");
		return route.fulfill({ json: verified });
	});
	await page.goto("/settings/delete?as=removal");
	await expect(
		page.getByRole("button", { name: "Verify with Google" }),
	).toBeVisible();
	await expect(page.getByRole("textbox")).toHaveCount(0);
	verified = true;
	await page.reload();
	const submit = page.getByRole("button", {
		name: "Permanently delete account",
	});
	await page.getByRole("textbox").fill("delete");
	await expect(submit).toBeDisabled();
	await page.getByRole("textbox").fill("DELETE");
	await submit.click();
	await expect(page.getByRole("alert")).toContainText("Verification expired");
	await expect(submit).toHaveCount(0);
	expect(attempts).toBe(1);
});
test("weekly global and following results stay distinct and fit on mobile", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 840 });
	const me = {
		handle: "test_account",
		solved: 2,
		points: 3,
		mine: true,
		rank: 1,
	};
	await page.route("**/rest/v1/rpc/community", (route) =>
		route.fulfill({
			json:
				route.request().postDataJSON().p_page === "weekly"
					? [
							me,
							{
								handle: "a_very_long_username_123",
								solved: 1,
								points: 2,
								rank: 2,
							},
						]
					: [me],
		}),
	);
	await page.goto("/leaderboard");
	await expect(page.getByRole("row")).toHaveCount(3);
	await expect(page.getByRole("button", { name: "Next week" })).toBeDisabled();
	await page.getByRole("button", { name: "Previous week" }).click();
	await expect(page.getByRole("button", { name: "Next week" })).toBeEnabled();
	await expect(page.getByRole("row")).toHaveCount(3);
	await fits(page);
	await page.screenshot({ path: "tmp/board.png", animations: "disabled" });
	await page.setViewportSize({ width: 320, height: 820 });
	await fits(page);
	for (const header of await page.getByRole("columnheader").all())
		expect(await header.evaluate((el) => el.clientHeight < 50)).toBe(true);
	await page.getByRole("button", { name: "Following" }).click();
	await expect(page.getByRole("row")).toHaveCount(2);
	await expect(
		page.getByText("No shared scores from people you follow."),
	).toBeVisible();
	await page.getByText("How scoring works").click();
	await expect(page.getByText(/First solves only/)).toBeVisible();
	await fits(page);
});
test("keyboard shortcuts, heatmap navigation and public profile layout", async ({
	page,
}) => {
	await page.goto("/");
	await expect(page.getByText("2 due · Coldest first")).toBeVisible();
	await page.getByLabel("01 Jun 2026 · 0 attempts").focus();
	await page.keyboard.press("ArrowUp");
	await expect(page.getByLabel("31 May 2026 · 3 attempts")).toBeFocused();
	await page.keyboard.press("/");
	await expect(page.getByRole("searchbox")).toBeFocused();
	await page.keyboard.press("n");
	await expect(page.getByRole("searchbox")).toHaveValue("n");
	await page.getByRole("heading", { level: 1 }).click();
	await page.keyboard.press("n");
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.keyboard.press("Escape");
	await page.route("**/rest/v1/rpc/community", (route) =>
		route.fulfill({
			json: {
				handle: "sample_journal",
				name: "Sample Journal",
				solved: 29,
				streak: 6,
				followers: 12,
				following_count: 5,
				links: ["https://example.com/"],
				today: "2026-06-01",
				activity_days: {
					"2026-06-01": 4,
					"2026-05-31": 2,
					"2026-05-30": 3,
				},
				badges: ["First Commit", "Recall", "10-day streak", "Cross-platform"],
				lists: [{ id: "example", title: "Two pointers" }],
			},
		}),
	);
	await page.goto("/u/sample_journal");
	await expect(
		page.getByRole("heading", { name: "Sample Journal" }),
	).toBeVisible();
	for (const width of [1152, 360, 320]) {
		await page.setViewportSize({ width, height: 820 });
		await fits(page);
		if (width === 360)
			await page.screenshot({
				path: "tmp/profile.png",
				fullPage: true,
				animations: "disabled",
			});
	}
});
test("mobile controls, profile previews, tiered gallery and single-line labels", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 820 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.route("**/rest/v1/**", (route) => {
		const path = new URL(route.request().url()).pathname;
		const send = (json: unknown) => route.fulfill({ json });
		if (path.endsWith("/my_network"))
			return send({
				following: 1,
				followers: 0,
				people: [
					{
						name: "Practice Lab",
						handle: "practice_lab",
						discoverable: true,
						following: true,
					},
				],
			});
		if (path.endsWith("/profiles"))
			return send([
				{
					handle: "code_archive",
					display_name: "Code Archive",
					links: [],
					discoverable: true,
					share_calendar: true,
				},
			]);
		if (path.endsWith("/practice_library")) return send([sample]);
		if (path.endsWith("/practice_events"))
			return send([
				{
					entry_id: "entry",
					practice_day: "2026-05-31",
					id: "event",
					kind: "first_solve",
				},
			]);
		if (path.endsWith("/badge_awards"))
			return send(
				[
					"first",
					"solves10",
					"solves50",
					"recall",
					"streak10",
					"streak30",
					"platforms3",
					"comeback",
					"topics20",
				].map((code) => ({
					code,
					earned_on: "2026-05-31",
					visible: false,
				})),
			);
		return send([]);
	});
	await page.goto("/settings?as=a");
	await expect(page.getByLabel("Make profile public")).toBeChecked();
	await fits(page);
	await page.screenshot({ path: "tmp/settings.png", fullPage: true });
	await accountLink(page, "Profile");
	await expect(page.locator(".plate")).toHaveCount(5);
	await expect(page.getByText("@practice_lab")).toBeVisible();
	await fits(page);
	await page.screenshot({ path: "tmp/me.png", fullPage: true });
	await page.getByRole("link", { name: /All badges/ }).click();
	await expect(page.getByText("9 of 12 earned")).toBeVisible();
	expect(
		await page
			.locator(".medallion>.badge-art")
			.first()
			.evaluate((el) => el.getBoundingClientRect().width),
	).toBeGreaterThan(80);
	await page.screenshot({ path: "tmp/gallery.png", fullPage: true });
	await page.getByRole("button", { name: /High Noon/ }).click();
	await expect(
		page.getByText("Practice for 30 consecutive days."),
	).toBeVisible();
	await page.screenshot({ path: "tmp/detail.png" });
	await page.keyboard.press("ArrowRight");
	await expect(
		page.getByText("Practice for 100 consecutive days."),
	).toBeVisible();
	await page.keyboard.press("ArrowLeft");
	await expect(
		page.getByText("Practice for 30 consecutive days."),
	).toBeVisible();
	await page.getByRole("button", { name: "Next badge" }).click();
	await expect(
		page.getByText("Practice for 100 consecutive days."),
	).toBeVisible();
	await page.locator(".badge-focus").evaluate((element) => {
		const point = (clientX: number) =>
			new Touch({ identifier: 1, target: element, clientX });
		element.dispatchEvent(
			new TouchEvent("touchstart", { bubbles: true, touches: [point(70)] }),
		);
		element.dispatchEvent(
			new TouchEvent("touchend", {
				bubbles: true,
				changedTouches: [point(250)],
			}),
		);
	});
	await expect(
		page.getByText("Practice for 30 consecutive days."),
	).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
});
for (const width of [320, 390, 432, 1280]) {
	test(
		"illustrative curve, keyboard grading and link validation at " + width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 785 });
			await page.emulateMedia({ reducedMotion: "reduce" });
			const external: string[] = [];
			page.on("request", (r) => {
				if (/\/rest\/v1|example\.org|accounts.google/.test(r.url()))
					external.push(r.url());
			});
			await page.goto("/?as=visitor");
			const slider = page.getByRole("slider");
			await expect(slider).toHaveAttribute("aria-valuetext", "7 days, heat 50");
			await slider.press("Home");
			await expect(slider).toHaveAttribute(
				"aria-valuetext",
				"0 days, heat 100",
			);
			await slider.press("End");
			await expect(slider).toHaveAttribute(
				"aria-valuetext",
				"30 days, heat 5",
			);
			if (width === 1280)
				expect(
					await page
						.locator("h1")
						.evaluate(
							(el) =>
								el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
						),
				).toBeLessThan(1.2);
			const journal = page.locator("#journal");
			await journal.getByText("Try your own problem link").click();
			const field = journal.getByLabel("Problem URL");
			await field.fill("ftp://example.org/task");
			await journal.getByText("Use link").click();
			await expect(journal.getByRole("alert")).toBeVisible();
			await field.fill("https://example.org/task");
			await field.press("Enter");
			await expect(journal.getByRole("link")).toHaveAttribute(
				"href",
				"https://example.org/task",
			);
			await journal.getByRole("button", { name: /Recalled/ }).press("1");
			await expect(journal.getByRole("status")).toContainText(
				"Next review in 3 days",
			);
			await journal.getByText("Try another outcome").click();
			await journal.getByRole("button", { name: /Needed help/ }).press("2");
			await expect(journal.getByRole("status")).toContainText(
				"Try again tomorrow",
			);
			expect(external).toEqual([]);
			await fits(page);
		},
	);
	test(
		"profile stays painted, connections and race board at " + width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 805 });
			await page.goto("/?as=visitor#community");
			const stage = page.locator("#community");
			const toggle = stage.getByRole("switch", { name: "Public profile" });
			await toggle.scrollIntoViewIfNeeded();
			const base = await stage.evaluate((el) => el.clientHeight);
			const frames = page.evaluate(async () => {
				let blank = 0;
				for (let i = 0; i < 60; i++) {
					await new Promise(requestAnimationFrame);
					const rect = document
						.querySelector(".people")!
						.getBoundingClientRect();
					const el = document.elementFromPoint(innerWidth / 2, rect.top + 22);
					if (!el?.closest(".people")) blank++;
				}
				return blank;
			});
			for (let i = 0; i < 4; i++) {
				await toggle.click();
				await expect(stage.getByRole("status")).toContainText(
					i % 2 ? "Only you" : "Anyone",
				);
				expect(await stage.evaluate((el) => el.clientHeight)).toEqual(base);
				expect(
					await stage
						.locator(".people")
						.evaluate((el) => getComputedStyle(el).opacity),
				).toBe("1");
			}
			expect(await frames).toBe(0);
			await stage.getByText("Connections", { exact: true }).click();
			await stage.getByRole("button", { name: "Follow @vector" }).click();
			await stage
				.getByRole("button", { name: "Following", exact: true })
				.first()
				.click();
			await expect(stage.locator(".person")).toHaveCount(2);
			await stage.getByRole("button", { name: "Followers" }).click();
			await expect(stage.getByText("@stacked")).toBeVisible();
			await stage.getByRole("button", { name: "Leaderboard" }).click();
			await stage.getByRole("switch").click();
			await expect(stage.locator(".board-row").nth(1)).toContainText(
				"@bytefold",
			);
			await stage.getByText("Following", { exact: true }).click();
			await expect(stage.locator(".board-row")).toHaveCount(3);
			await fits(page);
		},
	);
}
test("grade hold and the first-visit drawing respect motion preferences", async ({
	page,
}) => {
	await page.goto("/?as=visitor");
	await expect(page.locator(".first-visit")).toBeVisible();
	await page.reload();
	await expect(page.locator(".instrument")).toBeVisible();
	await expect(page.locator(".first-visit")).toHaveCount(0);
	const row = page.locator(".grade-row");
	await row.getByRole("button", { name: /Recalled/ }).click();
	await expect(row.locator(".heat-meter strong")).toHaveText("100");
	await expect(page.locator(".demo-answer")).toBeVisible();
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.getByText("Try another outcome").click();
	await row.getByRole("button", { name: /Needed help/ }).click();
	await expect(page.locator(".demo-answer")).toBeVisible({ timeout: 750 });
});
test("Commands, L, sorting both ways and direct editing", async ({ page }) => {
	await page.goto("/");
	await expect(page.locator(".queue")).toBeVisible();
	await page.keyboard.press("l");
	await expect(page.getByLabel("Problem URL")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.locator("dialog")).toHaveCount(0);
	await page.keyboard.press("Control+k");
	await page.getByLabel("Find a command").fill("Library");
	await page.keyboard.press("Enter");
	await expect(page.getByRole("dialog")).toHaveCount(0);
	const table = page.getByRole("table");
	await table
		.getByRole("button", { name: /Problem/ })
		.first()
		.click();
	await expect(table.locator("th").nth(1)).toHaveAttribute(
		"aria-sort",
		"ascending",
	);
	await table.locator("th").nth(1).getByRole("button").click();
	await expect(table.locator("th").nth(1)).toHaveAttribute(
		"aria-sort",
		"descending",
	);
	await table.locator(".problem-name").first().click();
	await expect(
		page.getByRole("dialog", { name: "Edit problem" }),
	).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a slow library request shows the computer loader while the journal is private", async ({
	page,
}) => {
	let release!: () => void;
	const ready = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route("**/rest/v1/practice_library?*", async (route) => {
		await ready;
		await route.fulfill({ json: [sample] });
	});
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto("/?as=a");
	await expect(page.locator(".boot svg")).toBeVisible();
	await expect(page.getByText("Private title")).toHaveCount(0);
	await page.screenshot({ path: "tmp/loading.png" });
	release();
	await expect(page.getByText("Private title")).toBeVisible();
	await expect(page.locator(".boot")).toHaveCount(0);
});

for (const width of [360, 1280]) {
	test(
		"log morph and review restore their own trigger at " + width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 780 });
			await page.goto("/");
			const log = page.getByRole("button", {
				name: "Log a solve",
				exact: true,
			});
			const dialog = page.locator("dialog[open]");
			await log.click();
			await expect(log).toHaveAttribute("data-dialog-origin", "");
			await expect(dialog.locator(".dialog-plus")).toHaveCount(1);
			await page.keyboard.press("Escape");
			await expect(dialog).toHaveCount(0);
			await expect(log).toBeFocused();
			const help = page.getByRole("button", { name: /^Edit / }).first();
			await help.click();
			await expect(help).toHaveAttribute("data-dialog-origin", "");
			await dialog.getByLabel("Close").click();
			await expect(dialog).toHaveCount(0);
			await expect(help).toBeFocused();
			await page.emulateMedia({ reducedMotion: "reduce" });
			await log.click();
			await expect(page.locator("[data-dialog-origin]")).toHaveCount(0);
			await page.mouse.click(2, 4);
			await expect(dialog).toHaveCount(0);
			await expect(log).toBeFocused();
		},
	);
}
test("suggestions, tag search, combined filters, private edits and deletion preserve the calendar", async ({
	page,
}) => {
	let reads = 0;
	let deleted = false;
	let labels = { tags: ["dp", "private-tag"], languages: ["rust", "java"] };
	await page.route("**/rest/v1/**", (route) => {
		const req = route.request();
		const path = new URL(req.url()).pathname.split("/").pop();
		const send = (json: unknown) => route.fulfill({ json });
		if (path === "practice_library") {
			reads++;
			return send(deleted ? [] : [{ ...sample, ...labels }]);
		}
		if (path === "practice_events")
			return send([
				{
					id: "first",
					entry_id: deleted ? null : "entry",
					kind: "first_solve",
					practice_day: "2026-06-01",
				},
			]);
		if (path === "edit_problem") {
			const { p_entry, p_owner, p_details, p_before } = req.postDataJSON();
			expect(p_owner).toBe("a");
			expect(p_entry).toBe(sample.id);
			expect(p_before.title).toBe("Private title");
			expect(p_details).toMatchObject({
				title: "New title",
				url: "https://example.org/new",
				heading: "New heading",
				confidence: "High",
				personalDifficulty: "Easy",
			});
			labels = { tags: p_details.tags, languages: p_details.languages };
			return send({
				...sample,
				...p_details,
				personal_difficulty: p_details.personalDifficulty,
			});
		}
		if (path === "delete_problem") {
			expect(req.postDataJSON()).toEqual({ p_owner: "a", p_entry: "entry" });
			deleted = true;
			return send("entry");
		}
		return send([]);
	});
	await page.goto("/?as=a");
	await page.getByRole("button", { name: "Log a solve", exact: true }).click();
	const tags = page.locator("#private-tags");
	await tags.fill(" Array, ARRAY,pr");
	await page.getByRole("option", { name: "private-tag" }).click();
	await expect(tags).toHaveValue("array, private-tag, ");
	await page.locator("#programming-language").fill("JAVA,java, RU");
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("Enter");
	await expect(page.locator("#programming-language")).toHaveValue(
		"java, rust, ",
	);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("button", { name: "Search by tag" })).toHaveCount(
		0,
	);
	await page.getByRole("link", { name: "Library" }).click();
	await page.locator("#library-tag").selectOption("dp");
	await expect(page.locator("#library-tag")).toHaveValue("dp");
	await page.locator("#library-language").selectOption("rust");
	const manage = page.getByLabel("Edit Private title");
	await manage.click();
	const modal = page.getByRole("dialog");
	await modal.getByLabel("Problem URL").fill("https://example.org/new");
	await expect(modal.getByText(/Published lists containing/)).toBeVisible();
	await modal.getByLabel("Problem title").fill("New title");
	await modal.getByLabel(/Problem heading/).fill("New heading");
	await modal.getByLabel("Confidence").selectOption("High");
	await modal.getByLabel("Personal difficulty").selectOption("Easy");
	await modal.getByLabel("Private tags").fill("API,api,,,");
	await modal.getByLabel("Programming languages").fill("JAVa,JAVA,c++");
	await modal.getByText("Save changes").click();
	await expect(modal).toHaveCount(0);
	expect(labels).toEqual({ tags: ["api"], languages: ["java", "c++"] });
	await expect(page.locator("#library-tag option")).toHaveCount(2);
	await page.getByLabel("Edit New title").click();
	await expect(modal.getByLabel("Problem title")).toHaveValue("New title");
	await modal.getByText("Schedule and more").click();
	await modal.getByRole("button", { name: "Delete problem" }).click();
	const remove = modal.getByRole("button", { name: "Delete problem" });
	await expect(remove).toBeDisabled();
	await modal.getByRole("checkbox").check();
	await remove.click();
	await expect(modal).toHaveCount(0);
	await expect(page.locator("#library-tag option")).toHaveCount(1);
	await expect(page.locator("#library-language option")).toHaveCount(1);
	expect(reads).toBe(1);
	await accountLink(page, "Calendar");
	await expect(page.locator(".day-summary")).toContainText(
		"Solved · Deleted problem",
	);
});
test("own list opens privately, revisits reuse it and deletion leaves the library", async ({
	page,
}) => {
	let reads = 0;
	await page.route("**/rest/v1/**", (route) => {
		const req = route.request();
		const path = new URL(req.url()).pathname.split("/").pop();
		const send = (json: unknown) => route.fulfill({ json });
		if (path === "practice_library") return send([sample]);
		if (path === "community") {
			reads++;
			return send([
				{
					id: "abc",
					title: "Mine",
					items: [{ id: "entry", title: "Two Sum" }],
					published: false,
				},
			]);
		}
		if (path === "problem_lists") {
			expect(req.method()).toBe("DELETE");
			expect(new URL(req.url()).searchParams.get("user_id")).toBe("eq.a");
			return send({ id: "abc" });
		}
		return send([]);
	});
	await page.goto("/lists?as=a");
	const list = page.getByRole("button", { name: "Open Mine" });
	await list.click();
	await expect(page.getByRole("link", { name: /Two Sum/ })).toHaveAttribute(
		"href",
		sample.url,
	);
	await page.getByRole("button", { name: "Edit list" }).click();
	await expect(page.getByLabel("List title")).toHaveValue("Mine");
	await page.keyboard.press("Escape");
	await page.getByRole("link", { name: "Library" }).click();
	await page.getByRole("link", { name: "My lists" }).click();
	await list.click();
	expect(reads).toBe(1);
	await page.getByRole("dialog").getByText("Delete", { exact: true }).click();
	await page.getByRole("button", { name: "Delete list" }).click();
	await expect(list).toHaveCount(0);
	await page.getByRole("link", { name: "Library" }).click();
	await expect(page.getByText("Private title")).toBeVisible();
});
test("phone log saves normalized names, announces a badge and finds the tag in Library", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 780 });
	let stored = false;
	await page.route("**/rest/v1/**", (route) => {
		const request = route.request();
		const path = new URL(request.url()).pathname.split("/").pop();
		if (path === "save_practice") {
			const { p_request_id, p_input } = request.postDataJSON();
			expect(p_input.draft.tags).toEqual(["arrays", "dp"]);
			expect(p_input.draft.languages).toEqual(["java", "c#"]);
			stored = true;
			return route.fulfill({
				json: {
					requestId: p_request_id,
					result: "solved",
					entry: { ...sample, ...p_input.draft },
					unlocked: ["first"],
				},
			});
		}
		return route.fulfill({ json: [] });
	});
	await page.goto("/?as=a");
	await page.getByRole("button", { name: "Log a solve", exact: true }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel("Problem URL").fill("https://example.org/exercise");
	await dialog.getByLabel("Problem title").fill("Exercise");
	await dialog.getByLabel(/Private tags/).fill(" ,arrays, ARRAYS, DP,,,");
	await dialog.getByLabel(/Programming languages/).fill("java, JAVA,JAvA,c#, ");
	await dialog.getByRole("button", { name: "Mark solved" }).click();
	await expect(page.locator(".badge-burst")).toContainText("First Commit");
	expect(stored).toBe(true);
	await page.getByRole("link", { name: "Library" }).click();
	await page.getByRole("button", { name: /Filters/ }).click();
	await page.locator("#library-tag").selectOption("arrays");
	await expect(page.locator("#library-tag")).toHaveValue("arrays");
	await expect(page.locator(".library .language-pill")).toHaveText([
		"java",
		"c#",
	]);
	await fits(page);
});

test("a newly awarded badge celebrates once and a review updates without reloading the library", async ({
	page,
}) => {
	let reads = 0;
	await page.route("**/rest/v1/**", (route) => {
		const path = new URL(route.request().url()).pathname.split("/").pop();
		if (path === "practice_library") {
			reads++;
			return route.fulfill({ json: [sample] });
		}
		if (path === "review_result")
			return route.fulfill({
				json: {
					entries: [{ ...sample, due_day: "2026-06-08", version: 2 }],
					unlocked: ["review10"],
				},
			});
		return route.fulfill({ json: [] });
	});
	await page.goto("/?as=a");
	await page.getByRole("button", { name: /Recalled/ }).click();
	await expect(page.locator(".badge-burst")).toContainText("In Sync");
	await expect(page.locator(".badge-burst i")).toHaveCount(32);
	await expect(page.locator(".queue h2")).toBeFocused();
	await expect(page.getByText("All caught up.")).toBeVisible();
	expect(reads).toBe(1);
	await page.getByRole("link", { name: "Library", exact: true }).click();
	await expect(page.locator(".badge-burst")).toHaveCount(0, { timeout: 6000 });
});

test("rating labels stay above the controls and the picker leaves room for each option", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 840 });
	await page.goto("/");
	await page.getByRole("button", { name: "Log a solve", exact: true }).click();
	const form = page.getByRole("dialog", { name: "Log problem" });
	// Wait for the button-to-form reveal before measuring the resting layout.
	await form.evaluate((el) =>
		Promise.all(el.getAnimations().map((animation) => animation.finished)).then(
			() => undefined,
		),
	);
	const confidence = form.getByRole("combobox", {
		name: "Confidence",
		exact: true,
	});
	const difficulty = form.getByRole("combobox", {
		name: "Personal difficulty",
		exact: true,
	});
	for (const width of [1280, 390, 320]) {
		await page.setViewportSize({ width, height: 840 });
		for (const control of [difficulty, confidence]) {
			const shape = await control.evaluate((select) => {
				const label = select.closest("label")!;
				const caption = document.createRange();
				caption.selectNodeContents(label.firstChild!);
				const rect = select.getBoundingClientRect();
				return {
					lines: caption.getClientRects().length,
					above: caption.getBoundingClientRect().bottom < rect.top,
					height: rect.height,
				};
			});
			expect(shape.lines).toBe(1);
			expect(shape.above).toBeTruthy();
			expect(shape.height).toBeGreaterThanOrEqual(44);
		}
		expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
			true,
		);
		const d = (await difficulty.boundingBox())!,
			c = (await confidence.boundingBox())!;
		if (width === 320) expect(c.y).toBeGreaterThan(d.y + d.height);
		else expect(c.y).toBeCloseTo(d.y, 0);
	}
	await page.setViewportSize({ width: 1280, height: 840 });
	await confidence.click();
	await expect(confidence).toHaveCSS("appearance", "base-select");
	const options = confidence.locator("option");
	await expect(options.first()).toBeVisible();
	expect(
		await options.evaluateAll((rows) =>
			rows.every((row) => row.getBoundingClientRect().height >= 42),
		),
	).toBe(true);
	await page.keyboard.press("End");
	await page.keyboard.press("Enter");
	await expect(confidence).toHaveValue("High");
	await expect(difficulty).toHaveValue("Unknown");
});

for (const width of [360, 1280])
	test("page changes and reduced motion at " + width, async ({ page }) => {
		await page.setViewportSize({ width, height: 780 });
		await page.goto("/");
		const nav = page.getByRole("navigation", { name: "Main" });
		for (const name of ["Stats", "Library", "Today"]) {
			await nav.getByRole("link", { name }).click();
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
			await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(
				name,
			);
			await fits(page);
		}
		await page.emulateMedia({ reducedMotion: "reduce" });
		await nav.getByRole("link", { name: "Stats" }).click();
		await expect(page.locator(".streak-dial strong")).toHaveText("1");
		await expect(page.locator(".desk-page")).toHaveCSS(
			"animation-name",
			"none",
		);
	});
test("mobile shortcuts open the same journal and chart details follow the selected day", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 760 });
	await page.goto("/");
	const shortcuts = page.getByRole("navigation", { name: "Main" });
	const log = shortcuts.getByRole("button", {
		name: "Log a solve",
		exact: true,
	});
	await log.click();
	await expect(page.getByRole("dialog", { name: "Log problem" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(log).toBeFocused();
	await shortcuts.getByRole("link", { name: "Stats" }).click();
	const week = page.getByRole("region", {
		name: "Practice in the last seven days",
	});
	const active = week.getByRole("button", { name: "31 May 2026 · 3 attempts" });
	await active.click();
	await expect(week.getByText("New solves 3")).toBeVisible();
	await expect(week.getByText("Reviewed 0")).toBeVisible();
	await expect(week.getByText("Needed help 0")).toBeVisible();
	await active.press("ArrowRight");
	await expect(
		week.getByRole("button", { name: "01 Jun 2026 · 0 attempts" }),
	).toBeFocused();
	await expect(week.getByText("New solves 3")).toBeHidden();
	await page.getByRole("button", { name: "Account" }).click();
	await expect(page.getByRole("dialog", { name: "Account" })).toBeVisible();
	await page.keyboard.press("Escape");
	await shortcuts.getByRole("link", { name: "Today" }).click();
	await expect(page.getByText("2 due · Coldest first")).toBeVisible();
	await fits(page);
});
test("sidebar, calendar and mobile menu keep the selected item and keyboard focus", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/");
	await accountLink(page, "Calendar");
	async function aligned(selector: string) {
		await expect
			.poll(() =>
				page.locator(selector).evaluate((group) => {
					const selection = group
						.querySelector('[aria-current="page"],[aria-pressed="true"]')!
						.getBoundingClientRect();
					const marker = group
						.querySelector(".selection-marker")!
						.getBoundingClientRect();
					// Tabs have an underline, calendar and navigation have a full tile.
					const edge = group.classList.contains("segmented") ? "bottom" : "top";
					return (
						Math.abs(marker[edge] - selection[edge]) +
						Math.abs(marker.left - selection.left)
					);
				}),
			)
			.toBeLessThan(2);
	}

	await page.locator(".month button").nth(14).click();
	await aligned(".month");
	await expect(page.locator(".day-summary")).toContainText("15 Jun 2026");
	await page.setViewportSize({ width: 360, height: 650 });
	const menu = page.getByRole("button", { name: "Account" });
	await menu.click();
	await page.getByRole("dialog").getByRole("link", { name: "Profile" }).focus();
	await page.keyboard.press("Escape");
	await expect(menu).toBeFocused();
	await page.getByRole("link", { name: "Friends" }).click();
	await page.getByRole("button", { name: "Discover", exact: true }).click();
	await fits(page);
});
test("swiping over the weekly chart selects a day and respects reduced motion", async ({
	browser,
}) => {
	const page = await browser.newPage({
		hasTouch: true,
		isMobile: true,
		viewport: { width: 375, height: 785 },
	});
	try {
		await page.goto("/insights");
		const bars = page.locator(".bars");
		await expect(bars).toBeVisible();
		const box = (await bars.boundingBox())!;
		const client = await page.context().newCDPSession(page);
		const touch = (
			type: "touchStart" | "touchMove" | "touchEnd",
			fraction: number,
		) =>
			client.send("Input.dispatchTouchEvent", {
				type,
				touchPoints:
					type === "touchEnd"
						? []
						: [{ x: box.x + fraction * box.width, y: box.y + 25 }],
			});
		await touch("touchStart", 0.08);
		await touch("touchMove", 0.44);
		await touch("touchMove", 0.79);
		await touch("touchEnd", 0.79);
		await expect(bars.locator('[aria-pressed="true"]')).toHaveAccessibleName(
			"31 May 2026 · 3 attempts",
		);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await expect(bars.locator(".selection-marker")).toHaveCSS(
			"transition-duration",
			"0s",
		);
		await page.touchscreen.tap(box.x + 0.08 * box.width, box.y + 25);
		await expect(bars.locator('[aria-pressed="true"]')).toHaveAccessibleName(
			"26 May 2026 · 0 attempts",
		);
	} finally {
		await page.close();
	}
});

test("rail navigation and compact filters keep the library usable", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const nav = page.getByRole("navigation", { name: "Main" });
	for (const name of ["Stats", "Library"]) {
		await nav.getByRole("link", { name }).click();
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
		if (name === "Stats") {
			const chart = page.getByRole("region", {
				name: "Practice in the last seven days",
			});
			await chart
				.getByRole("button", { name: "31 May 2026 · 3 attempts" })
				.click();
			await expect(chart.getByText("31 May 2026 · 3 attempts")).toBeVisible();
		}
		await fits(page);
		await page.screenshot({ path: "tmp/new-" + name + ".png" });
	}
	await page.setViewportSize({ width: 320, height: 800 });
	const filters = page.getByRole("button", { name: /Filters/ });
	await expect(page.locator("#filter-selects")).toBeHidden();
	await filters.click();
	await page
		.getByRole("combobox", { name: "Status", exact: true })
		.selectOption("to-solve");
	await filters.click();
	await expect(filters).toHaveAccessibleName("Filters, 1 active");
	await expect(page.getByText("No matches found.")).toBeVisible();
	await page.getByRole("button", { name: "Clear" }).click();
	await expect(page.getByText("Two Sum")).toBeVisible();
	await fits(page);
	await page.getByRole("button", { name: "Account" }).click();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("searchbox")).toBeVisible();

	await nav.getByRole("link", { name: "Today" }).click();
	await expect(page.getByText("2 due · Coldest first")).toBeVisible();
});

test("homepage sign-in and consent navigation work without Google or profile requests", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const reads: string[] = [];
	page.on("request", (req) => {
		if (req.url().includes("/rest/v1/")) reads.push(req.url());
	});
	await page.goto("/?as=visitor");
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	const dialog = page.getByRole("dialog");
	await expect(
		dialog.getByRole("button", { name: "Continue with Google" }),
	).toBeVisible();
	await dialog.getByRole("link", { name: /Privacy & consent/ }).click();
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Consent & sharing",
	);
	await expect(
		page.getByText("Open profile settings", { exact: false }),
	).toHaveCount(0);
	await page.screenshot({ path: "tmp/consent.png" });
	await page.setViewportSize({ width: 360, height: 770 });
	await page.screenshot({ path: "tmp/consent-mobile.png" });
	await fits(page);
	await page.getByText("On this page").click();
	await page.getByRole("link", { name: "Public lists", exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "Public lists" }),
	).toBeInViewport();
	await page.reload();
	await expect(
		page.getByRole("heading", { name: "Public lists" }),
	).toBeInViewport();
	expect(reads).toHaveLength(0);
});

test("consent page routes signed-in readers to each sharing control without changing settings", async ({
	page,
}) => {
	const writes: string[] = [];
	page.on("request", (req) => {
		if (req.method() !== "GET") writes.push(req.method());
	});
	await page.goto("/consent?as=demo");
	for (const [label, path] of [
		["Manage connections", "/profile"],
		["Manage my lists", "/lists"],
		["Choose visible badges", "/badges"],
		["Manage leaderboard visibility", "/settings"],
		["Review deletion steps", "/settings/delete"],
	]) {
		await expect(
			page.getByRole("link", { name: new RegExp(label) }),
		).toHaveAttribute("href", path);
	}
	await page.getByRole("link", { name: /Open profile settings/ }).click();
	await expect(page.getByLabel("Make profile public")).not.toBeChecked();
	await expect(page.getByLabel("Share first solves")).not.toBeChecked();
	expect(writes).toHaveLength(0);
});

test("the login trace plays only once per return, and the geometric account mark stays available", async ({
	page,
}) => {
	await page.goto("/");
	await expect(page.locator(".rail-brand")).toBeVisible();
	await page.evaluate(() => sessionStorage.setItem("ssu-return", "1"));
	await page.reload();
	const logo = page.locator(".arriving>svg");
	await expect(logo).toHaveCSS("position", "fixed");
	await expect(logo).toHaveCSS("animation-name", "compress");
	await expect(logo).toHaveCSS("opacity", "0");
	await page.reload();
	await expect(
		page.getByRole("heading", { name: "Today", exact: true }),
	).toBeVisible();
	await expect(logo).toHaveCount(0);
	await expect(page.locator(".rail-bottom .profile-mark")).toHaveCount(1);
});
