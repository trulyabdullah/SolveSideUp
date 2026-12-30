import { it, expect } from "vitest";
import { estimateHeat, heatColor, heatReadings } from "./heat";
import type { LibraryEntry } from "./library";
import type { Attempt } from "./review";
it("starts hot, halves at the due date and cools after it", () => {
	expect([0, 3, 6].map((day) => estimateHeat(day, 3))).toEqual([100, 50, 25]);
	expect(estimateHeat(-1, 0)).toBe(100);
	expect(heatColor(50)).toBe("#ff3d6e");
	expect(heatColor(100)).toBe("#ffe45c");
});
it("reads the latest practice date even with unordered events, skipping bookmarks", () => {
	const entries = [
		{
			id: "one",
			status: "solved",
			practiceDay: "2026-06-01",
			dueDay: "2026-06-14",
		},
		{ id: "two", status: "to-solve" },
	] as LibraryEntry[];
	const events = ["2026-06-07", "2026-06-01"].map((practice_day) => ({
		entry_id: "one",
		practice_day,
	})) as Attempt[];
	expect([...heatReadings(entries, events, "2026-06-21")]).toEqual([
		["one", 25],
	]);
});
