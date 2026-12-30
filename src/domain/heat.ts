import { daysBetween, type Attempt } from "./review";
import type { LibraryEntry } from "./library";
export const spectrum = ["#5b4bff", "#b23be0", "#ff3d6e", "#ff7a1a", "#ffe45c"];
export const heatColor = (n: number) =>
	spectrum[Math.min(4, Math.floor(n / 20))];
export const estimateHeat = (elapsed: number, interval: number) =>
	100 * Math.pow(0.5, Math.max(0, elapsed) / Math.max(1, interval));
export function heatReadings(
	entries: LibraryEntry[],
	history: Attempt[],
	today: string,
) {
	const last = new Map<string, string>();
	for (const event of history)
		if (event.entry_id && event.practice_day > (last.get(event.entry_id) ?? ""))
			last.set(event.entry_id, event.practice_day);
	const heat = new Map<string, number>();
	for (const entry of entries)
		if (entry.status === "solved") {
			const start = last.get(entry.id) ?? entry.practiceDay;
			heat.set(
				entry.id,
				estimateHeat(
					daysBetween(start, today),
					daysBetween(start, entry.dueDay),
				),
			);
		}
	return heat;
}
