import SelectField from "./SelectField";
import {
	confidenceOptions,
	defaultLibraryFilters,
	personalDifficultyOptions,
	type LibraryFilterState,
	type StatusFilter,
} from "./domain/library";

const statusOptions: readonly StatusFilter[] = ["all", "to-solve", "solved"];
const statusLabels = { all: "All", "to-solve": "To solve", solved: "Solved" };
const difficultyFilterOptions = ["all", ...personalDifficultyOptions] as const;
const confidenceFilterOptions = ["all", ...confidenceOptions] as const;
const ratingLabels = { all: "All" };

type LibraryFiltersProps = {
	filters: LibraryFilterState;
	onFiltersChange: (filters: LibraryFilterState) => void;
};

export default function LibraryFilters({
	filters,
	onFiltersChange,
}: LibraryFiltersProps) {
	const hasActiveFilters =
		filters.searchQuery !== "" ||
		filters.status !== "all" ||
		filters.personalDifficulty !== "all" ||
		filters.confidence !== "all";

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
					onChange={(status) => onFiltersChange({ ...filters, status })}
				/>
				<SelectField
					id="library-difficulty"
					label="Difficulty"
					options={difficultyFilterOptions}
					optionLabels={ratingLabels}
					value={filters.personalDifficulty}
					onChange={(personalDifficulty) =>
						onFiltersChange({ ...filters, personalDifficulty })
					}
				/>
				<SelectField
					id="library-confidence"
					label="Confidence"
					options={confidenceFilterOptions}
					optionLabels={ratingLabels}
					value={filters.confidence}
					onChange={(confidence) =>
						onFiltersChange({ ...filters, confidence })
					}
				/>
			</div>
		</div>
	);
}
