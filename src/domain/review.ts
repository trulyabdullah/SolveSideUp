import { shiftDay } from "./practiceDay";

export const defaultGaps = [1, 3, 7, 14];
export type ReviewAction =
	| "solved"
	| "need_help"
	| "move"
	| "pause"
	| "resume"
	| "restart"
	| "archive"
	| "restore"
	| "plan"
	| "ratings"
	| "labels"
	| "delete";
export type Schedule = {
	stage: number;
	version: number;
	gaps: number[];
	paused: boolean;
};
export type Attempt = {
	id: string;
	entry_id: string | null;
	practice_day: string;
	time_zone: string;
	kind: "first_solve" | "review";
	outcome: "solved" | "need_help";
	original_due_day: string | null;
};
export function daysBetween(start: string, end: string) {
	return (Date.parse(end) - Date.parse(start)) / 86400000;
}

export function parseGaps(value: string) {
	const tokens = value.split(",").map((gap) => gap.trim());
	if (
		tokens.length > 24 ||
		tokens.some(
			(gap) =>
				!/^\d+$/.test(gap) || Number(gap) < 1 || Number(gap) > 3650,
		)
	)
		return null;
	return tokens.map(Number);
}

export function planDates(today: string, gaps: number[]) {
	let day = today;
	return gaps.map((gap) => (day = shiftDay(day, gap)));
}

export function nextReview(
	day: string,
	stage: number,
	gaps: number[],
	outcome: "solved" | "need_help",
	retry?: string,
) {
	if (outcome === "need_help") {
		if (retry && retry <= day)
			throw new Error("Choose a date after today.");
		return { stage, dueDay: retry || shiftDay(day, 1) };
	}
	const next = Math.min(stage + 1, gaps.length - 1);
	return { stage: next, dueDay: shiftDay(day, gaps[next]) };
}

export function streaks(days: string[], today: string) {
	const active = [...new Set(days)].sort();
	let previous = "",
		current = 0,
		longest = 0;
	for (const day of active) {
		current =
			previous && daysBetween(previous, day) === 1 ? current + 1 : 1;
		longest = Math.max(longest, current);
		previous = day;
	}
	if (previous && daysBetween(previous, today) > 1) current = 0;
	return { current, longest };
}

export const ruleVersion = 1;
export function points(source: string | null) {
	return source === "Hard" ? 3 : source === "Medium" ? 2 : 1;
}
export function monday(day: string) {
	return shiftDay(day, -((new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7));
}
