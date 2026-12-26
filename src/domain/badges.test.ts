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
	).toEqual({ streak: 5, solves: 2, topics: 3 });
	expect(badgeProgress([], null)).toEqual({
		streak: null,
		solves: 0,
		topics: 0,
	});
});
