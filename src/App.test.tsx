// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { MemoryRouter } from "react-router";
vi.mock("./lib/reviews", () => ({
	loadHistory: async () => [],
	changeReviews: vi.fn(),
}));
import { loadLibrary, savePractice } from "./lib/practice";
vi.mock("./lib/catalog", () => ({ lookup: async () => undefined }));
import type { LibraryEntry } from "./domain/library";

vi.mock("./lib/practice", () => ({
	loadLibrary: vi.fn(),
	savePractice: vi.fn(),
}));

const bookmark: LibraryEntry = {
	id: "entry-one",
	status: "to-solve",
	title: "Two Sum",
	url: "https://leetcode.com/problems/two-sum/",
	tags: [],
	confidence: "Unrated",
	personalDifficulty: "Unknown",
};

const solved: LibraryEntry = {
	...bookmark,
	status: "solved",
	loggedAt: "2026-06-01T12:00:00Z",
	practiceDay: "2026-06-01",
	dueDay: "2026-06-02",
};

const app = (
	<MemoryRouter initialEntries={["/library"]}>
		<App userId="account-a" signUpDay="2026-05-31" today="2026-06-01" />
	</MemoryRouter>
);
const save = vi.mocked(savePractice);
const load = vi.mocked(loadLibrary);

beforeEach(() => {
	vi.resetAllMocks();
	load.mockResolvedValue([]);
});

afterEach(cleanup);

async function setup() {
	const user = userEvent.setup();
	render(app);
	await user.click(await screen.findByRole("button", { name: "Log a solve" }));
	await screen.findByRole("form");

	let form = within(screen.getByRole("form", { name: "Add a problem" }));
	const library = within(screen.getByRole("region", { name: "Library" }));

	async function fillProblem(title: string, url: string) {
		await user.click(form.getByLabelText("Problem URL"));
		await user.paste(url);
		await user.type(form.getByLabelText("Problem title"), title);
	}

	async function reopen() {
		await user.click(screen.getByRole("button", { name: "Log a solve" }));
		form = within(screen.getByRole("form", { name: "Add a problem" }));
		return form;
	}
	return { user, form, library, fillProblem, reopen };
}

test("solving a bookmark schedules tomorrow without adding a row", async () => {
	save
		.mockResolvedValueOnce({
			entry: bookmark,
			unlocked: [],
			result: "bookmarked",
		})
		.mockResolvedValueOnce({ entry: solved, unlocked: [], result: "solved" });
	const { user, form, library, fillProblem } = await setup();

	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem("Two Sum", "https://leetcode.com/problems/two-sum/");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	expect(library.getAllByRole("button", { name: /^Edit / })).toHaveLength(1);
	expect(library.queryByText(/Due/)).toBeNull();

	await user.click(library.getByRole("button", { name: "Mark solved today" }));

	expect(save.mock.calls[1][0].input).toEqual({
		action: "convert",
		entryId: bookmark.id,
		practiceDay: "2026-06-01",
	});
	expect(library.getAllByRole("button", { name: /^Edit / })).toHaveLength(1);
	expect(
		library.getByRole("link", { name: "Open Two Sum" }).getAttribute("href"),
	).toBe("https://leetcode.com/problems/two-sum/");
	expect(library.getByRole("row", { name: /Edit/ }).textContent).toContain(
		"Due 02 Jun 2026",
	);
	await user.click(screen.getByRole("link", { name: "Today" }));
	expect(screen.getByText("All caught up.")).toBeTruthy();
});

test("filters change Library while Today keeps its due review", async () => {
	save
		.mockResolvedValueOnce({
			entry: { ...bookmark, tags: ["math"] },
			unlocked: [],
			result: "bookmarked",
		})
		.mockResolvedValueOnce({
			entry: {
				...solved,
				id: "entry-two",
				title: "4/A",
				url: "https://codeforces.com/contest/4/problem/A",
				practiceDay: "2026-05-31",
				dueDay: "2026-06-01",
			},
			unlocked: [],
			result: "solved",
		})
		.mockResolvedValueOnce({
			entry: {
				...bookmark,
				id: "entry-three",
				title: "Practice 7",
				url: "https://practice.example.org/tasks/7",
			},
			unlocked: [],
			result: "bookmarked",
		});
	let { user, form, library, fillProblem, reopen } = await setup();

	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem(
		"Two Sum",
		"https://leetcode.com/problems/two-sum/description/",
	);
	await user.type(form.getByLabelText("Private tags (optional)"), "math");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	form = await reopen();
	await fillProblem("4/A", "https://codeforces.com/contest/4/problem/A");
	await user.click(form.getByRole("radio", { name: "Yesterday" }));
	await user.click(form.getByRole("button", { name: "Mark solved" }));

	form = await reopen();
	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem("Practice 7", "https://practice.example.org/tasks/7");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	expect(save.mock.calls[0][0].input).toMatchObject({
		action: "bookmark",
		draft: { tags: ["math"] },
	});
	expect(save.mock.calls[1][0].input).toMatchObject({
		action: "solve",
		practiceDay: "2026-05-31",
	});
	const platform = library.getByRole("combobox", { name: "Platform" });
	const topic = library.getByRole("combobox", { name: "Topic" });
	const clear = library.getByRole("button", { name: "Clear" });
	const titles = () =>
		library
			.queryAllByRole("button", { name: /^Edit / })
			.map((link) => link.getAttribute("aria-label")!.slice(5));

	expect(titles()).toEqual(["4/A", "Two Sum", "Practice 7"]);
	await user.selectOptions(platform, "practice.example.org");
	expect(titles()).toEqual(["Practice 7"]);

	await user.selectOptions(platform, "LeetCode");
	await user.selectOptions(topic, "Math");
	expect(titles()).toEqual([]);
	expect(library.getByRole("status").textContent).toBe("No matches found.");

	await user.click(clear);
	await user.selectOptions(topic, "Math");
	expect(titles()).toEqual(["4/A"]);

	await user.click(clear);
	await user.type(library.getByRole("searchbox"), "math");
	expect(titles()).toEqual(["Two Sum"]);

	await user.click(clear);
	expect(titles()).toEqual(["4/A", "Two Sum", "Practice 7"]);
	expect(library.getByRole("table").textContent).toContain("Due 01 Jun 2026");
	await user.click(screen.getByRole("link", { name: /Today/ }));
	const today = within(screen.getByRole("region", { name: "Today" }));
	expect(today.getByRole("link", { name: "4/A" }).textContent?.trim()).toBe(
		"4/A",
	);
	expect(today.getByText(/Due today/).textContent).toContain("Due today");
});

