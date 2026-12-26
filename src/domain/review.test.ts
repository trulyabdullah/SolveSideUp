import { test, expect } from "vitest";
import {
	defaultGaps,
	daysBetween,
	streaks,
	parseGaps,
	planDates,
	nextReview,
	monday,
	points,
} from "./review";
import { dayInZone, shiftDay } from "./practiceDay";
test("June solve, success, need help and successful retry", () => {
	const [first] = planDates("2026-06-01", defaultGaps);
	expect(first).toBe("2026-06-02");
	const success = nextReview(first, 0, defaultGaps, "solved");
	expect(success).toEqual({ stage: 1, dueDay: "2026-06-05" });
	const retry = nextReview(success.dueDay, 1, defaultGaps, "need_help");
	expect(retry).toEqual({ stage: 1, dueDay: "2026-06-06" });
	expect(nextReview(retry.dueDay, 1, defaultGaps, "solved")).toEqual({
		stage: 2,
		dueDay: "2026-06-13",
	});
});
test("late reviews start from practice and the last interval repeats", () => {
	expect(daysBetween("2026-06-01", "2026-06-08")).toBe(7);
	expect(nextReview("2026-06-08", 3, defaultGaps, "solved")).toEqual({
		stage: 3,
		dueDay: "2026-06-22",
	});
	expect(
		nextReview("2026-06-08", 2, defaultGaps, "need_help", "2026-06-12")
			.dueDay,
	).toBe("2026-06-12");
	expect(() =>
		nextReview("2026-06-08", 2, defaultGaps, "need_help", "2026-06-08"),
	).toThrow();
});
test("whole-day custom gaps, leap day and both clock changes", () => {
	for (const invalid of ["", "1,0", "1,,2", "1,-1", "1.5", "1,NaN", "1,3651"])
		expect(parseGaps(invalid)).toBeNull();
	expect(planDates("2028-02-28", parseGaps("1, 1, 7")!)).toEqual([
		"2028-02-29",
		"2028-03-01",
		"2028-03-08",
	]);
	for (const day of ["2026-03-08", "2026-11-01"])
		expect(daysBetween(day, shiftDay(day, 1))).toBe(1);
	const instant = new Date("2026-06-01T01:00Z");
	expect(dayInZone(instant, "Asia/Kolkata")).toBe("2026-06-01");
	expect(dayInZone(instant, "America/New_York")).toBe("2026-05-31");
});
test("credited days survive travel, duplicate reviews and one grace day", () => {
	const days = Array.from({ length: 10 }, (_, i) =>
		shiftDay("2026-06-01", i),
	);
	days.push("2026-06-10", "2026-06-10");
	expect(streaks(days, "2026-06-11")).toEqual({ current: 10, longest: 10 });
	expect(streaks(days, "2026-06-12")).toEqual({ current: 0, longest: 10 });
});
test("five-point tie, unrated numeric sources and Sunday backdate", () => {
	expect(points("Hard") + points("Medium")).toBe(5);
	expect(points("Easy") + points("Hard") + points(null)).toBe(5);
	expect(points("1800")).toBe(1);
	expect(monday("2026-06-07")).toBe("2026-06-01");
	expect(monday("2026-06-08")).toBe("2026-06-08");
});
