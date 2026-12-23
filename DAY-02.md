# Day 2 · Save a problem before solving it

**First demo** · Save a link to **To solve**. The library grows by one. Today stays empty. Solve that bookmark later and show that the same row now has a first review date.

Keep the June 1 demo clock and in-memory storage from Day 1. The baseline is nine passing date tests and a working production build. Work in order. The first review point is after block 1.

## 1 · Model a bookmark · 35 minutes

In [App.tsx](src/App.tsx), find the existing `LibraryEntry`, the filter that produces `dueToday` and the dates rendered by `EntryList`. Each assumes every entry is solved. Predict what happens if you put an empty string in a bookmark’s `dueDay` and compare it with `"2026-06-01"`.

### A TypeScript pattern to try

A **discriminated union** lets one field tell TypeScript which other fields exist. For example, an upload only has a download URL once it finishes.

```ts
type Upload =
  | { status: "pending" }
  | { status: "ready"; downloadUrl: string }

function label(upload: Upload) {
  if (upload.status === "pending") return "Waiting"
  return upload.downloadUrl
}
```

The early return removes the pending case. TypeScript can now safely allow access to `downloadUrl`. This is called **narrowing**. Use `&` to add fields shared by both variants and `|` to express the alternatives.

### Your implementation

1. Create `src/domain/library.ts`. Keep it free of React imports so you can test the rules directly. Design the types from the table. Export `LibraryEntry` and move the existing `SolveDraft` type here so the domain no longer depends on the form. A draft has no ID yet.
2. Write a pure function with the signature `isDue(entry: LibraryEntry, today: string): boolean`. A bookmark can never be due. For a solve, include today and overdue dates.
3. In [App.tsx](src/App.tsx), replace the local entry type, set the correct status in `handleLog`, and call your function inside `filter`. In `EntryList`, keep the title link for either kind and render dates only for a solve. Import the moved draft type in [LogSolveForm.tsx](src/LogSolveForm.tsx).

| Stored entry | Fields on both | Fields specific to this status |
| --- | --- | --- |
| `"to-solve"` | `id`, `url`, `title` | None yet |
| `"solved"` | `id`, `url`, `title` | `practiceDay`, `loggedAt`, `dueDay` |

**Prove it.** In your editor, temporarily read `entry.dueDay` before checking the status. Observe the type error, then narrow the type. Run `npm.cmd run build`. Run `npm.cmd run dev` and confirm yesterday’s solve still appears in both views. No new packages needed.

**Review point.** Save your work and ask for a review of block 1. Include your prediction about the empty string. You can keep working below if you prefer a longer independent session.

## 2 · Save and solve the same row · 65 minutes

### 2A Save for later

Sketch the form on a phone first. Keep the title and URL visible in both modes. Put a labeled choice between **Log a solve** and **Save for later** above the date selector. Default to the existing solve behavior.

1. In [library.ts](src/domain/library.ts), study `SolveDraft`. The utility type `Pick<T, Keys>` takes just the named fields from a type. Define and export `BookmarkDraft` using the two fields a user types. The parent generates the ID later.
2. In [LogSolveForm.tsx](src/LogSolveForm.tsx), give the form an `onBookmark` callback alongside `onLog`. Use one state value for the mode. Model it on `DayChoice`, but give the mode radios their own group name. Hide the day controls and the preview date in bookmark mode.
3. Keep the URL and title validation in one place. In `handleSubmit`, branch after those checks. Apply the signup rule only when logging a solve. Call exactly one callback, then share the successful reset. Use the mode to choose the submit button label. Enter should work too.
4. In [App.tsx](src/App.tsx), write `handleBookmark` and pass it to the form. Give the new entry an ID and the bookmark status. Append it to `entries` with the functional update pattern already in `handleLog`. Update the empty message to cover both kinds of entry.

**First review.** Start with `npm.cmd run dev`. Choose Yesterday, enter a title and URL, switch to Save for later and press Enter. Check the first row of the demo table below. Explain why a previously selected date must stay out of the bookmark draft.

### 2B Mark solved today

Use `map` when the number of rows should stay the same. Here is the pattern for renaming a file in an unrelated list.

```ts
const renamed = files.map(file =>
  file.id === targetId ? { ...file, name: newName } : file
)
```

- Give each bookmark a **Mark solved today** button. Pass a callback from `App` into `EntryList`. The row sends its ID up when clicked. The same list component also renders Today, so account for both call sites.
- Use `map` inside a functional state update. Only replace the row if its ID matches and it is still a bookmark. Keep the ID and personal details. Reuse `shiftDay` and the first-review rule. Compute the timestamp outside the updater so a repeated calculation produces the same result.
- Keep Today derived from the full collection. Check that a repeated action on a solved row leaves it alone. Run `npm.cmd test` and `npm.cmd run build` after the demo.

**Run this demo without refreshing.** Each row shows the totals after that action. Use a different problem for the last row.

| Action on June 1 | Library | To solve | Today | Due date of the affected problem |
| --- | ---: | ---: | ---: | --- |
| Bookmark A | 1 | 1 | 0 | None |
| Mark A solved today | 1 | 0 | 0 | June 2 |
| Log B for yesterday | 2 | 0 | 1 | June 1 |

## 3 · Personal details · 45 minutes

### 3A Personal heading

Give “Two Sum” a personal reminder such as “Look for the complement”. Keep the original title as the clickable link. The reminder should still be there after you mark the bookmark solved.

1. In [library.ts](src/domain/library.ts), add `heading?: string` to `EntryBase`. The question mark means an entry can omit the field. Both draft types use `Pick`, so include `"heading"` in each list of keys too.
2. In [LogSolveForm.tsx](src/LogSolveForm.tsx), follow the title input pattern. Add string state starting at `""`, a labeled optional field and a preview. Keep it visible in both modes. Sketch where it fits on a phone.
3. Add the trimmed heading to the shared draft before the callback branch. Use `undefined` for blank input. Clear the field after success and preserve it on validation errors.
4. In [App.tsx](src/App.tsx), conditionally render the heading in `EntryList` next to the original title, outside the status check. The existing spreads already carry new fields through the save and conversion handlers.

