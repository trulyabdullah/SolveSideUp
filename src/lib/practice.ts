import type {
	BookmarkDraft,
	Confidence,
	LibraryEntry,
	PersonalDifficulty,
} from "../domain/library";
import { supabase } from "./supabase";
import { parseTags } from "../domain/library";

export type PracticeInput =
	| { action: "bookmark"; draft: BookmarkDraft }
	| { action: "solve"; draft: BookmarkDraft; practiceDay: string }
	| { action: "convert"; entryId: string; practiceDay: string };

export type SaveRequest = {
	accountId: string;
	requestId: string;
	input: PracticeInput;
};

export type LibraryRow = {
	archived: boolean;
	version: number;
	stage: number | null;
	gaps: number[] | null;
	paused: boolean | null;
	topics: string[] | null;
	platform_difficulty: string | null;
	id: string;
	user_id: string;
	url: string;
	title: string;
	heading: string | null;
	tags: string[];
	personal_difficulty: PersonalDifficulty;
	confidence: Confidence;
	language: string | null;
	languages?: string[];
	practice_day: string | null;
	logged_at: string | null;
	due_day: string | null;
};

type SaveResponse = {
	unlocked?: string[];
	requestId: string;
	result: "bookmarked" | "solved" | "existing" | "replayed";
	entry: LibraryRow;
};

export function toEntry(row: LibraryRow, accountId: string): LibraryEntry {
	if (row.user_id !== accountId) throw new Error("Account changed.");
	const entry = {
		id: row.id,
		archived: row.archived,
		version: row.version,
		topics: row.topics ?? undefined,
		rating: row.platform_difficulty,
		url: row.url,
		title: row.title,
		heading: row.heading ?? undefined,
		tags: parseTags(row.tags.join(",")),
		personalDifficulty: row.personal_difficulty,
		confidence: row.confidence,
		languages: parseTags(row.languages?.join(",") ?? row.language ?? ""),
	};
	if (!row.practice_day) return { ...entry, status: "to-solve" };
	if (!row.logged_at || !row.due_day) throw new Error("Incomplete solve.");
	return {
		...entry,
		status: "solved",
		stage: row.stage ?? 0,
		gaps: row.gaps ?? undefined,
		paused: row.paused ?? false,
		practiceDay: row.practice_day,
		loggedAt: row.logged_at,
		dueDay: row.due_day,
	};
}

export async function loadLibrary(accountId: string): Promise<LibraryEntry[]> {
	const entries: LibraryEntry[] = [];
	const pageSize = 500;
	for (let offset = 0; ; offset += pageSize) {
		const { data, error } = await supabase
			.from("practice_library")
			.select("*")
			.eq("user_id", accountId)
			.order("created_at")
			.order("id")
			.range(offset, offset + pageSize - 1)
			.returns<LibraryRow[]>();
		if (error) throw error;
		entries.push(...data.map((row) => toEntry(row, accountId)));
		if (data.length < pageSize) return entries;
	}
}

export async function savePractice({
	accountId,
	requestId,
	input,
}: SaveRequest) {
	const { data, error } = await supabase
		.rpc("save_practice", {
			p_account_id: accountId,
			p_request_id: requestId,
			p_input: input,
		})
		.single<SaveResponse>();
	if (error) throw error;
	if (!data || data.requestId !== requestId)
		throw new Error("Missing receipt.");
	return {
		entry: toEntry(data.entry, accountId),
		result: data.result,
		unlocked: data.unlocked ?? [],
	};
}
