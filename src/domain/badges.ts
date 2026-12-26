import type { LibraryEntry } from "./library";

// These goals mirror badge rule version 1. Only Postgres can grant an award.
export const badgeGoals = [
	{
		code: "streak10",
		title: "10-day streak",
		goal: 10,
		metric: "streak",
		detail: "Log a solve or complete a review for 10 days in a row.",
	},
	{
		code: "streak100",
		title: "100-day streak",
		goal: 100,
		metric: "streak",
		detail: "Practice on 100 consecutive days. Need help counts, too.",
	},
	{
		code: "solves50",
		title: "50 problems solved",
		goal: 50,
		metric: "solves",
		detail: "Solve 50 different problems. Archived solves still count.",
	},
	{
		code: "topics20",
		title: "20 topics practiced",
		goal: 20,
		metric: "topics",
		detail: "Cover 20 distinct catalog topics. Private tags stay separate.",
	},
] as const;
export type BadgeCode = (typeof badgeGoals)[number]["code"];

export function badgeProgress(
	entries: LibraryEntry[],
	currentStreak: number | null,
) {
	const solved = entries.filter((entry) => entry.status === "solved");
	return {
		streak: currentStreak,
		solves: new Set(solved.map((entry) => entry.id)).size,
		topics: new Set(solved.flatMap((entry) => entry.topics ?? [])).size,
	};
}