**Try it.** Save a bookmark with a heading, then mark it solved today. Check that one row remains with its heading and its link. Log a different problem for yesterday with only spaces in the heading. It should render in both views with no blank heading. Run `npm.cmd run build`.

### 3B Private tags

A tag like “redo before Friday” belongs to your library entry. A catalog topic like “Arrays” belongs to the shared problem. Today the entry lives in React memory and saving sends no request. Later, only the owner should receive private tags. A visitor's response must omit them.

**First checkpoint · Write the parser.** In [library.ts](src/domain/library.ts), export a pure function named `parseTags(raw: string): string[]`. Give it only the text. It should work without React or any new packages.

| Input | Expected result |
| --- | --- |
| `"  Arrays, DP, ,arrays, two pointers, DP, "` | `["arrays", "dp", "two pointers"]` |
| `" , , "` or `""` | `[]` |

1. Split on commas so a multiword tag stays together.
2. Use `.map()` to trim each piece and lowercase it. This makes `DP` and `dp` one searchable tag. Use `.filter()` to keep only nonempty strings.
3. A `Set` keeps each distinct value in first-seen order. Spread it into an array so consumers can call `.map()` on the result.

Predict what would happen to `" DP,dp,DP "` if you removed duplicates before trimming and lowercasing. Explain why, then check your function from the project root.

```powershell
node --input-type=module -e "import { parseTags } from './src/domain/library.ts'; console.log(parseTags('  Arrays, DP, ,arrays, two pointers, DP, '), parseTags(' , , '), parseTags(''))"
```

**Second checkpoint · Connect React.** Keep the raw text in one state variable so typing a trailing comma works. Derive the array from that text on each render. Storing both in state would give you two values to keep in sync.

1. Add `tags: string[]` to `EntryBase` and include `"tags"` in both draft types. An empty array means no tags. A required field lets TypeScript flag a missing value in the draft.
2. In [LogSolveForm.tsx](src/LogSolveForm.tsx), add a labeled “Private tags” input in both modes. Use the parsed array for the live preview and the shared draft. Keep the raw text on errors and clear it after success.
3. In [App.tsx](src/App.tsx), show the tags as text in `EntryList` when `entry.tags.length > 0`. With duplicates gone, each tag can be its own React key within that entry. Trace how `...draft` and `...entry` carry the array.

**Try it.** Save a tagged bookmark and solve it. Expect one row with the same tags. Log another tagged problem for yesterday and check both Today and Library. Check that an empty input leaves no tag label or stray zero. Run `npm.cmd run build`.

### 3C Other personal details

**First checkpoint · Personal difficulty.** One shared problem can have different ratings from different accounts. Keep the platform rating in the future catalog. For now, build the owner's rating in memory. A new entry starts at Unknown even when the platform has a rating.

You can generate both the dropdown and its TypeScript type from one list. Try this unrelated example in your editor and hover over `SortOrder`.

```ts
const sortOptions = ["Newest", "Oldest"] as const;
type SortOrder = (typeof sortOptions)[number];
```

`as const` preserves each exact string. In a type, `typeof sortOptions` gives you the tuple type. Indexing it with `[number]` gives the union of its possible elements, `"Newest" | "Oldest"`. The array is available to React at runtime. The type disappears when TypeScript compiles.

1. In [library.ts](src/domain/library.ts), export `personalDifficultyOptions` with Unknown, Easy, Medium and Hard. Derive and export `PersonalDifficulty` from that list. Add `personalDifficulty: PersonalDifficulty` to `EntryBase` and include the key in `BookmarkDraft`. The required field lets the compiler flag an incomplete draft. `SolveDraft` now combines `BookmarkDraft` with the practice day.
2. In [LogSolveForm.tsx](src/LogSolveForm.tsx), import the options as a value and the type with `type`. Create typed state starting at `"Unknown"`. Add a labeled, controlled `<select>` in both modes. Map the options to `<option>` elements with matching keys and values. Reuse this array for the Block 4 filter.
3. The browser returns a general `string`. Use `.find()` on your options to match `event.currentTarget.value`. Only call the setter if a match exists. That gives you a checked value without a type assertion.
4. Include the rating in the preview and shared draft. Keep it on errors and reset it to Unknown after success. If the rating alone triggers a preview, compare it with `"Unknown"` explicitly. Even the default string is truthy.
5. In [App.tsx](src/App.tsx), show the personal difficulty in `EntryList` for either status. Trace the rating through `...draft` and `...entry`. In [styles.css](src/styles.css), include `select` in the existing font and text field rules.

**Check your work.** Run `npm.cmd run dev`. Save a Hard bookmark with a heading and tags, then solve it. Expect one row with those details intact. Check the form resets to Unknown. Log an Easy solve for yesterday and check Today and Library. Submit a third entry without touching the dropdown. Run `npm.cmd run build` and `npm.cmd test`.

#### Confidence and optional language

**3C.2 · Your turn.** Difficulty answers “How hard did this feel?” Confidence answers “Could I solve it again unaided?” A Hard problem can become familiar after practice. Let the user choose confidence independently. A new bookmark can start at Unrated because the user may not have tried it yet.

| Field | Form default | Saved value | Pattern to reuse |
| --- | --- | --- | --- |
| `confidence` | `"Unrated"` | Suggested options are Unrated, Low, Medium and High | Personal difficulty dropdown |
| `language` | `""` | Trimmed text or `undefined` if blank | Optional heading |

