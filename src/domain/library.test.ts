import { expect, test } from "vitest";
import {
	defaultLibraryFilters,
	isDue,
	matchesLibraryFilters,
	parseTags,
	type LibraryEntry,
} from "./library";

const today = "2026-06-01";

const bookmark = {
	id: "bookmark-1",
	url: "https://leetcode.com/problems/two-sum/description/",
	title: "Two Sum",
	tags: ["math"],
	personalDifficulty: "Hard",
	confidence: "High",
	status: "to-solve",
} satisfies LibraryEntry;

test("a bookmark has no review", () => {
	const due = isDue(bookmark, today);
	expect(due).toBe(false);
});

test("private tags and languages normalize independently and filter by exact names", () => {
	const entry = {
		...bookmark,
		tags: parseTags(" Math,DP, math, ,dp"),
		languages: parseTags("JAVA, java, JAvA,c++, ,"),
	};
	expect(entry.tags).toEqual(["math", "dp"]);
	expect(entry.languages).toEqual(["java", "c++"]);
	const both = { ...defaultLibraryFilters, tag: "dp", language: "java" };
	expect(matchesLibraryFilters(entry, both)).toBe(true);
	expect(matchesLibraryFilters(entry, { ...both, language: "c" })).toBe(
		false,
	);
	expect(matchesLibraryFilters(entry, { ...both, tag: "d" })).toBe(false);
});

const solvedProblem = {
	id: "solve-1",
	url: "https://codeforces.com/contest/4/problem/A",
	title: "4/A",
	tags: [],
	personalDifficulty: "Unknown",
	confidence: "Unrated",
	status: "solved",
	practiceDay: "2026-05-31",
	loggedAt: "2026-06-01T09:00:00Z",
	dueDay: "2026-06-01",
} satisfies LibraryEntry;

test.each([
	{ checkDay: "2026-05-31", expected: false },
	{ checkDay: "2026-06-01", expected: true },
	{ checkDay: "2026-06-02", expected: true },
])("review due June 1, checked on $checkDay", ({ checkDay, expected }) => {
	expect(isDue(solvedProblem, checkDay)).toBe(expected);
});

test("a private tag matches search but cannot assign a topic", () => {
	const search = { ...defaultLibraryFilters, searchQuery: " MATH " };
	expect(matchesLibraryFilters(bookmark, search)).toBe(true);
	expect(
		matchesLibraryFilters(bookmark, {
			...defaultLibraryFilters,
			topic: "Math",
		}),
	).toBe(false);
});

test("clearing filters restores the original rows and dates", () => {
	const entries = [bookmark, solvedProblem];
	const original = structuredClone(entries);

	const visible = entries.filter((entry) =>
		matchesLibraryFilters(entry, {
			...defaultLibraryFilters,
			platform: "LeetCode",
			topic: "Hash table",
		}),
	);
	expect(visible.map((entry) => entry.id)).toEqual(["bookmark-1"]);

	const restored = entries.filter((entry) =>
		matchesLibraryFilters(entry, defaultLibraryFilters),
	);
	expect(restored).toEqual(original);
	expect(entries).toEqual(original);
});
