// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

afterEach(cleanup);

function setup() {
	const user = userEvent.setup();
	render(<App signUpDay="2026-05-31" today="2026-06-01" />);

	const form = within(screen.getByRole("form", { name: "Add a problem" }));
	const library = within(screen.getByRole("region", { name: "Library" }));
	const today = within(screen.getByRole("region", { name: "Today" }));

	async function fillProblem(title: string, url: string) {
		await user.type(form.getByLabelText("Problem URL"), url);
		await user.type(form.getByLabelText("Problem title"), title);
	}

	return { user, form, library, today, fillProblem };
}

test("solving a bookmark schedules tomorrow without adding a row", async () => {
	const { user, form, library, today, fillProblem } = setup();

	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem("Two Sum", "https://leetcode.com/problems/two-sum/");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	expect(library.getAllByRole("listitem")).toHaveLength(1);
	expect(library.queryByText(/Due/)).toBeNull();
	expect(today.queryByRole("link")).toBeNull();

	await user.click(
		library.getByRole("button", { name: "Mark solved today" }),
	);

	expect(library.getAllByRole("listitem")).toHaveLength(1);
	expect(
		library.getByRole("link", { name: "Two Sum" }).getAttribute("href"),
	).toBe("https://leetcode.com/problems/two-sum/");
	expect(library.getByRole("listitem").textContent).toContain(
		"Due 2026-06-02",
	);
	expect(today.queryByRole("link")).toBeNull();
});

test("filters change Library while Today keeps its due review", async () => {
	const { user, form, library, today, fillProblem } = setup();

	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem(
		"Two Sum",
		"https://leetcode.com/problems/two-sum/description/",
	);
	await user.type(form.getByLabelText("Private tags (optional)"), "math");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	await fillProblem("4/A", "https://codeforces.com/contest/4/problem/A");
	await user.click(form.getByRole("radio", { name: "Yesterday" }));
	await user.click(form.getByRole("button", { name: "Mark solved" }));

	await user.click(form.getByRole("radio", { name: "Save for later" }));
	await fillProblem("Practice 7", "https://practice.example.org/tasks/7");
	await user.click(form.getByRole("button", { name: "Save for later" }));

	const platform = library.getByRole("combobox", { name: "Platform" });
	const topic = library.getByRole("combobox", { name: "Topic" });
	const clear = library.getByRole("button", { name: "Clear" });
	const titles = () =>
		library.queryAllByRole("link").map((link) => link.textContent);

	expect(titles()).toEqual(["Two Sum", "4/A", "Practice 7"]);
	await user.selectOptions(platform, "practice.example.org");
	expect(titles()).toEqual(["Practice 7"]);

	await user.selectOptions(platform, "LeetCode");
	await user.selectOptions(topic, "Math");
	expect(titles()).toEqual([]);
	expect(library.getByRole("status").textContent).toBe("No matches found.");
	expect(today.getByRole("link").textContent).toBe("4/A");
	expect(today.getByRole("listitem").textContent).toContain("Due 2026-06-01");

	await user.click(clear);
	await user.selectOptions(topic, "Math");
	expect(titles()).toEqual(["4/A"]);

	await user.click(clear);
	await user.type(library.getByRole("searchbox"), "math");
	expect(titles()).toEqual(["Two Sum"]);

	await user.click(clear);
	expect(titles()).toEqual(["Two Sum", "4/A", "Practice 7"]);
	expect(library.getByRole("list").textContent).toContain("Due 2026-06-01");
});