1. **Model.** In [library.ts](src/domain/library.ts), create `confidenceOptions` and derive `Confidence` with `as const` and indexed access. Keep this array available for the next block's filter. Add `confidence: Confidence` and `language?: string` to `EntryBase`. Include both keys in `BookmarkDraft`. Follow the `&` in `SolveDraft` to see why both fields now reach the solve type too.
2. **Form.** In [LogSolveForm.tsx](src/LogSolveForm.tsx), add a controlled Confidence select and a Programming language (optional) text input in both modes. Use `confidence` for the selection, `languageInput` for the raw text and `cleanLanguage` for the trimmed value. Preserve capitalization and punctuation such as `C++` and `C#`. Update `hasPreview`, the preview contents and the shared draft. Reset only after a successful save.
3. **Display.** In [App.tsx](src/App.tsx), render confidence in `EntryList` for both statuses. Show the language only when present. Trace the selected values through `...draft` on save and `...entry` on conversion. Everything still lives in React memory.

**Predict.** What would happen to the empty preview if you added `|| confidence` to `hasPreview` while the default is `"Unrated"`? Explain your choice of condition.

**Check.** Run `npm.cmd run dev`. Save a Hard, High-confidence bookmark with `"  C++  "`, then solve it. Verify one row keeps both ratings and shows `C++`. Check the reset. Log a Low-confidence solve for yesterday with only spaces in the language field. Check both views for a missing language label. Try an invalid URL and confirm both inputs survive. Run `npm.cmd run build` and `npm.cmd test`.

## 4 · Search and filters · 45 minutes

### 4A Search one entry

Start in [library.ts](src/domain/library.ts). A **predicate** is a function that answers a yes-or-no question. Your existing `isDue` answers “Is this entry due?” The new `matchesSearch` answers “Does this entry match what I typed?” Both can run without React. No packages or requests are needed.

1. Define `SearchableEntry` with `Pick<LibraryEntry, "title" | "heading" | "tags">`. A full library entry already has these fields. This smaller type also lets you try the function with a small sample.
2. Export `matchesSearch(entry: SearchableEntry, searchQuery: string): boolean`. Trim and lowercase the query once into `normalizedQuery`. If it is empty, every entry matches.
3. Match a substring anywhere in the title, heading **or** any one tag. Compare lowercase text without changing the saved entry. Treat a missing heading as an empty string using `?? ""`.

**Hint.** A string's `.includes()` checks for a substring. An array's `.includes()` checks for a whole element. For partial tag matches, use `.some()` to ask whether at least one tag passes your string check. Compare `["two pointers"].includes("point")` with `"two pointers".includes("point")`.

Try this from the project root after saving your function.

```powershell
node --input-type=module -e "import { matchesSearch } from './src/domain/library.ts'; const entry = { title: 'Two Sum', heading: 'Check complements', tags: ['arrays', 'redo later'] }; for (const query of ['  SUM ', 'comp', 'LATE', 'graph', '  ']) console.log(JSON.stringify(query), matchesSearch(entry, query)); console.log(matchesSearch({ title: 'Merge', tags: [] }, 'graph'))"
```

Expect `true, true, true, false, true, false` in that order. Run `npm.cmd run build` to check the types. Explain why the last case can run without a heading.

### 4B Connect search to Library

Create `src/LibraryFilters.tsx` for the labeled search input and clear button. Keep `searchQuery` in [App.tsx](src/App.tsx) and pass it down with an `onSearchChange` callback. The control reports changes to its parent. On each render the parent derives two views of the complete `entries` array.

| View | Which entries to keep |
| --- | --- |
| `dueToday` | Each entry for which `isDue` returns true |
| `visibleEntries` | Each entry for which `matchesSearch` returns true |

Use `.filter()` to derive `visibleEntries`. Pass it to the Library list. Keep `setEntries` for actual changes to saved entries. Display “No problems saved yet” for an empty library and “No matches” for a search with zero results. Leave the controls available so the user can clear a search.

**Predict.** Log Binary Search for yesterday and bookmark Two Sum. Search for `sum`. Which rows belong in Today and Library? Clear the search and check the dates.

### 4C Combine the filters

**4C.1 · Search and status.** A text query can match any of the title, heading or tags. A row must also pass every active filter. For example, choosing Solved should still exclude a matching bookmark.

**4C.1 snapshot · [library.ts](src/domain/library.ts).** The filter adds an All choice to the two saved statuses. This keeps the compiler from accepting `"all"` as an entry's status. The [ratings section](#ratings) below contains the updated definitions.

```ts
export type StatusFilter = "all" | LibraryEntry["status"];

export type LibraryFilterState = {
    searchQuery: string;
    status: StatusFilter;
};

export const defaultLibraryFilters: LibraryFilterState = {
    searchQuery: "",
    status: "all",
};
```

After `matchesSearch`, the combined check uses `||` to accept either All or an exact status match. The `&&` means JavaScript skips the text search for entries already excluded by status.

```ts
export function matchesLibraryFilters(
    entry: LibraryEntry,
    filters: LibraryFilterState,
): boolean {
    const matchesStatus =
        filters.status === "all" || entry.status === filters.status;

    return matchesStatus && matchesSearch(entry, filters.searchQuery);
}
```

Run `npm.cmd run build` for type checking and bundling. This command checks a bookmark from the project root. The expected results are `true`, `true`, `false`, `false`.

```powershell
node --input-type=module -e "import { defaultLibraryFilters, matchesLibraryFilters } from './src/domain/library.ts'; const entry = { id: 'a', url: 'https://example.com/two-sum', title: 'Two Sum', tags: ['arrays'], status: 'to-solve', personalDifficulty: 'Unknown', confidence: 'Unrated' }; for (const [searchQuery, status] of [['SUM', 'all'], ['arr', 'to-solve'], ['sum', 'solved'], ['graph', 'to-solve']]) console.log(searchQuery, status, matchesLibraryFilters(entry, {...defaultLibraryFilters, searchQuery, status}))"
```

**Already applied · [App.tsx](src/App.tsx).** At the top of `App`, the filter object replaces the standalone query state. Both views start from the full library. Filtering is local and sends no request.

