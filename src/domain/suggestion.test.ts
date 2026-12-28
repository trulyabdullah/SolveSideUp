import { expect, test } from "vitest";
import { suggest } from "./suggestion";
import { insights } from "../components/Insights";
import type { LibraryEntry } from "./library";
import type { Attempt } from "./review";

test("recognize alternate contest links, slugs and manual fallback", () => {
	const cf = suggest("https://codeforces.com/contest/4/problem/A");
	expect(cf?.key).toBe("codeforces:4/A");
	expect(
		suggest("https://codeforces.com/problemset/problem/4/A?locale=en"),
	).toEqual(cf);
	expect(
		suggest("https://www.codechef.com/START100/problems/FLOW001")?.key,
	).toBe("codechef:FLOW001");
	expect(
		suggest("https://leetcode.com/problems/two-sum/description/"),
	).toEqual({ title: "Two Sum", key: "leetcode:two-sum" });
	expect(suggest("https://example.com/longest-run?q=1")?.title).toBe(
		"Longest Run",
	);
	expect(suggest("https://example.com/?q=1")).toBeUndefined();
	expect(suggest("javascript:alert(0)")).toBeUndefined();
});
test("rank recall after five attempts, keep language ties and ignore private tags", () => {
	const entries: LibraryEntry[] = ["Python", "Go"].map((language, i) => ({
		id: String(i),
		languages: [language.toLowerCase(), "java"],
		status: "solved",
		url: "https://example.org/" + i,
		title: language,
		topics: [i ? "Graphs" : "Sorting"],
		tags: ["private"],
		confidence: "High",
		personalDifficulty: "Easy",
		practiceDay: "2026-06-01",
		dueDay: "2026-06-02",
		loggedAt: "2026-06-01T10:00:00Z",
	}));
	const attempts = entries.flatMap((entry, i) =>
		Array.from({ length: 5 + i }, (_, n): Attempt => ({
			id: entry.id + n,
			entry_id: entry.id,
			kind: n ? "review" : "first_solve",
			practice_day: "2026-06-01",
			time_zone: "UTC",
			outcome: i && n === 1 ? "need_help" : "solved",
			original_due_day: null,
		})),
	);
	expect(insights(entries, attempts)).toEqual({
		languages: [
			["java", 2],
			["go", 1],
			["python", 1],
		],
		recall: [
			["Graphs", { won: 4, total: 5 }],
			["Sorting", { won: 4, total: 4 }],
		],
	});
});
