import type { Attempt, ReviewAction } from "../domain/review";
import type { LibraryEntry } from "../domain/library";
import { supabase } from "./supabase";
import { toEntry, type LibraryRow } from "./practice";

export type ReviewChange = {
	action: ReviewAction;
	targets: LibraryEntry[];
	date?: string;
	stage?: number;
	gaps?: number[];
	ratings?: Pick<LibraryEntry, "personalDifficulty" | "confidence">;
	labels?: { tags: string[]; languages: string[] };
};
export async function changeReviews(userId: string, change: ReviewChange) {
	if (change.action === "delete") {
		const [entry] = change.targets;
		if (!entry || change.targets.length !== 1)
			throw Error("Select one entry.");
		const { data, error } = await supabase.rpc("delete_problem", {
			p_owner: userId,
			p_entry: entry.id,
		});
		if (error) throw error;
		if (data !== entry.id) throw Error("Missing confirmation.");
		return { removed: entry.id, entries: [], unlocked: [] };
	}
	if (change.action === "labels") {
		const [entry] = change.targets;
		if (!entry || !change.labels || change.targets.length !== 1)
			throw Error("Select one entry.");
		const { data, error } = await supabase
			.from("library_entries")
			.update(change.labels)
			.eq("id", entry.id)
			.eq("user_id", userId)
			.select("tags,languages")
			.single<{ tags: string[]; languages: string[] }>();
		if (error) throw error;
		return { entries: [{ ...entry, ...data }], unlocked: [] };
	}
	if (change.action === "ratings") {
		const [entry] = change.targets;
		if (!entry || !change.ratings || change.targets.length !== 1)
			throw Error("Select one entry.");
		const { error } = await supabase
			.from("library_entries")
			.update({
				personal_difficulty: change.ratings.personalDifficulty,
				confidence: change.ratings.confidence,
			})
			.eq("user_id", userId)
			.eq("id", entry.id)
			.eq("personal_difficulty", entry.personalDifficulty)
			.eq("confidence", entry.confidence)
			.select("id")
			.single();
		if (error?.code === "PGRST116")
			throw {
				code: "P0001",
				message: "Ratings changed in another tab. Reload to see them.",
			};
		if (error) throw error;
		return { entries: [{ ...entry, ...change.ratings }], unlocked: [] };
	}
	const { data, error } = await supabase
		.rpc("review_result", {
			p_owner: userId,
			p_action: change.action,
			p_targets: change.targets.map(({ id, version }) => ({
				id,
				version,
			})),
			p_stage: change.stage,
			p_date: change.date || undefined,
			p_gaps: change.gaps,
		})
		.single<{ entries: LibraryRow[]; unlocked: string[] }>();
	if (error) throw error;
	if (!data?.entries?.length) throw Error("Missing review result.");
	return {
		entries: data.entries.map((row) => toEntry(row, userId)),
		unlocked: data.unlocked,
	};
}
export async function loadHistory(userId: string) {
	const rows: Attempt[] = [];
	for (let offset = 0; ; offset += 500) {
		const { data, error } = await supabase
			.from("practice_events")
			.select(
				"id,entry_id,practice_day,time_zone,kind,outcome,original_due_day",
			)
			.eq("user_id", userId)
			.order("logged_at", { ascending: false })
			.order("id")
			.range(offset, offset + 499)
			.returns<Attempt[]>();
		if (error) throw error;
		rows.push(...data);
		if (data.length < 500) return rows;
	}
}