```tsx
const [filters, setFilters] = useState(defaultLibraryFilters);
const dueToday = entries.filter((entry) => isDue(entry, today));
const visibleEntries = entries.filter((entry) =>
    matchesLibraryFilters(entry, filters),
);
```

Under the Library heading, React passes the current values down and lets the child report a change through the setter.

```tsx
<LibraryFilters filters={filters} onFiltersChange={setFilters} />
```

**4C.1 snapshot · [LibraryFilters.tsx](src/LibraryFilters.tsx).** The dropdown displays `To solve` while its value is `"to-solve"`. This first version checks the browser's string against the typed list. In 4C.2 this check moves into the reusable component.

```tsx
onChange={(event) => {
    const selectedOption = statusOptions.find(
        (option) => option.value === event.currentTarget.value,
    );
    if (selectedOption) {
        onFiltersChange({ ...filters, status: selectedOption.value });
    }
}}
```

React replaces an object when you call its setter. Spreading `...filters` first copies the current query and status. The last `status` wins. For example, choosing To solve changes `{ searchQuery: "sum", status: "all" }` to `{ searchQuery: "sum", status: "to-solve" }`. The input uses the same pattern for `searchQuery`. Clear passes `defaultLibraryFilters` to reset both fields at once.

**Verified example.** Log Binary Search for yesterday and bookmark Two Sum. Search for `sum` and select To solve. When you mark Two Sum solved today, its status changes. React checks it against the active filters again. Library shows “No matches found.” Switch to Solved to see Two Sum again. Clear restores both rows. Today keeps showing Binary Search because only that review is due.

#### Ratings

**4C.2 · One component, five dropdowns.** The code below is already in the project. The form uses two dropdowns to record ratings. The library uses three to choose which entries to display. They share the same rendering and validation logic. No new package is needed.

##### 1. Create a controlled dropdown

[SelectField.tsx](src/SelectField.tsx) is a new file beside `LibraryFilters.tsx`. This is the entire component. Each parent supplies a unique ID, a visible label, the available options, the selected value and a callback.

```tsx
type SelectFieldProps<Value extends string> = {
	id: string;
	label: string;
	options: readonly Value[];
	value: NoInfer<Value>;
	onChange: (value: Value) => void;
	optionLabels?: Partial<Record<Value, string>>;
};

export default function SelectField<Value extends string>({
	id,
	label,
	options,
	value,
	onChange,
	optionLabels,
}: SelectFieldProps<Value>) {
	return (
		<label htmlFor={id}>
			{label}
			<select
				id={id}
				value={value}
				onChange={(event) => {
					const selectedValue = options.find(
						(option) => option === event.currentTarget.value,
					);
					if (selectedValue !== undefined) {
						onChange(selectedValue);
					}
				}}
			>
				{options.map((option) => (
					<option key={option} value={option}>
						{optionLabels?.[option] ?? option}
					</option>
				))}
			</select>
		</label>
	);
}
```

**How to read the generic.** A generic is a type parameter. TypeScript works out what `Value` means for each use. For the form's confidence dropdown, `Value` can be `"Unrated" | "Low" | "Medium" | "High"`. For the library confidence dropdown, it also includes `"all"`.

| Code | Why it is here |
| --- | --- |
| `Value extends string` | A native select returns a string. Each use can restrict that string to a set of valid choices. |
| `readonly Value[]` | The dropdown can read the existing `as const` arrays without modifying them. |
| `NoInfer<Value>` | The selected value must fit the options. A typo in `value` cannot broaden the inferred list of choices. |
| `onChange: (value: Value) => void` | The parent receives a checked value such as `"High"` and can pass a React setter directly. |
| `Partial<Record<Value, string>>` | The label map can rename just a few choices. The status dropdown displays `"to-solve"` as “To solve”. |

At runtime, `.find()` checks the browser's string against the supplied options. Only a match reaches the parent. The component has no state of its own. Each render reads `value` from the parent, so a form reset or a filter reset updates the displayed selection automatically.

##### 2. Keep filter choices separate from saved ratings

In [library.ts](src/domain/library.ts), the following block replaces the 4C.1 definitions below `StatusFilter`. The form can still save Unknown and Unrated. Only filters can use `"all"`.

```ts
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
```

At the end of the same file, this replaces the previous `matchesLibraryFilters`. Each All choice skips one restriction. The final `&&` requires every active condition to pass.

```ts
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
```

##### 3. Reuse the component in the add form

At the top of [LogSolveForm.tsx](src/LogSolveForm.tsx), add `import SelectField from "./SelectField";` alongside the existing imports. Between private tags and programming language, these two controls replace the handwritten selects. The form already owns both selections, so each control can use its corresponding setter directly.

```tsx
<p>
	<SelectField
		id="personal-difficulty"
		label="Personal difficulty"
		options={personalDifficultyOptions}
		value={personalDifficulty}
		onChange={setPersonalDifficulty}
	/>
</p>
<p>
	<SelectField
		id="confidence"
		label="Confidence"
		options={confidenceOptions}
		value={confidence}
		onChange={setConfidence}
	/>
</p>
```

##### 4. Reuse the component in the library

At the top of [LibraryFilters.tsx](src/LibraryFilters.tsx), spreading each array adds a choice to a new list. The form's original arrays stay unchanged.

```ts
const difficultyFilterOptions = ["all", ...personalDifficultyOptions] as const;
const confidenceFilterOptions = ["all", ...confidenceOptions] as const;
const ratingLabels = { all: "All" };
```

Inside `.filter-selects`, this is the confidence control. The optional label map displays `"all"` as “All”. For other values, `optionLabels?.[option] ?? option` falls back to the option itself.

```tsx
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
```

**Follow one click.** Choosing High calls `onFiltersChange({ ...filters, confidence: "High" })`. The spread keeps the query, status and difficulty. [App.tsx](src/App.tsx) already passes `setFilters` to this callback. React recomputes `visibleEntries` from all entries. Today still depends only on `isDue`. No network request is sent, and filtering never rewrites a saved rating.

