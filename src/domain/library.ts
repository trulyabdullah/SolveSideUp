export const personalDifficultyOptions = [
	"Unknown",
	"Easy",
	"Medium",
	"Hard",
] as const;

export type PersonalDifficulty = (typeof personalDifficultyOptions)[number];

export const confidenceOptions = ["Unrated", "Low", "Medium", "High"] as const;

export type Confidence = (typeof confidenceOptions)[number];

const platformByHostname = new Map<string, string>([
	["leetcode.com", "LeetCode"],
	["codeforces.com", "Codeforces"],
	["codechef.com", "CodeChef"],
	["atcoder.jp", "AtCoder"],
	["hackerrank.com", "HackerRank"],
]);

const sampleCatalog = [
	["leetcode.com/problems/two-sum", ["Arrays", "Hash table"]],
	["leetcode.com/problems/binary-search", ["Arrays", "Binary search"]],
	["leetcode.com/problems/valid-parentheses", ["Strings", "Stack"]],
	["leetcode.com/problems/climbing-stairs", ["Dynamic programming", "Math"]],
	["leetcode.com/problems/course-schedule", ["Graphs", "Topological sort"]],
	["leetcode.com/problems/merge-intervals", ["Sorting", "Intervals"]],
	["leetcode.com/problems/valid-palindrome", ["Strings", "Two pointers"]],
	["leetcode.com/problems/jump-game", ["Arrays", "Greedy"]],
	["codeforces.com/problemset/problem/4/A", ["Math"]],
	["codeforces.com/contest/4/problem/A", ["Math"]],
] as const;

type Topic = string;

const sampleTopicsByProblem = new Map<string, readonly Topic[]>(sampleCatalog);
const allTopics = [...sampleTopicsByProblem.values()].flat();
export const topicOptions = [...new Set(allTopics)].sort();

export function getProblemMetadata(problemUrl: string) {
	const url = new URL(problemUrl);
	const hostname = url.hostname.replace(/^www\./, "");
	let problemPath = url.pathname.replace(/\/+$/, "");

	if (hostname === "leetcode.com" && problemPath.startsWith("/problems/")) {
		problemPath = problemPath.replace(/\/description$/, "");
	}

	const catalogKey = hostname + problemPath;
	const platform = platformByHostname.get(hostname) ?? hostname;
	const topics: readonly Topic[] =
		sampleTopicsByProblem.get(catalogKey) ?? [];

	return { platform, topics };
}

type EntryBase = {
	id: string;
	archived?: boolean;
	version?: number;
	topics?: string[];
	rating?: string | null;
	url: string;
	title: string;
	heading?: string;
	tags: string[];
	personalDifficulty: PersonalDifficulty;
	confidence: Confidence;
	languages?: string[];
};

type BookmarkEntry = EntryBase & {
	status: "to-solve";
};

type SolvedEntry = EntryBase & {
	status: "solved";
	paused?: boolean;
	gaps?: number[];
	stage?: number;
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
	platform: string;
	topic: "all" | Topic;
	tag: string;
	language: string;
};

export const defaultLibraryFilters: LibraryFilterState = {
	searchQuery: "",
	status: "all",
	personalDifficulty: "all",
	confidence: "all",
	platform: "",
	topic: "all",
	tag: "",
	language: "",
};

export type BookmarkDraft = Pick<
	EntryBase,
	| "url"
	| "title"
	| "heading"
	| "tags"
	| "personalDifficulty"
	| "confidence"
	| "languages"
>;

export type SolveDraft = BookmarkDraft & Pick<SolvedEntry, "practiceDay">;

type SearchableEntry = Pick<LibraryEntry, "title" | "heading" | "tags">;

export function isDue(entry: LibraryEntry, today: string): boolean {
	if (entry.status === "to-solve" || entry.paused || entry.archived)
		return false;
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
	if (filters.platform !== "" || filters.topic !== "all") {
		const { platform, topics } = getProblemMetadata(entry.url);

		if (filters.platform !== "" && filters.platform !== platform) {
			return false;
		}
		if (
			filters.topic !== "all" &&
			!(entry.topics?.length ? entry.topics : topics).includes(
				filters.topic,
			)
		) {
			return false;
		}
	}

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
		(!filters.tag || entry.tags.includes(filters.tag)) &&
		(!filters.language || !!entry.languages?.includes(filters.language)) &&
		matchesSearch(entry, filters.searchQuery)
	);
}