test("failed save retains every field, retries the same ID and reloads the server row", async () => {
	save.mockRejectedValueOnce(new Error("response lost")).mockResolvedValueOnce({
		entry: solved,
		unlocked: [],
		result: "replayed",
	});
	const { user, form, fillProblem, library } = await setup();
	await fillProblem(bookmark.title, bookmark.url);
	await user.type(form.getByLabelText(/Private tags/), "arrays");
	await user.click(form.getByRole("button", { name: "Mark solved" }));
	expect(form.getByRole("alert").textContent).toContain("Retry");
	expect(form.getByDisplayValue("Two Sum")).toBeTruthy();
	expect(form.getByDisplayValue("arrays")).toBeTruthy();
	expect(library.queryByRole("row", { name: /Edit/ })).toBeNull();
	await user.click(form.getByRole("button", { name: "Retry save" }));
	expect(save.mock.calls[1][0]).toEqual(save.mock.calls[0][0]);
	expect(save.mock.calls[0][0].requestId).toBeTruthy();
	expect(screen.queryByRole("dialog")).toBeNull();
	expect((await screen.findByRole("status")).textContent).toContain(
		"confirmed",
	);
	expect(library.getByRole("row", { name: /Edit/ }).dataset.entryId).toBe(
		solved.id,
	);

	cleanup();
	load.mockResolvedValueOnce([solved]);
	const reloaded = await setup();
	expect(load).toHaveBeenCalledWith("account-a");
	expect(
		reloaded.library.getByRole("row", { name: /Edit/ }).dataset.entryId,
	).toBe(solved.id);
});

test("an edited draft receives a new request ID", async () => {
	save
		.mockRejectedValueOnce({
			code: "22023",
			message: "Check title",
		})
		.mockResolvedValueOnce({ entry: solved, unlocked: [], result: "solved" });
	const { user, form, fillProblem } = await setup();
	await fillProblem("Two", bookmark.url);
	await user.click(form.getByRole("button"));
	expect(form.getByRole("alert").textContent).toBe("Check title");
	await user.type(form.getByLabelText("Problem title"), " Sum");
	await user.click(form.getByRole("button"));
	expect(save.mock.calls[1][0].requestId).not.toBe(
		save.mock.calls[0][0].requestId,
	);
});

test("blocks a second submission until the first returns", async () => {
	let finish!: (result: Awaited<ReturnType<typeof savePractice>>) => void;
	save.mockImplementationOnce(
		() =>
			new Promise((resolve) => {
				finish = resolve;
			}),
	);
	const { form, fillProblem, library } = await setup();
	await fillProblem(bookmark.title, bookmark.url);
	const element = screen.getByRole("form");
	fireEvent.submit(element);
	fireEvent.submit(element);
	expect(save).toHaveBeenCalledTimes(1);
	expect(
		form.getByRole<HTMLButtonElement>("button", { name: "Saving…" }).disabled,
	).toBe(true);
	finish({ entry: solved, unlocked: [], result: "solved" });
	await library.findByRole("button", { name: "Edit Two Sum" });
	expect(library.getAllByRole("button", { name: /^Edit / })).toHaveLength(1);
});

test("load failure can retry and a failed conversion preserves the bookmark", async () => {
	load.mockRejectedValueOnce(new Error()).mockResolvedValueOnce([bookmark]);
	save.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({
		entry: solved,
		unlocked: [],
		result: "solved",
	});
	const user = userEvent.setup();
	render(app);
	await user.click(
		await screen.findByRole("button", { name: "Retry loading" }),
	);
	await user.click(
		await screen.findByRole("button", { name: "Mark solved today" }),
	);
	expect(screen.getByRole("row", { name: /Edit/ }).textContent).toContain(
		"To solve",
	);
	await user.click(screen.getByRole("button", { name: "Retry solve" }));
	expect(save.mock.calls[0][0]).toEqual(save.mock.calls[1][0]);
	expect(screen.getByRole("row", { name: /Edit/ }).dataset.entryId).toBe(
		bookmark.id,
	);
});
