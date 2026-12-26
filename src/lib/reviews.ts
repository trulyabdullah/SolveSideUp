import type { Attempt, ReviewAction } from "../domain/review";
import type { LibraryEntry } from "../domain/library";
import { supabase } from "./supabase";

export type ReviewChange = {
	action: ReviewAction;
	targets: LibraryEntry[];
	date?: string;
	stage?: number;
	gaps?: number[];
	ratings?: Pick<LibraryEntry, "personalDifficulty" | "confidence">;
};
export async function changeReviews(userId: string, change: ReviewChange) {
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
		return;
	}
	const { error } = await supabase.rpc("change_reviews", {
		p_owner: userId,
		p_action: change.action,
		p_targets: change.targets.map(({ id, version }) => ({ id, version })),
		p_stage: change.stage,
		p_date: change.date || undefined,
		p_gaps: change.gaps,
	});
	if (error) throw error;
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
