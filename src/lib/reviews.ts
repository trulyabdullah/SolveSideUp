import type { Attempt, ReviewAction } from "../domain/review";
import type { BookmarkDraft, LibraryEntry } from "../domain/library";
import { supabase } from "./supabase";
import { toEntry, type LibraryRow } from "./practice";

export type ReviewChange = {
	action: ReviewAction;
	targets: LibraryEntry[];
	date?: string;
	stage?: number;
	gaps?: number[];
	details?: BookmarkDraft;
};
export async function changeReviews(userId: string, change: ReviewChange) {
	if (change.action === "delete") {
		const [entry] = change.targets;
		if (!entry || change.targets.length !== 1) throw Error("Select one entry.");
		const { data, error } = await supabase.rpc("delete_problem", {
			p_owner: userId,
			p_entry: entry.id,
		});
		if (error) throw error;
		if (data !== entry.id) throw Error("Missing confirmation.");
		return { removed: entry.id, entries: [], unlocked: [] };
	}
	if (change.action === "edit") {
		const [entry] = change.targets;
		if (!entry || !change.details || change.targets.length !== 1)
			throw Error("Select one entry.");
		const {
			url,
			title,
			heading,
			personalDifficulty,
			confidence,
			tags,
			languages,
		} = entry;
		const { data, error } = await supabase
			.rpc("edit_problem", {
				p_owner: userId,
				p_entry: entry.id,
				p_before: {
					url,
					title,
					heading: heading ?? "",
					personalDifficulty,
					confidence,
					tags,
					languages: languages ?? [],
				},
				p_details: change.details,
			})
			.single<LibraryRow>();
		if (error) throw error;
		if (!data || data.id !== entry.id)
			throw Error("Missing edit confirmation.");
		return { entries: [toEntry(data, userId)], unlocked: [] };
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
