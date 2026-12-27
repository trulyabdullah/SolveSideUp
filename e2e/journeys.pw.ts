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
				await expect(dialog.getByText(/Source rating 800/)).toBeVisible();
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
			await page.getByLabel("Toggle menu").click();
			await page
				.getByRole("navigation")
				.getByRole("link", { name: "Library" })
				.click();
			const library = page.getByRole("region", { name: "Library" });
			await expect(library).toContainText("Due 02 Jun 2026");
			await library.getByLabel("Manage My own title").click();
			await dialog.getByLabel("Next review").fill("2026-06-04");
			await dialog.getByRole("button", { name: "Save changes" }).click();
			await expect(library).toContainText("Due 04 Jun 2026");
			await page.reload();
			await expect(library).toContainText("Due 04 Jun 2026");
			await page.getByLabel("Toggle menu").click();
			await page.getByRole("link", { name: "Calendar" }).click();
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
	await expect(page.getByText("04 Jun 2026", { exact: true })).toBeVisible();
	await second.getByText("Record review").click();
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
	await expect(visitor.getByRole("heading", { name: "Test A" })).toBeVisible();
	await visitor.goto("/list/public-list");
	await visitor.reload();
	await expect(visitor.getByRole("link", { name: /Two Sum/ })).toBeVisible();
	await expect(visitor.locator("body")).not.toContainText(
		/private-tag|Private title|Confidence/,
	);
	await b.goto("/?as=b");
	await expect(b.getByText("No reviews due.")).toBeVisible();
	await b.getByRole("link", { name: "Community" }).click();
	await b.getByRole("link", { name: /Discover profiles/ }).click();
	await b.getByRole("button", { name: "Follow", exact: true }).click();
	await expect(b.getByText("Unfollow")).toBeVisible();
	await b.getByRole("button", { name: "Following" }).click();
	await b.reload();
	await expect(b.getByText("@test_a")).toBeVisible();
	await b.getByRole("button", { name: "Activity" }).click();
	await expect(b.getByText("Dynamic practice")).toBeVisible();
	await a
		.getByRole("navigation")
		.getByRole("link", { name: "Profile", exact: true })
		.click();
	await a.getByRole("button", { name: /Followers 1/ }).click();
	await expect(a.getByText("@test_b")).toBeVisible();
	await a.getByRole("link", { name: "My lists" }).click();
	await b.getByRole("link", { name: "Leaderboard" }).click();
	await expect(b.getByRole("cell", { name: "@test_a" })).toBeVisible();
	await a.getByRole("button", { name: "Edit" }).click();
	await a.getByLabel(/Publish to anyone/).uncheck();
	await a.getByText("Save privately").click();
	await expect(a.getByText("1 problem · Private")).toBeVisible();
	await visitor.reload();
	await expect(visitor.getByText("Page unavailable")).toBeVisible();
	await a.getByRole("link", { name: "Settings" }).click();
	await a.getByLabel(/Join the leaderboard/).uncheck();
	await a.getByLabel(/Make profile public/).uncheck();
	await a.getByRole("button", { name: "Save profile" }).click();
	await expect(a.getByText("Profile saved.")).toBeVisible();
	await b.goto("/leaderboard?as=b");
	await expect(b.getByText(/No shared scores/)).toBeVisible();
	await b.getByRole("link", { name: "Community" }).click();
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
	await expect(page.getByText("2 reviews due.")).toBeVisible();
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
	await page.getByRole("link", { name: "Badges" }).click();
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
	await page.getByLabel("Toggle menu").click();
	await page.getByRole("link", { name: "Insights" }).click();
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
	await expect(
		page.getByRole("button", { name: "Continue with Google" }),
	).toBeVisible();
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
			content:
				".site-head>*:not(.brand),.hero-actions,.pitch small,.method,.tour,.answers,.outro,.footer,.bench-caption{display:none!important}.landing .site-head{padding:0;border:0;background:none;position:static}.landing .site-head .brand{font-size:28px}.pitch{padding:2rem 0}.pitch h1{font-size:68px}.pitch p{margin:0}.playground{padding:0 1.5vw}.workbench{font-size:20px;padding:0;max-width:345px}.playground{padding:8px 1.5vw;border-bottom:0}.key-bank{transform:none!important}",
		});
		await page.screenshot({ path: "public/share.png" });
		await style.evaluate((el) => el.parentNode?.removeChild(el));
	}
	await page.getByRole("button", { name: "2", exact: true }).click();
	await page.getByRole("button", { name: "7", exact: true }).click();
	await expect(page.getByText(/Solved. Would you remember/)).toBeVisible();
	await page.getByRole("button", { name: /Next/ }).click();
	await expect(page.getByText("Make 18")).toBeVisible();
	await page.getByRole("button", { name: /Revisit/ }).click();
	await page.getByRole("button", { name: "Need help" }).click();
	await expect(page.getByText("Try again tomorrow")).toBeVisible();
	await page.getByRole("button", { name: "Reset demo" }).click();
	await page.getByRole("button", { name: "Reviewed" }).click();
	await expect(page.getByText("Review again in 3 days")).toBeVisible();
	await page.getByRole("button", { name: /Improve/ }).click();
	await expect(page.getByText("90%", { exact: true })).toBeVisible();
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
	await expect(page.getByText("2 reviews due.")).toBeVisible();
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
	await page.getByLabel("Toggle menu").click();
	await page.screenshot({ path: "tmp/menu.png" });
	await page
		.getByRole("navigation")
		.getByRole("link", { name: "Profile", exact: true })
		.click();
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
test("the visible demo counts down, pauses and advances", async ({ page }) => {
	await page.goto("/?as=visitor");
	await page.getByRole("button", { name: /Collect/ }).scrollIntoViewIfNeeded();
	await expect(page.locator(".timed")).toHaveCSS(
		"animation-play-state",
		"running",
	);
	await page.getByRole("button", { name: "Pause demo" }).click();
	await expect(page.getByRole("button", { name: "Play demo" })).toBeVisible();
	await page.getByRole("button", { name: "Play demo" }).click();
	await expect(page.getByRole("button", { name: /Revisit/ })).toHaveAttribute(
		"aria-pressed",
		"true",
		{ timeout: 12000 },
	);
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

test("collapsed navigation and compact filters keep the library usable", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await page.getByRole("button", { name: "Collapse sidebar" }).click();
	const nav = page.getByRole("navigation", { name: "Main" });
	await nav.getByRole("link", { name: "Library" }).click();
	await expect(
		page.getByRole("button", { name: "Expand sidebar" }),
	).toBeVisible();
	await expect(page.getByRole("searchbox")).toBeVisible();
	await page.screenshot({ path: "tmp/compact-library.png" });
	await page.getByRole("button", { name: "Expand sidebar" }).click();
	for (const name of ["Calendar", "Insights", "Library"]) {
		await nav.getByRole("link", { name }).click();
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
		if (name === "Insights") {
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
	await page.getByLabel("Toggle menu").click();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("searchbox")).toBeVisible();
	await page.getByLabel("Toggle menu").click();
	await nav.getByRole("link", { name: "Today" }).click();
	await expect(page.getByText("2 reviews due.")).toBeVisible();
});

test("homepage key art and consent navigation work without Google or profile requests", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const reads: string[] = [];
	page.on("request", (req) => {
		if (req.url().includes("/rest/v1/")) reads.push(req.url());
	});
	await page.goto("/?as=visitor");
	const key = page.getByRole("button", { name: "Shuffle left key pattern" });
	const mark = key.locator("path").first();
	const before = await mark.getAttribute("d");
	await key.click();
	await expect(mark).not.toHaveAttribute("d", before!);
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
