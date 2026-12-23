type LibraryFiltersProps = {
	searchQuery: string;
	onSearchChange: (query: string) => void;
};

export default function LibraryFilters({
	searchQuery,
	onSearchChange,
}: LibraryFiltersProps) {
	return (
		<div role="search" aria-label="Library">
			<label htmlFor="library-search">Search library</label>
			<div className="search-controls">
				<input
					id="library-search"
					type="search"
					placeholder="Title, heading, or tag"
					value={searchQuery}
					onChange={(event) => onSearchChange(event.currentTarget.value)}
				/>
				<button
					type="button"
					disabled={searchQuery === ""}
					onClick={() => onSearchChange("")}
				>
					Clear
				</button>
			</div>
		</div>
	);
}
