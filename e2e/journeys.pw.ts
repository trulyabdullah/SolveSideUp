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
						if (catalog === "offline")
							return reply({ code: "offline" }, 400);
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
					case "change_reviews": {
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
						return reply(null);
					}
					default:
						return reply([], 404);
				}
			});
			await page.goto("/?as=a");
			const log = page.getByRole("button", { name: "Log problem" });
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
				await expect(
					dialog.getByText(/Source rating 800/),
				).toBeVisible();
			if (outage) await outage;
			await expect(title).toHaveValue("My own title");
			await dialog.getByLabel("Yesterday").check();
			await fits(page);
			await dialog.getByRole("button", { name: "Mark solved" }).click();
			await expect(dialog.getByRole("alert")).toContainText("Retry");
			await dialog.getByRole("button", { name: "Retry save" }).click();
			await expect(dialog.getByText(/Solve saved/)).toBeVisible();
			expect(calls).toHaveLength(2);
			expect(calls[0]).toBe(calls[1]);
			await page.keyboard.press("Escape");
			await expect(log).toBeFocused();
			await page.getByRole("button", { name: "Need help" }).click();
			await dialog.getByRole("button", { name: "Record review" }).click();
			const library = page.getByRole("region", { name: "Library" });
			await expect(library).toContainText("Due 2026-06-02");
			await library.getByLabel("Manage My own title").click();
			await dialog.getByLabel("Next review").fill("2026-06-04");
			await dialog.getByRole("button", { name: "Save changes" }).click();
			await expect(library).toContainText("Due 2026-06-04");
			await page.reload();
			await expect(library).toContainText("Due 2026-06-04");
			await expect(page.getByLabel("Practice calendar")).toContainText(
				"Needed help · My own title",
			);
			await expect(page.getByLabel("2026-06-04 due")).toBeVisible();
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
		if (path.endsWith("change_reviews")) {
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
			return route.fulfill({ json: 1 });
		}
		return route.fulfill({
			json: path.endsWith("practice_library") ? [current] : [],
		});
	});
	for (const tab of [page, second]) {
		await tab.goto("/?as=a");
		await tab.getByRole("button", { name: "Review first problem" }).click();
		await expect(
			tab.getByRole("link", { name: /Open problem/ }),
		).toHaveAttribute("href", sample.url);
	}
	await page.getByText("Record review").click();
	await expect(page.getByText("Due 2026-06-04")).toBeVisible();
	await second.getByText("Record review").click();
	await expect(second.getByRole("alert")).toContainText("another tab");
	await second.reload();
	await expect(second.getByText("Due 2026-06-04")).toBeVisible();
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
								? [{ handle: "test_a", points: 1, rank: 1 }]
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
	await a.getByLabel(/Publish my profile/).check();
	await a.getByLabel(/Show my username/).check();
	await a.getByRole("button", { name: "Save profile" }).click();
	await expect(a.getByText("Profile saved.")).toBeVisible();
	await a.getByRole("link", { name: "My lists" }).click();
	await a.getByText("New list").click();
	await a.getByLabel("List title").fill("Dynamic practice");
	await a.getByLabel("Add from library").selectOption("entry");
	await a.getByText("Add to list").click();
	await a.getByLabel("Public title").fill("Two Sum");
	await a.getByLabel(/Publish to anyone/).check();
	await a.getByText("Save and publish").click();
	await expect(a.getByText(/Open public link/)).toBeVisible();
	await visitor.goto("/u/test_a");
	await expect(
		visitor.getByRole("heading", { name: "Test A" }),
	).toBeVisible();
	await visitor.goto("/list/public-list");
	await visitor.reload();
	await expect(visitor.getByRole("link", { name: /Two Sum/ })).toBeVisible();
	await expect(visitor.locator("body")).not.toContainText(
		/private-tag|Private title|Confidence/,
	);
	await b.goto("/?as=b");
	await expect(b.getByText("No problems saved yet.")).toBeVisible();
	await b.getByRole("link", { name: "Community" }).click();
	await b.getByRole("button", { name: "Discover" }).click();
	await b.getByRole("button", { name: "Follow", exact: true }).click();
	await expect(b.getByText("Unfollow")).toBeVisible();
	await b.getByRole("button", { name: "Following" }).click();
	await expect(b.getByText("Dynamic practice")).toBeVisible();
	await b.getByRole("link", { name: "Leaderboard" }).click();
	await expect(b.getByRole("cell", { name: "@test_a" })).toBeVisible();
	await a.getByRole("button", { name: "Edit" }).click();
	await a.getByLabel(/Publish to anyone/).uncheck();
	await a.getByText("Save privately").click();
	await expect(a.getByText("1 problem · Private")).toBeVisible();
	await visitor.reload();
	await expect(visitor.getByText("Page unavailable")).toBeVisible();
	await a.getByRole("link", { name: "Settings" }).click();
	await a.getByLabel(/Show my username/).uncheck();
	await a.getByLabel(/Publish my profile/).uncheck();
	await a.getByRole("button", { name: "Save profile" }).click();
	await expect(a.getByText("Profile saved.")).toBeVisible();
	await b.goto("/leaderboard?as=b");
	await expect(b.getByText(/No shared scores/)).toBeVisible();
	await b.getByRole("link", { name: "Community" }).click();
	await expect(b.getByText(/Follow a public profile/)).toBeVisible();
	await visitor.goto("/u/test_a");
	await expect(visitor.getByText("Page unavailable")).toBeVisible();
	await Promise.all([a, b, visitor].map((page) => page.close()));
});
test("dashboard fits narrow, tablet and desktop screens", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByText("2 reviews due.")).toBeVisible();
	for (const width of [1440, 1024, 940, 768, 390, 360, 320]) {
		await page.setViewportSize({ width, height: 860 });
		await fits(page);
		if ([1440, 360].includes(width))
			await page.screenshot({ path: "tmp/dashboard-" + width + ".png" });
	}
});

test("all four badge designs, progress, permanent awards and sharing controls", async ({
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
			return send([
				{ ...sample, archived: true, topics: ["Arrays", "Math"] },
			]);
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
				expect(new URL(req.url()).searchParams.get("code")).toBe(
					"eq.streak10",
				);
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
	await page.getByRole("link", { name: "Badges" }).click();
	await expect(page.getByText("0 of 4 earned")).toBeVisible();
	await expect(page.getByText("Locked", { exact: true })).toHaveCount(4);
	await expect(page.locator("article .badge-art")).toHaveCount(4);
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
			await page.screenshot({ path: "tmp/badges-" + width + ".png" });
	}
	await page.getByLabel("Toggle menu").click();
	await page.getByRole("link", { name: "Insights" }).click();
	unlocked = true;
	await page.getByRole("link", { name: "View badges" }).click();
	await expect(page.getByText("1 of 4 earned")).toBeVisible();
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
