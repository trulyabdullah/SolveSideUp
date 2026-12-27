import { expect, test } from "vitest";
import { badgeProgress } from "./badges";
import type { LibraryEntry } from "./library";
test("badges count archived solves, deduplicate topics, and ignore bookmarks and personal tags", () => {
	const base = {
		id: "1",
		url: "https://example.com/one",
		title: "Example",
		tags: ["private"],
		topics: ["Graphs", "Math"],
		confidence: "Low",
		personalDifficulty: "Medium",
	} as const;
	const first: LibraryEntry = {
		...base,
		status: "solved",
		practiceDay: "2026-05-30",
		dueDay: "2026-05-31",
		loggedAt: "2026-05-30T12:00Z",
		tags: [...base.tags],
		topics: [...base.topics],
	};
	expect(
		badgeProgress(
			[
				first,
				{
					...first,
					archived: true,
					id: "2",
					topics: ["Math", "Sorting"],
				},
				{ ...first, status: "to-solve", id: "3", topics: ["Stack"] },
			],
			5,
		),
	).toMatchObject({ streak: 5, solves: 2, topics: 3 });
	expect(badgeProgress([], null)).toMatchObject({
		streak: null,
		solves: 0,
		topics: 0,
	});
});
test("a comeback needs a successful review after help on the same problem", () => {
	const help = {
		id: "a",
		entry_id: "one",
		practice_day: "2026-06-01",
		time_zone: "UTC",
		kind: "review",
		outcome: "need_help",
		original_due_day: null,
	} as const;
	const success = {
		...help,
		id: "b",
		practice_day: "2026-06-02",
		outcome: "solved",
	} as const;
	expect(badgeProgress([], 0, [success, help])).toMatchObject({
		recall: 1,
		comeback: 1,
	});
	expect(badgeProgress([], 0, [help, success]).comeback).toBe(0);
	expect(
		badgeProgress([], 0, [{ ...success, entry_id: "two" }, help]).comeback,
	).toBe(0);
});