<details>
<summary>Full replacement for src/LibraryFilters.tsx, including imports, Clear and all three selects</summary>

```tsx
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
```

</details>

The layout rules in [styles.css](src/styles.css) replace the grid rules above `.search-controls button`. The three dropdowns share one row on wide screens. At 32rem or below, Status takes a full row and the ratings sit side by side.

<details>
<summary>Responsive layout in src/styles.css</summary>

```css
.search-controls,
.filter-selects {
	display: grid;
	align-items: end;
	gap: 0.5rem;
}

.search-controls {
	grid-template-columns: minmax(0, 1fr) auto;
}

.filter-selects {
	grid-template-columns: repeat(3, minmax(0, 1fr));
	margin-top: 0.75rem;
}

@media (max-width: 32rem) {
	.filter-selects {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.filter-selects > label:first-child {
		grid-column: 1 / -1;
	}
}
```

</details>

##### 5. Check the result

The browser check used these three entries. Binary Search was logged for yesterday, Two Sum was a bookmark, and Three Sum was logged today.

| Problem | Difficulty | Confidence |
| --- | --- | --- |
| Binary Search | Unknown | Unrated |
| Two Sum | Hard | High |
| Three Sum | Unknown | Low |

Selecting Unknown leaves two rows. Adding Unrated leaves only Binary Search. Hard and Low each match one row separately. Together they show “No matches found” because those ratings belong to different entries. Clear restores all three rows with their dates. Today keeps showing Binary Search throughout.

**Explain it back.** Why can the library select All when the form cannot? The form saves a rating on an entry. The library holds a temporary rule for which entries to show. Each parent passes its own set of options to the same component.

Run `npm.cmd run dev` to try this locally. `npm.cmd run build` checks the types and bundles the app. `npm.cmd test` runs the existing date suite. The rating checks for this block ran separately.

#### Platform and topic

