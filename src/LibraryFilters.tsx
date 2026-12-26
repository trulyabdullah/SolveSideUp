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
	topics?: string[];
	filters: LibraryFilterState;
	platformOptions: readonly string[];
	onFiltersChange: (filters: LibraryFilterState) => void;
};

export default function LibraryFilters({
	topics = [],
	filters,
	platformOptions,
	onFiltersChange,
}: LibraryFiltersProps) {
	const topicFilterOptions = [
		"all",
		...new Set([...topicOptions, ...topics].sort()),
	];
	const hasActiveFilters =
		filters.searchQuery !== "" ||
		filters.status !== "all" ||
		filters.personalDifficulty !== "all" ||
		filters.confidence !== "all" ||
		filters.platform !== "" ||
		filters.topic !== "all";

	return (
		<div role="search" aria-label="Library">
			<div className="search-controls">
				<label htmlFor="library-search">
					Search library
					<input
						id="library-search"
						type="search"
						placeholder="Title, heading, or tag"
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
					disabled={!hasActiveFilters}
					onClick={() => onFiltersChange(defaultLibraryFilters)}
				>
					Clear
				</button>
			</div>
			<div className="filter-selects">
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
	);
}
