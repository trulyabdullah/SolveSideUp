import type { LibraryEntry } from "./library";
import type { Attempt } from "./review";
import { getProblemMetadata } from "./library";
export const badgeGoals = [
	{
		code: "first",
		title: "First Commit",
		label: "First Commit",
		goal: 1,
		metric: "solves",
		detail: "Log your first solve.",
	},
	{
		code: "recall",
		title: "Recall",
		label: "Recall",
		goal: 1,
		metric: "recall",
		detail: "Review a problem independently.",
	},
	{
		code: "comeback",
		title: "Comeback",
		label: "Comeback",
		goal: 1,
		metric: "comeback",
		detail: "After Need help, review the same problem independently.",
	},
	{
		code: "platforms3",
		title: "Cross-platform",
		label: "Cross-platform",
		goal: 3,
		metric: "platforms",
		detail: "Solve on 3 sites among LeetCode, Codeforces, CodeChef, AtCoder and HackerRank.",
	},
	{
		code: "streak10",
		title: "10-day streak",
		label: "Sunrise",
		goal: 10,
		metric: "streak",
		detail: "Practice for 10 consecutive days.",
	},
	{
		code: "streak100",
		title: "100-day streak",
		label: "Summit",
		goal: 100,
		metric: "streak",
		detail: "Practice for 100 consecutive days.",
	},
	{
		code: "solves50",
		title: "50 problems solved",
		label: "Fifty",
		goal: 50,
		metric: "solves",
		detail: "Solve 50 distinct problems. Archived solves count.",
	},
	{
		code: "topics20",
		title: "20 topics practiced",
		label: "Explorer",
		goal: 20,
		metric: "topics",
		detail: "Practice 20 distinct catalog topics.",
	},
] as const;
export type BadgeCode = (typeof badgeGoals)[number]["code"];
export function badgeProgress(
	entries: LibraryEntry[],
	currentStreak: number | null,
	history: Attempt[] = [],
) {
	const solved = entries.filter((e) => e.status === "solved");
	const platforms = solved
		.map((e) => getProblemMetadata(e.url).platform)
		.filter((p) =>
			[
				"LeetCode",
				"Codeforces",
				"CodeChef",
				"AtCoder",
				"HackerRank",
			].includes(p),
		);
	const reviewed = new Set<string>();
	let comeback = 0;
	// History is ordered by the time recorded, newest first.
	for (const row of history) {
		if (row.kind !== "review") continue;
		if (row.outcome === "solved") reviewed.add(row.entry_id);
		else if (reviewed.has(row.entry_id)) comeback = 1;
	}
	return {
		solves: new Set(solved.map((e) => e.id)).size,
		topics: new Set(solved.flatMap((e) => e.topics ?? [])).size,
		platforms: new Set(platforms).size,
		streak: currentStreak,
		recall: Number(reviewed.size > 0),
		comeback,
	};
}