**4C.3 · Applied and verified.** Steps 1–4 record the changes already in the app. Use step 5 to replay the demo or [run the automated checks](#verify-the-results).

##### Already applied · URL lookup

In [library.ts](src/domain/library.ts), `getProblemMetadata` accepts a URL that [LogSolveForm.tsx](src/LogSolveForm.tsx) has already validated as HTTP or HTTPS. Parsing the link sends no request. For `https://www.leetcode.com:8443/problems/two-sum/description/?from=list#notes`, follow the values through the helper.

| Name | Value | Why |
| --- | --- | --- |
| `url.hostname` | `www.leetcode.com` | The browser separates the port, query and fragment. |
| `hostname` | `leetcode.com` | Treat a leading `www.` as an alias. |
| `problemPath` | `/problems/two-sum` | Strip trailing slashes and the LeetCode problem page's optional `/description` suffix. |
| `catalogKey` | `leetcode.com/problems/two-sum` | Look up this problem's topics without changing the saved link. |

Each unrecognized host has its own filter choice. Private tags remain personal search terms. Sample topics are shared labels for known problems. The demo labels below are illustrative, and the app does not fetch real platform catalogs yet.

##### 1. Expand the metadata in library.ts

In [src/domain/library.ts](src/domain/library.ts), replace the block starting at `export const platformOptions` and ending **immediately before** `export function getProblemMetadata`. Keep the function itself. This removes the old fixed platform and topic arrays and both of their type aliases.

```ts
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

type Topic = (typeof sampleCatalog)[number][1][number];

const sampleTopicsByProblem = new Map<string, readonly Topic[]>(sampleCatalog);
const allTopics = [...sampleTopicsByProblem.values()].flat();
export const topicOptions = [...new Set(allTopics)].sort();
```

The map supplies friendly names. To add a recognized host later, give it one row in `platformByHostname`. For example, `["coding.example.org", "Practice Hub"]` would make that hostname display as Practice Hub.

The catalog is a list of pairs. In `(typeof sampleCatalog)[number][1][number]`, the first `[number]` picks a possible row, `[1]` picks its topic list and the last `[number]` picks one topic. The result is a union of valid topic strings. `.flat()` collects all the topics into one list, `Set` removes repeats and `.sort()` orders the choices. Adding a topic to a catalog row updates both the type and the dropdown.

Inside `getProblemMetadata`, replace **only** the line ending in `?? "Other";` with this one.

```ts
const platform = platformByHostname.get(hostname) ?? hostname;
```

A newly saved link from `practice.example.org` now returns that hostname as its platform. A missing catalog key still returns `[]`. An unfamiliar link might encode its problem ID in its query string. We preserve the whole original URL. If you later support that site in the catalog, define its key using the parts that identify its problems.

**Check before React.** Save the file and run this command from the project root. Expect `practice.example.org` with no topics, then LeetCode with Dynamic programming and Math, then a sorted list of 13 topics.

```powershell
node --input-type=module -e "import { getProblemMetadata, topicOptions } from './src/domain/library.ts'; console.log(getProblemMetadata('https://practice.example.org/tasks/7')); console.log(getProblemMetadata('https://leetcode.com/problems/climbing-stairs/description/')); console.log(topicOptions)"
```

##### 2. Connect the filter logic in library.ts

In the same file, inside `LibraryFilterState`, add these fields after `confidence`. A platform can now be any hostname. A topic still comes from our typed sample catalog.

```ts
    platform: string;
    topic: "all" | Topic;
```

Inside `defaultLibraryFilters`, add the matching defaults after `confidence: "all",`.

```ts
    platform: "",
    topic: "all",
```

The empty platform string means All. A saved HTTP or HTTPS link always has a hostname, so the empty value cannot conflict with a real host named `all`. The Topic menu uses the same `"all"` convention as the other fixed lists.

Inside `matchesLibraryFilters`, immediately before `const matchesStatus`, insert the following. Keep all the existing checks and the final return.

```ts
    if (filters.platform !== "" || filters.topic !== "all") {
        const { platform, topics } = getProblemMetadata(entry.url);

        if (filters.platform !== "" && filters.platform !== platform) {
            return false;
        }
        if (filters.topic !== "all" && !topics.includes(filters.topic)) {
            return false;
        }
    }
```

When both choices are All, this block does no URL work. A failed check rejects a row early. A passing row continues to the existing status, difficulty, confidence and text checks. `topics.includes()` requires an exact topic match. A private tag called `math` never supplies the catalog topic Math.

##### 3. Build the platform menu in App.tsx

In [src/App.tsx](src/App.tsx), add `getProblemMetadata,` to the existing import from `"./domain/library"`. Inside `App`, immediately above `const dueToday`, add these lines.

```tsx
    const platforms = entries.map((entry) => getProblemMetadata(entry.url).platform);
    const platformOptions = ["", ...Array.from(new Set(platforms)).sort()];
```

The source is the full `entries` array. If you used `visibleEntries`, selecting LeetCode could remove Codeforces from the menu. Each platform appears once, and the empty first option will display as All. This is a small in-memory demo, so deriving the list during render keeps it up to date after every save.

Under the Library heading, replace the existing `<LibraryFilters ... />` with this.

```tsx
<LibraryFilters
    filters={filters}
    platformOptions={platformOptions}
    onFiltersChange={setFilters}
/>
```

##### 4. Connect the controls in LibraryFilters.tsx

Open [src/LibraryFilters.tsx](src/LibraryFilters.tsx). Add `topicOptions,` to the existing import from `"./domain/library"`. The platform list comes from App through props.

Replace the line `const ratingLabels = { all: "All" };` with these two lines. Rename the two existing `optionLabels={ratingLabels}` props to `optionLabels={filterLabels}`.

```ts
const topicFilterOptions = ["all", ...topicOptions] as const;
const filterLabels = { all: "All" };
```

Inside `LibraryFiltersProps`, add this property immediately after `filters: LibraryFilterState;`.

```ts
    platformOptions: readonly string[];
```

In the component's parameter list, receive the new prop. Replace the function header and the existing `hasActiveFilters` declaration up to the line before `return (`.

```tsx
export default function LibraryFilters({
    filters,
    platformOptions,
    onFiltersChange,
}: LibraryFiltersProps) {
    const hasActiveFilters =
        filters.searchQuery !== "" ||
        filters.status !== "all" ||
        filters.personalDifficulty !== "all" ||
        filters.confidence !== "all" ||
        filters.platform !== "" ||
        filters.topic !== "all";
```

The Clear button already sends `defaultLibraryFilters` back to App. These last two checks make it clickable even if just one new filter is active.

Inside `<div className="filter-selects">`, place these two fields **after Status and before Difficulty**. Keep the original three dropdowns.

```tsx
<SelectField
    id="library-platform"
    label="Platform"
    options={platformOptions}
    optionLabels={{ "": "All" }}
    value={filters.platform}
    onChange={(platform) => onFiltersChange({ ...filters, platform })}
/>
<SelectField
    id="library-topic"
    label="Topic"
    options={topicFilterOptions}
    optionLabels={filterLabels}
    value={filters.topic}
    onChange={(topic) => onFiltersChange({ ...filters, topic })}
/>
```

`SelectField` returns a selected value. `onFiltersChange({ ...filters, platform })` keeps the other choices, updates the platform, then causes App to recompute `visibleEntries`. Today still runs `isDue` on every entry. No new state, API call, form edit or CSS rule is required.

One small change in [SelectField.tsx](src/SelectField.tsx) protects the dropdown now that a hostname can become a label. `getOptionLabel` checks `Object.hasOwn` before looking up a label. This keeps a hostname such as `constructor` visible as text even though JavaScript objects inherit a property with that name.

##### 5. Verify the complete flow

Run `npm.cmd run build` to check the types, then `npm.cmd run dev` to try these entries in the browser.

| Title and URL | Action | Details |
| --- | --- | --- |
| Two Sum · `https://leetcode.com/problems/two-sum/description/` | Save for later | Hard, High, private tag `math` |
| 4/A · `https://codeforces.com/contest/4/problem/A` | Log for yesterday | Unknown, Unrated |
| Practice 7 · `https://practice.example.org/tasks/7` | Save for later | Any ratings |

1. Select only `practice.example.org`. Only Practice 7 should remain in Library. All three platform options should remain available. Today should still show 4/A.
2. Choose LeetCode and Math. Predict whether Two Sum's private tag will help. Expect “No matches found” because the topic check uses only the catalog.
3. Change Topic to Hash table. Select To solve, Hard and High, then search for `sum`. Only Two Sum should pass all six conditions.
4. Clear. All three rows should return with the same links and dates. Select only Math and check that only 4/A appears. Clear should work with either new dropdown by itself.

**How to explain it.** The problem URL gives us a platform and a catalog key. Our catalog supplies shared topics. The library filters use those values to choose which entries to show, while a user's own tags participate in text search.

## 5 · Automate the demo · 50–65 minutes

**Completed and verified.** The tests are in [library.test.ts](src/domain/library.test.ts) and [App.test.tsx](src/App.test.tsx). The steps below explain how they were built. To rerun them, skip directly to [Verify the results](#verify-the-results).

A type checker can tell that `dueDay` is a string. Both `dueDay < today` and `dueDay <= today` are valid TypeScript. Only one includes a review due today. A test gives that rule a concrete example and tells you if a later edit breaks it.

| Question | Where to check it | What a failure tells you |
| --- | --- | --- |
| Does a review due today count? | `src/domain/library.test.ts` | Inspect `isDue` and the example dates. |
| Does clicking Clear restore the library while Today stays intact? | `src/App.test.tsx` | Inspect the controls, the state in App and the two lists. |

### Install test tools

**5A · 5–10 minutes.** From the folder containing [package.json](package.json), run this in PowerShell. `-D` keeps the tools under `devDependencies`. npm will update the lockfile for you.

```powershell
npm.cmd install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/user-event @types/node@24
```

| Package | Job |
| --- | --- |
| [Vitest](https://vitest.dev/guide/) | Finds the test files, runs TypeScript through Vite and reports failed expectations. |
| [jsdom](https://vitest.dev/guide/environment.html) | Gives the React test a simulated document in Node. Use the browser for layout checks. |
| [@testing-library/react](https://testing-library.com/docs/react-testing-library/intro/) | Renders `<App />` and cleans it up after each test. |
| [@testing-library/dom](https://testing-library.com/docs/dom-testing-library/api-within/) | Supplies queries for finding controls and limiting a search to one part of the page. React Testing Library uses it. |
| [@testing-library/user-event](https://testing-library.com/docs/user-event/intro/) | Simulates the sequence of events for typing, clicking and selecting. |
| `@types/node@24` | Gives TypeScript declarations for Node APIs referenced by the test tools. The major version matches your local Node 24. |

In [package.json](package.json), replace **only the scripts property**, including its trailing comma, with this block. Keep `"repository"` immediately below it.

```text
"scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "node --test checks/yesterday.mjs",
    "test:library": "vitest run"
},
```

`npm.cmd test` still runs the nine Day 1 checks. `npm.cmd run test:library` runs the new tests once and exits. Wait until you have saved your first test before running that command. `npm.cmd run build` still runs `tsc --noEmit`, which also checks the new files under `src`.

### Test the library rules

**5B · 15–20 minutes.** Create `src/domain/library.test.ts` beside [library.ts](src/domain/library.ts). Use `.ts` because this file only calls functions. A **fixture** is example data you give a test. `satisfies LibraryEntry` checks that your example fits the app's type while preserving the specific status.

Type this first. Each test follows **arrange, act, assert**. Arrange a bookmark, call the real `isDue`, then compare the returned value to the expected result.

```ts
import { expect, test } from "vitest";
import {
    defaultLibraryFilters,
    isDue,
    matchesLibraryFilters,
    type LibraryEntry,
} from "./library";

const today = "2026-06-01";

const bookmark = {
    id: "bookmark-1",
    url: "https://leetcode.com/problems/two-sum/description/",
    title: "Two Sum",
    tags: ["math"],
    personalDifficulty: "Hard",
    confidence: "High",
    status: "to-solve",
} satisfies LibraryEntry;

test("a bookmark has no review", () => {
    const due = isDue(bookmark, today);
    expect(due).toBe(false);
});
```

Save and run just this file. The extra `--` passes the file path through npm to Vitest.

```powershell
npm.cmd run test:library -- src/domain/library.test.ts
```

**First checkpoint** · Expect one passing test. To learn how to read a failure, temporarily change `false` to `true` in the expectation and rerun. Locate the expected and received values. Restore `false` before continuing.

**Append to the same file.** Hold the due date at June 1 and move the day when we check it. Predict the result on June 1 if someone accidentally changes `<=` to `<`.

```ts
const solvedProblem = {
    id: "solve-1",
    url: "https://codeforces.com/contest/4/problem/A",
    title: "4/A",
    tags: [],
    personalDifficulty: "Unknown",
    confidence: "Unrated",
    status: "solved",
    practiceDay: "2026-05-31",
    loggedAt: "2026-06-01T09:00:00Z",
    dueDay: "2026-06-01",
} satisfies LibraryEntry;

test.each([
    { checkDay: "2026-05-31", expected: false },
    { checkDay: "2026-06-01", expected: true },
    { checkDay: "2026-06-02", expected: true },
])("review due June 1, checked on $checkDay", ({ checkDay, expected }) => {
    expect(isDue(solvedProblem, checkDay)).toBe(expected);
});

test("a private tag matches search but cannot assign a topic", () => {
    const search = { ...defaultLibraryFilters, searchQuery: " MATH " };
    expect(matchesLibraryFilters(bookmark, search)).toBe(true);
    expect(matchesLibraryFilters(bookmark, {
        ...defaultLibraryFilters,
        topic: "Math",
    })).toBe(false);
});

test("clearing filters restores the original rows and dates", () => {
    const entries = [bookmark, solvedProblem];
    const original = structuredClone(entries);

    const visible = entries.filter((entry) =>
        matchesLibraryFilters(entry, {
            ...defaultLibraryFilters,
            platform: "LeetCode",
            topic: "Hash table",
        }),
    );
    expect(visible.map((entry) => entry.id)).toEqual(["bookmark-1"]);

    const restored = entries.filter((entry) =>
        matchesLibraryFilters(entry, defaultLibraryFilters),
    );
    expect(restored).toEqual(original);
    expect(entries).toEqual(original);
});
```

Rerun the same command. Expect **six passes**. `test.each` counts as three cases. A strict `<` would miss June 1 because the dates are equal. May 31 and June 2 alone would let that bug through.

`toBe` compares individual values. `toEqual` compares the contents of arrays and objects. `structuredClone` keeps an independent copy of the original entries, including nested tags. A second variable pointing to the same objects would hide accidental edits. The last test checks what the filtering rule returns when we supply defaults. We still need to check that the Clear button actually supplies those defaults.

### Test the React flow

**5C · 30–35 minutes.** Create `src/App.test.tsx` beside [App.tsx](src/App.tsx). This file needs `.tsx` because it renders JSX. Put the environment comment on line one. Only this file needs a document.

**1. Prepare a fresh app for each test.** Type this first. `setup` returns a simulated user, three scoped searches and a helper for repeated typing. [`within`](https://testing-library.com/docs/dom-testing-library/api-within/) matters because 4/A can appear in both Today and Library. A page-wide search for that link would find two matches.

```tsx
// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

afterEach(cleanup);

function setup() {
    const user = userEvent.setup();
    render(<App />);

    const form = within(screen.getByRole("form", { name: "Add a problem" }));
    const library = within(screen.getByRole("region", { name: "Library" }));
    const today = within(screen.getByRole("region", { name: "Today" }));

    async function fillProblem(title: string, url: string) {
        await user.type(form.getByLabelText("Problem URL"), url);
        await user.type(form.getByLabelText("Problem title"), title);
    }

    return { user, form, library, today, fillProblem };
}
```

[`userEvent.setup()`](https://testing-library.com/docs/user-event/intro/) gives each test its own input session. `await` lets an interaction finish before the next one starts. `afterEach(cleanup)` unmounts the app after every test. We explicitly import Vitest's functions, so we also register cleanup explicitly.

**2. Append the bookmark test.** The radio chooses a mode. The button submits the form. They share a name, which is why the role matters. `getByRole` expects exactly one match, `getAllByRole` returns a list and `queryByRole` allows zero matches when checking that something is absent.

```tsx
test("solving a bookmark schedules tomorrow without adding a row", async () => {
    const { user, form, library, today, fillProblem } = setup();

    await user.click(form.getByRole("radio", { name: "Save for later" }));
    await fillProblem("Two Sum", "https://leetcode.com/problems/two-sum/");
    await user.click(form.getByRole("button", { name: "Save for later" }));

    expect(library.getAllByRole("listitem")).toHaveLength(1);
    expect(library.queryByText(/Due/)).toBeNull();
    expect(today.queryByRole("link")).toBeNull();

    await user.click(library.getByRole("button", { name: "Mark solved today" }));

    expect(library.getAllByRole("listitem")).toHaveLength(1);
    expect(library.getByRole("link", { name: "Two Sum" }).getAttribute("href"))
        .toBe("https://leetcode.com/problems/two-sum/");
    expect(library.getByRole("listitem").textContent).toContain("Due 2026-06-02");
    expect(today.queryByRole("link")).toBeNull();
});
```

Run `npm.cmd run test:library -- src/App.test.tsx`. Expect **one UI test**. Today is empty at both checkpoints for different reasons. The bookmark has no schedule. The solve has a schedule starting tomorrow. Checking the date and row count catches a missing update or a duplicate.

**3. Append the three-entry filter test.** The form resets to Log a solve after a successful save. We use that behavior for 4/A. Each form submission updates App's entries. Changing a dropdown updates only the filters. Predict what should remain in Today when the library shows no matches.

```tsx
test("filters change Library while Today keeps its due review", async () => {
    const { user, form, library, today, fillProblem } = setup();

    await user.click(form.getByRole("radio", { name: "Save for later" }));
    await fillProblem("Two Sum", "https://leetcode.com/problems/two-sum/description/");
    await user.type(form.getByLabelText("Private tags (optional)"), "math");
    await user.click(form.getByRole("button", { name: "Save for later" }));

    await fillProblem("4/A", "https://codeforces.com/contest/4/problem/A");
    await user.click(form.getByRole("radio", { name: "Yesterday" }));
    await user.click(form.getByRole("button", { name: "Mark solved" }));

    await user.click(form.getByRole("radio", { name: "Save for later" }));
    await fillProblem("Practice 7", "https://practice.example.org/tasks/7");
    await user.click(form.getByRole("button", { name: "Save for later" }));

    const platform = library.getByRole("combobox", { name: "Platform" });
    const topic = library.getByRole("combobox", { name: "Topic" });
    const clear = library.getByRole("button", { name: "Clear" });
    const titles = () => library.queryAllByRole("link").map((link) => link.textContent);

    expect(titles()).toEqual(["Two Sum", "4/A", "Practice 7"]);
    await user.selectOptions(platform, "practice.example.org");
    expect(titles()).toEqual(["Practice 7"]);

    await user.selectOptions(platform, "LeetCode");
    await user.selectOptions(topic, "Math");
    expect(titles()).toEqual([]);
    expect(library.getByRole("status").textContent).toBe("No matches found.");
    expect(today.getByRole("link").textContent).toBe("4/A");
    expect(today.getByRole("listitem").textContent).toContain("Due 2026-06-01");

    await user.click(clear);
    await user.selectOptions(topic, "Math");
    expect(titles()).toEqual(["4/A"]);

    await user.click(clear);
    await user.type(library.getByRole("searchbox"), "math");
    expect(titles()).toEqual(["Two Sum"]);

    await user.click(clear);
    expect(titles()).toEqual(["Two Sum", "4/A", "Practice 7"]);
    expect(library.getByRole("list").textContent).toContain("Due 2026-06-01");
});
```

`titles()` reads the current links **each time**. Storing the titles once at the start would keep comparing the initial result after React updates. Selecting LeetCode immediately after the unfamiliar host also checks that the other options survive filtering.

### Verify the results

Run these from the project root. You can stop the dev server. The UI tests render App inside jsdom.

```powershell
npm.cmd test
npm.cmd run test:library
npm.cmd run build
```

Expect **nine existing date checks**, **eight Vitest checks** across two files and a successful type check and production build. If a test fails, rerun its file, read the first failing expectation and compare the actual value with the example. A missing element often means the label, role or section is wrong.

**Explain it back.** Why is 4/A still in Today when LeetCode and Math leave Library empty? Trace `onFiltersChange` → `setFilters` → render → `visibleEntries`. Today independently checks `isDue` against all entries. A May 31 solve is due June 1. Clearing filters simply derives a new view of the same data. Everything here lives in React memory. No account, database or request is involved.

For the bookmark, follow `handleMarkSolved(id)` in [App.tsx](src/App.tsx). It maps over the array and spreads the matching entry, preserving its ID and adding the dates. The UI test proves the visible row count, URL and due date. The internal ID is not displayed.

**Day 2 result** · All 17 tests and the production build passed. The [checklist](ROADMAP.md) now starts at Day 3, where we will follow GitHub sign-in and protect account settings.
