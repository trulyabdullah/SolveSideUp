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
				".landing .site-head>*:not(.brand),.hero-actions,.pitch small,.orbit-options,.descend{display:none!important}.landing .site-head .brand{font-size:28px}.landing .pitch{min-height:630px;--center:44%;--globe:610px}.landing .pitch-copy p{font-size:20px}.landing .pitch-copy{padding-bottom:30px}",
		});
		await page
			.locator(".summit-art")
			.evaluate((img: HTMLImageElement) => img.decode());
		await page.evaluate(
			() =>
				new Promise<void>((resolve) =>
					requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				),
		);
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
test("short phones can scroll to the orbit controls before the keyboard", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/?as=visitor");
	const pause = page.getByRole("button", { name: "Pause orbit" });
	await pause.scrollIntoViewIfNeeded();
	await expect(pause).toBeInViewport({ ratio: 0.95 });
	await pause.click();
	await page.getByRole("link", { name: "Play Two Sum" }).click();
	await expect(page.getByText("Make 9")).toBeInViewport();
	await fits(page);
});
for (const width of [360, 1280]) {
	test(
		"the globe spins on demand and the city jumps to the selected demo at " +
			width,
		async ({ page }) => {
			const reduce = width === 360;
			await page.emulateMedia({
				reducedMotion: reduce ? "reduce" : "no-preference",
			});
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/?as=visitor");
			const globe = page.getByRole("slider", {
				name: "Rotate the problem globe",
			});
			await expect(globe).toBeInViewport();
			if (!reduce)
				await page.getByRole("button", { name: "Pause orbit" }).click();
			await expect(
				page.getByRole("button", { name: "Play orbit" }),
			).toBeVisible();
			await globe.press("Home");
			await globe.press("ArrowRight");
			await expect(globe).toHaveAttribute("aria-valuenow", "20");
			const box = (await globe.boundingBox())!;
			const x = box.x + box.width / 2,
				y = box.y + box.height / 2;
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x + 50, y, { steps: 4 });
			await page.mouse.up();
			await expect(globe).not.toHaveAttribute("aria-valuenow", "20");
			await page.getByRole("button", { name: /Weekly rankings/ }).click();
			const demo = page.locator("#community");
			await expect(
				demo.getByRole("button", { name: "Leaderboard" }),
			).toHaveAttribute("aria-pressed", "true");
			await expect(
				demo.getByRole("switch", { name: "Join demo leaderboard" }),
			).toBeInViewport();
			await fits(page);
		},
	);
}
test("the visible demo counts down, pauses and advances", async ({ page }) => {
	await page.goto("/?as=visitor");
	await page.getByRole("button", { name: /Collect/ }).scrollIntoViewIfNeeded();
	await expect(page.locator(".timed")).toHaveCSS("animation-duration", "4.5s");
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
		{ timeout: 7000 },
	);
});
for (const width of [390, 1280]) {
	test(
		"the same keys and journal tiles travel in both directions at " + width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 820 });
			await page.emulateMedia({ reducedMotion: "no-preference" });
			await page.goto("/?as=visitor");
			await expect(page.locator(".flying")).toBeAttached();
			await page.evaluate(() => document.fonts.ready);
			const first = page.locator('[data-gap="0"] .key-face');
			const openness = () =>
				first.evaluate((el) =>
					Number(getComputedStyle(el).getPropertyValue("--open")),
				);
			await expect.poll(openness).toBe(0);
			const positions = await page.evaluate(() => {
				const board = document
					.querySelector(".playground")!
					.getBoundingClientRect();
				const fan = document
					.querySelector(".method .intervals")!
					.getBoundingClientRect();
				const start = board.bottom - 0.86 * innerHeight;
				const end = fan.top + fan.height / 2 - 0.59 * innerHeight;
				return { middle: start + (end - start) * 0.55, end };
			});
			const go = (top: number) =>
				page.evaluate(
					(y) => window.scrollTo({ top: y, behavior: "instant" }),
					top,
				);
			await go(positions.middle);
			await expect.poll(openness).toBeGreaterThan(0.05);
			expect(await openness()).toBeLessThan(0.99);
			await go(positions.end + 15);
			await expect.poll(openness).toBe(1);
			await expect(
				page.locator(".key-date").filter({ hasText: "3days" }),
			).toBeInViewport();
			expect(
				await page.locator(".key-date").evaluateAll((els) =>
					els.every((el) => {
						const { left, right } = el.getBoundingClientRect();
						return left >= 0 && right <= window.innerWidth;
					}),
				),
			).toBe(true);
			const tile = page.locator(".practice-tile").first();
			await expect(page.locator(".practice-tile")).toHaveCount(42);
			const chart = page.locator("#journal .journal-scene");
			await expect(chart).toHaveCSS("position", "sticky");
			await page
				.locator("#journal")
				.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
			const picker = chart.getByRole("button");
			await picker.nth(1).click();
			await expect(chart.getByRole("heading")).toHaveText(
				"A month takes shape.",
			);
			await expect(
				chart.locator(".month-day").filter({ hasText: /^27$/ }),
			).toHaveCSS("opacity", "1");
			const calendarY = (await tile.boundingBox())!.y;
			await picker.nth(2).click();
			await expect(chart.locator(".bar-count").first()).toHaveCSS(
				"opacity",
				"1",
			);
			await expect
				.poll(async () => (await tile.boundingBox())!.y)
				.toBeGreaterThan(calendarY + 100);
			await picker.first().click();
			await expect(chart.locator(".tile-titles")).toHaveCSS("opacity", "1");
			await go(0);
			await expect.poll(openness).toBe(0);
			await fits(page);
		},
	);
}
test("reduced motion keeps the homepage interactive without storing the examples", async ({
	page,
}) => {
	const requests: string[] = [];
	page.on("request", (request) => {
		if (request.url().includes("/rest/v1/")) requests.push(request.url());
	});
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.setViewportSize({ width: 360, height: 740 });
	await page.goto("/?as=visitor");
	await expect(page.locator(".method .intervals")).toHaveCSS("opacity", "1");
	await expect(page.locator(".timed")).toHaveCount(0);
	await page.getByRole("button", { name: "Play demo" }).click();
	await expect(page.locator(".timed")).toHaveCSS("animation-duration", "4.5s");
	await page.getByRole("button", { name: "Pause demo" }).click();
	const scene = page.locator("#journal .journal-scene");
	await expect(scene).toHaveCSS("position", "static");
	await scene.getByRole("button", { name: "Insights" }).click();
	await expect(scene.locator(".bar-count").first()).toHaveCSS("opacity", "1");
	await page.getByRole("button", { name: "Preview shared list" }).click();
	await expect(page.getByText("Shared preview")).toBeVisible();
	await page.getByRole("button", { name: "See private view" }).click();
	await expect(page.getByText("Private example")).toBeVisible();
	await page.getByRole("button", { name: "Previous badge" }).click();
	await expect(page.locator(".medal-label h3")).toHaveText("Explorer");
	await page.keyboard.press("ArrowRight");
	await expect(page.locator(".medal-label h3")).toHaveText("First Commit");
	await page.getByRole("button", { name: "Advance one badge" }).click();
	await expect(page.locator(".medal-label h3")).toHaveText("Double Digits");
	await fits(page);
	expect(requests).toEqual([]);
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

test.describe("Mobile social tour", () => {
	test.use({
		viewport: { width: 390, height: 826 },
		isMobile: true,
		hasTouch: true,
	});
	test("a retracted browser toolbar never exposes paper behind community text", async ({
		page,
		context,
	}) => {
		await page.goto("/?as=visitor");
		const tour = page.locator("#community");
		await tour.waitFor();
		const client = await context.newCDPSession(page);
		await client.send("Emulation.setSmallViewportHeightDifferenceOverride", {
			difference: 100,
		});
		const gap = await page.evaluate(() => {
			const probe = document.createElement("div");
			probe.style.cssText = "position:absolute;height:100svh";
			document.body.append(probe);
			const diff = innerHeight - probe.offsetHeight;
			probe.remove();
			return diff;
		});
		expect(gap).toBe(100);
		for (const step of [-1, 0, 0.5, 0.95]) {
			const result = await tour.evaluate((track, step) => {
				const scene = track.querySelector<HTMLElement>(".journal-scene")!;
				const start =
					scrollY +
					track.getBoundingClientRect().top -
					parseFloat(getComputedStyle(scene).top);
				scrollTo({
					top:
						step < 0
							? start - 470
							: start + (track.clientHeight - scene.offsetHeight) * step,
					behavior: "instant",
				});
				const city = document.querySelector(".city")!.getBoundingClientRect();
				return {
					gap:
						Math.min(innerHeight, track.getBoundingClientRect().bottom) -
						city.bottom,
					overlay: getComputedStyle(
						scene.querySelector(".journal-info")!,
						"::before",
					).backgroundImage,
				};
			}, step);
			expect(result.gap).toBeLessThanOrEqual(1);
			expect(result.overlay).toContain("gradient");
		}
	});
});
for (const width of [360, 1280]) {
	test(
		"log morph and review restore their own trigger at " + width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 780 });
			await page.goto("/");
			const log = page.getByRole("button", { name: "Log problem" });
			const dialog = page.locator("dialog[open]");
			await log.click();
			await expect(log).toHaveAttribute("data-dialog-origin", "");
			await expect(dialog.locator(".dialog-plus")).toHaveCount(1);
			await page.keyboard.press("Escape");
			await expect(dialog).toHaveCount(0);
			await expect(log).toBeFocused();
			const help = page.getByRole("button", { name: "Need help" }).first();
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
		if (path === "library_entries") {
			labels = req.postDataJSON();
			return send(labels);
		}
		if (path === "delete_problem") {
			expect(req.postDataJSON()).toEqual({ p_owner: "a", p_entry: "entry" });
			deleted = true;
			return send("entry");
		}
		return send([]);
	});
	await page.goto("/?as=a");
	await page.getByRole("button", { name: "Log problem" }).click();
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
	await page.getByRole("button", { name: "Search by tag" }).click();
	await page.getByLabel("Find a private tag").fill("DP");
	await page.getByRole("button", { name: "#dp" }).click();
	await expect(page.locator("#library-tag")).toHaveValue("dp");
	await page.locator("#library-language").selectOption("rust");
	const manage = page.getByLabel("Manage Private title");
	await manage.click();
	const modal = page.getByRole("dialog");
	await modal.getByLabel("Action").selectOption("labels");
	await modal.getByLabel("Private tags").fill("API,api,,,");
	await modal.getByLabel("Programming languages").fill("JAVa,JAVA,c++");
	await modal.getByText("Save changes").click();
	await expect(modal).toHaveCount(0);
	expect(labels).toEqual({ tags: ["api"], languages: ["java", "c++"] });
	await expect(page.locator("#library-tag option")).toHaveCount(2);
	await manage.click();
	await modal.getByLabel("Action").selectOption("delete");
	const remove = modal.getByRole("button", { name: "Delete problem" });
	await expect(remove).toBeDisabled();
	await modal.getByRole("checkbox").check();
	await remove.click();
	await expect(modal).toHaveCount(0);
	await expect(page.locator("#library-tag option")).toHaveCount(1);
	await expect(page.locator("#library-language option")).toHaveCount(1);
	expect(reads).toBe(1);
	await page.getByRole("link", { name: "Calendar", exact: true }).click();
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
test("phone log saves normalized names, announces a badge and finds the tag from the menu", async ({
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
	await page.getByRole("button", { name: "Log problem" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByLabel("Problem URL").fill("https://example.org/exercise");
	await dialog.getByLabel("Problem title").fill("Exercise");
	await dialog.getByLabel(/Private tags/).fill(" ,arrays, ARRAYS, DP,,,");
	await dialog.getByLabel(/Programming languages/).fill("java, JAVA,JAvA,c#, ");
	await dialog.getByRole("button", { name: "Mark solved" }).click();
	await expect(dialog.locator(".badge-burst")).toContainText("First Commit");
	expect(stored).toBe(true);
	await dialog.getByLabel("Close").click();
	await page.getByLabel("Toggle menu").click();
	await page.getByRole("button", { name: "Search by tag" }).click();
	await page.getByRole("button", { name: "#arrays" }).click();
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
	await page.getByRole("button", { name: "Reviewed", exact: true }).click();
	await page.getByText("Record review").click();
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
	await page.getByRole("button", { name: "Log problem" }).click();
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

for (const width of [360, 1280]) {
	test(
		"journal transitions hand off the streak, cancel on quick navigation and honor reduced motion at " +
			width,
		async ({ page }) => {
			await page.setViewportSize({ width, height: 820 });
			await page.emulateMedia({ reducedMotion: "no-preference" });
			await page.goto("/");
			const nav = page.getByRole("navigation", {
				name: width < 741 ? "Shortcuts" : "Main",
			});
			const layer = page.locator(".route-effects");
			await expect(layer).toHaveCSS("pointer-events", "none");
			// Observe creation instead of depending on a screenshot at a particular millisecond.
			await layer.evaluate((el) => {
				new MutationObserver((records) => {
					for (const record of records)
						for (const node of record.addedNodes) {
							if (node instanceof HTMLElement)
								el.setAttribute("data-saw-" + node.className, "yes");
						}
				}).observe(el, { childList: true });
			});
			await nav.getByRole("link", { name: "Insights" }).click();
			await expect(layer).toHaveAttribute("data-saw-travel-count", "yes");
			await expect(layer).toHaveAttribute("data-saw-travel-cover", "yes");
			await nav.getByRole("link", { name: "Library" }).click();
			await nav.getByRole("link", { name: "Today" }).click();
			await expect(page.getByText("2 reviews due.")).toBeVisible();
			await expect(layer.locator("span")).toHaveCount(0);
			await expect(page.locator(".title-stop")).toHaveCSS("opacity", "1");
			await fits(page);
			await page.emulateMedia({ reducedMotion: "reduce" });
			await layer.evaluate((el) => el.removeAttribute("data-saw-travel-stop"));
			await nav.getByRole("link", { name: "Insights" }).click();
			await expect(page.locator(".streak-dial strong")).toHaveText("1");
			await expect(layer).not.toHaveAttribute("data-saw-travel-stop", "yes");
		},
	);
}

test("mobile shortcuts open the same journal and chart details follow the selected day", async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 760 });
	await page.goto("/");
	const shortcuts = page.getByRole("navigation", { name: "Shortcuts" });
	const log = shortcuts.getByRole("button", { name: "Log problem" });
	await log.click();
	await expect(page.getByRole("dialog", { name: "Log problem" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(log).toBeFocused();
	await shortcuts.getByRole("link", { name: "Insights" }).click();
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
	await page.getByLabel("Toggle menu").click();
	await expect(shortcuts).toBeHidden();
	await expect(
		page
			.getByRole("navigation", { name: "Main" })
			.getByRole("link", { name: "Insights" }),
	).toHaveCSS("color", "rgb(16, 25, 21)");
	await page.keyboard.press("Escape");
	await shortcuts.getByRole("link", { name: "Today" }).click();
	await expect(page.getByText("2 reviews due.")).toBeVisible();
	await fits(page);
});
test("sidebar, calendar and mobile menu keep the selected item and keyboard focus", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/");
	const nav = page.getByRole("navigation", { name: "Main" });
	await page.getByLabel("Collapse sidebar").click();
	await page.getByLabel("Expand sidebar").click();
	await nav.getByRole("link", { name: "Calendar" }).click();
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
	await aligned(".side nav");
	await page.locator(".month button").nth(14).click();
	await aligned(".month");
	await expect(page.locator(".day-summary")).toContainText("15 Jun 2026");
	await page.setViewportSize({ width: 360, height: 650 });
	await aligned(".month");
	const menu = page.getByLabel("Toggle menu");
	await menu.click();
	await expect(page.locator(".workspace")).toHaveAttribute("inert", "");
	await nav.getByRole("link", { name: "Profile" }).focus();
	await page.keyboard.press("Escape");
	await expect(menu).toBeFocused();
	await expect(nav).toBeHidden();
	await menu.click();
	await nav.getByRole("link", { name: "Community" }).click();
	await page.getByRole("button", { name: "Discover", exact: true }).click();
	await aligned(".community-tabs");
	await expect(page.locator(".workspace")).not.toHaveAttribute("inert", "");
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

for (const width of [320, 1280]) {
	test(
		"homepage follows, privacy and ranking are linked only inside the example at " +
			width,
		async ({ page }) => {
			const requests: string[] = [];
			page.on("request", (r) => {
				if (r.url().includes("/rest/v1/")) requests.push(r.url());
			});
			await page.emulateMedia({
				reducedMotion: width === 320 ? "reduce" : "no-preference",
			});
			await page.setViewportSize({ width, height: width === 320 ? 650 : 810 });
			await page.goto("/?as=visitor");
			const demo = page.locator("#community");
			await demo.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
			const control = (name: string) =>
				demo.getByRole("button", { name, exact: true });
			const profile = demo.getByRole("switch", {
				name: "Public profile preview",
			});
			await expect(profile).not.toBeChecked();
			await profile.click();
			await expect(demo.locator(".pass-cover")).toHaveAttribute(
				"aria-hidden",
				"false",
			);
			await demo
				.getByRole("switch", { name: "Show solves and streak" })
				.click();
			await expect(demo.locator(".pass-facts")).toHaveAttribute(
				"aria-hidden",
				"false",
			);
			await profile.click();
			await control("Connections").click();
			await control("Follow @vector").click();
			await expect(demo.locator("figcaption")).toContainText("Following 2");
			await control("Followers").click();
			await expect(demo.locator(".social-person")).toHaveCount(2);
			await control("Following").click();
			await expect(demo.getByText("Solved Binary Search")).toBeVisible();
			await control("Leaderboard").click();
			await demo.getByRole("switch", { name: "Join demo leaderboard" }).click();
			await control("Following").click();
			await expect(demo.locator(".social-score")).toHaveCount(3);
			await expect(demo.getByText("#2 @bytefold · You")).toBeVisible();
			await control("Profile").click();
			await expect(profile).not.toBeChecked();
			await fits(page);
			expect(requests).toEqual([]);
		},
	);
}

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
