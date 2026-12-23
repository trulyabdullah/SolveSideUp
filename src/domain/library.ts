export const personalDifficultyOptions = [
	"Unknown",
	"Easy",
	"Medium",
	"Hard",
] as const;

export type PersonalDifficulty = (typeof personalDifficultyOptions)[number];

export const confidenceOptions = ["Unrated", "Low", "Medium", "High"] as const;

export type Confidence = (typeof confidenceOptions)[number];

type EntryBase = {
	id: string;
	url: string;
	title: string;
	heading?: string;
	tags: string[];
	personalDifficulty: PersonalDifficulty;
	confidence: Confidence;
	language?: string;
};

type BookmarkEntry = EntryBase & {
	status: "to-solve";
};

type SolvedEntry = EntryBase & {
	status: "solved";
	practiceDay: string;
	loggedAt: string;
	dueDay: string;
};

export type LibraryEntry = BookmarkEntry | SolvedEntry;

export type StatusFilter = "all" | LibraryEntry["status"];

export type LibraryFilterState = {
	searchQuery: string;
	status: StatusFilter;
	personalDifficulty: "all" | PersonalDifficulty;
	confidence: "all" | Confidence;
};

export const defaultLibraryFilters: LibraryFilterState = {
	searchQuery: "",
	status: "all",
	personalDifficulty: "all",
	confidence: "all",
};

export type BookmarkDraft = Pick<
	EntryBase,
	| "url"
	| "title"
	| "heading"
	| "tags"
	| "personalDifficulty"
	| "confidence"
	| "language"
>;

export type SolveDraft = BookmarkDraft & Pick<SolvedEntry, "practiceDay">;

type SearchableEntry = Pick<LibraryEntry, "title" | "heading" | "tags">;

export function isDue(entry: LibraryEntry, today: string): boolean {
	if (entry.status === "to-solve") return false;
	return entry.dueDay <= today;
}

export function parseTags(tagInput: string): string[] {
	const normalizedTags = tagInput
		.split(",")
		.map((tag) => tag.trim().toLowerCase())
		.filter((tag) => tag.length > 0);

	return [...new Set(normalizedTags)];
}

export function matchesSearch(
	entry: SearchableEntry,
	searchQuery: string,
): boolean {
	const normalizedQuery = searchQuery.trim().toLowerCase();

	if (normalizedQuery === "") return true;

	const matchesTitle = entry.title.toLowerCase().includes(normalizedQuery);
	const matchesHeading =
		entry.heading?.toLowerCase().includes(normalizedQuery) ?? false;
	const matchesTag = entry.tags.some((tag) =>
		tag.toLowerCase().includes(normalizedQuery),
	);

	return matchesTitle || matchesHeading || matchesTag;
}

export function matchesLibraryFilters(
	entry: LibraryEntry,
	filters: LibraryFilterState,
): boolean {
	const matchesStatus =
		filters.status === "all" || entry.status === filters.status;
	const matchesDifficulty =
		filters.personalDifficulty === "all" ||
		entry.personalDifficulty === filters.personalDifficulty;
	const matchesConfidence =
		filters.confidence === "all" || entry.confidence === filters.confidence;

	return (
		matchesStatus &&
		matchesDifficulty &&
		matchesConfidence &&
		matchesSearch(entry, filters.searchQuery)
	);
}
