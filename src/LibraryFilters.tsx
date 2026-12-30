import { useState } from "react";
import { ListFilter, Search } from "lucide-react";
import SelectField from "./SelectField";
import {
	confidenceOptions,
	defaultLibraryFilters,
	personalDifficultyOptions,
	topicOptions,
	type LibraryFilterState,
	type StatusFilter,
} from "./domain/library";

const statusOptions: readonly StatusFilter[] = ["all", "to-solve", "solved"];
const statusLabels = { all: "All", "to-solve": "To solve", solved: "Solved" };
const difficultyFilterOptions = ["all", ...personalDifficultyOptions] as const;
const confidenceFilterOptions = ["all", ...confidenceOptions] as const;
const filterLabels = { all: "All" };

type LibraryFiltersProps = {
	tagOptions: string[];
	languageOptions: string[];
	topics?: string[];
	filters: LibraryFilterState;
	platformOptions: readonly string[];
	onFiltersChange: (filters: LibraryFilterState) => void;
};

export default function LibraryFilters({
	tagOptions,
	languageOptions,
	topics = [],
	filters,
	platformOptions,
	onFiltersChange,
}: LibraryFiltersProps) {
	const topicFilterOptions = [
		"all",
		...new Set([...topicOptions, ...topics].sort()),
	];
	const [expanded, setExpanded] = useState(!!filters.tag);
	const count = Object.entries(filters).filter(
		([key, value]) =>
			key !== "searchQuery" &&
			defaultLibraryFilters[key as keyof LibraryFilterState] !== value,
	).length;
	const hasActiveFilters = filters.searchQuery !== "" || count > 0;

	return (
		<div role="search" aria-label="Library">
			<div className="search-controls">
				<label htmlFor="library-search">
					<span className="visually-hidden">Search library</span>
					<Search aria-hidden="true" />
					<kbd aria-hidden="true">/</kbd>
					<input
						id="library-search"
						type="search"
						placeholder="Search library"
						value={filters.searchQuery}
						onChange={(event) =>
							onFiltersChange({
								...filters,
								searchQuery: event.currentTarget.value,
							})
						}
					/>
				</label>
				<button
					type="button"
					className="toggle-filters"
					aria-label={
						count ? "Filters, " + count + " active" : "Filters"
					}
					aria-controls="filter-selects"
					aria-expanded={expanded}
					onClick={() => setExpanded(!expanded)}
				>
					<ListFilter />
					{count > 0 && <span className="filter-count" key={count}>{count}</span>}
				</button>
				<button
					type="button"
					disabled={!hasActiveFilters}
					onClick={() => onFiltersChange(defaultLibraryFilters)}
				>
					Clear
				</button>
			</div>
			<div className="filter-disclosure" data-open={expanded}>
			<div id="filter-selects" className="filter-selects">
				<SelectField
					id="library-status"
					label="Status"
					options={statusOptions}
					optionLabels={statusLabels}
					value={filters.status}
					onChange={(status) =>
						onFiltersChange({ ...filters, status })
					}
				/>
				<SelectField
					id="library-platform"
					label="Platform"
					options={platformOptions}
					optionLabels={{ "": "All" }}
					value={filters.platform}
					onChange={(platform) =>
						onFiltersChange({ ...filters, platform })
					}
				/>
				<SelectField
					id="library-topic"
					label="Topic"
					options={topicFilterOptions}
					optionLabels={filterLabels}
					value={filters.topic}
					onChange={(topic) => onFiltersChange({ ...filters, topic })}
				/>
				<SelectField
					id="library-tag"
					label="Tag"
					options={["", ...tagOptions]}
					optionLabels={{ "": "All" }}
					value={filters.tag}
					onChange={(tag) => onFiltersChange({ ...filters, tag })}
				/>
				<SelectField
					id="library-language"
					label="Language"
					options={["", ...languageOptions]}
					optionLabels={{ "": "All" }}
					value={filters.language}
					onChange={(language) =>
						onFiltersChange({ ...filters, language })
					}
				/>
				<SelectField
					id="library-difficulty"
					label="Difficulty"
					options={difficultyFilterOptions}
					optionLabels={filterLabels}
					value={filters.personalDifficulty}
					onChange={(personalDifficulty) =>
						onFiltersChange({ ...filters, personalDifficulty })
					}
				/>
				<SelectField
					id="library-confidence"
					label="Confidence"
					options={confidenceFilterOptions}
					optionLabels={filterLabels}
					value={filters.confidence}
					onChange={(confidence) =>
						onFiltersChange({ ...filters, confidence })
					}
				/>
			</div>
			</div>
		</div>
	);
}
