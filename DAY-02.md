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

**Already applied · [library.ts](src/domain/library.ts).** Immediately below `LibraryEntry`, the filter adds an All choice to the two saved statuses. This keeps the compiler from accepting `"all"` as an entry's status.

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
node --input-type=module -e "import { matchesLibraryFilters } from './src/domain/library.ts'; const entry = { id: 'a', url: 'https://example.com/two-sum', title: 'Two Sum', tags: ['arrays'], status: 'to-solve', personalDifficulty: 'Unknown', confidence: 'Unrated' }; for (const [searchQuery, status] of [['SUM', 'all'], ['arr', 'to-solve'], ['sum', 'solved'], ['graph', 'to-solve']]) console.log(searchQuery, status, matchesLibraryFilters(entry, {searchQuery, status}))"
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

**Already applied · [LibraryFilters.tsx](src/LibraryFilters.tsx).** The dropdown displays `To solve` while its value is `"to-solve"`. The select's `onChange` checks the browser's string against the typed list before updating state.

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

**4C.2 · Next.** Reuse the difficulty and confidence options. A filter's All choice includes every rating. Unknown and Unrated each select a specific saved value. Try two filters that individually match entries but have no matches together.

**4C.3 · Platform and topic.** Derive the platform from the URL hostname. Use a small set of sample catalog topics keyed by problem URL until the importer is ready. Keep private tags separate from shared topics. Clear all controls and confirm the original rows, IDs and dates are intact.

## 5 · Automate the demo · 50–65 minutes

Install the following development dependencies when you reach this block.

```powershell
npm.cmd install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/user-event
```

[Vitest](https://vitest.dev/guide/) runs the TypeScript tests. [jsdom](https://vitest.dev/guide/environment.html) supplies a simulated document. [React Testing Library and its DOM dependency](https://testing-library.com/docs/react-testing-library/intro/) render components and find controls by accessible names. [user-event](https://testing-library.com/docs/user-event/intro/) simulates typing and clicking.

1. Create `src/domain/library.test.ts`. Import `test` and `expect` from Vitest. Cover a bookmark, a solve due yesterday, one due today and one due tomorrow. Test clearing filters without mutating the source array.
2. Create `src/App.test.tsx` with `// @vitest-environment jsdom` on the first line. Import `afterEach` from Vitest and `cleanup` from React Testing Library. Register `afterEach(cleanup)` so each test starts with an empty document. Use `userEvent.setup()`, render `App`, then await each interaction. Reproduce the three-row demo. Scope assertions to the correct section when a title appears twice.
3. Keep the Day 1 Node suite. Add a separate `test:library` script with the command `vitest run` in `package.json`. Run `npm.cmd test`, `npm.cmd run test:library` and `npm.cmd run build`.

Finish by updating the [checklist](ROADMAP.md). Explain how a saved link can turn into a solve without creating another library entry. Keep authentication and database setup for Day 3.
