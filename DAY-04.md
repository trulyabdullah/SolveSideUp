# Day 4 · Save exactly once

**Implemented and verified.** Start at [LogSolveForm](src/LogSolveForm.tsx) and follow one submission through the files below. No new runtime packages were needed.

## One problem, two private histories

Two people save the same problem. The database recognizes the same link, but the title, tags and practice date belong to each person.

| Record | Account A | Account B |
| --- | --- | --- |
| Shared problem | P | P |
| Library entry | E1, private title A | E2, private title B |
| First solve | Dec 26, UTC | Dec 25, India |
| First review | Dec 27 | Dec 26 |

The [migration](supabase/migrations/20261226123729_persist_practice.sql) gives each table a specific job.

- `practice_private.problems` identifies the shared problem. The two Codeforces paths for 4/A resolve to one key. LeetCode description links resolve to the same problem as the base path. Other URLs use a digest of the entire submitted link, including meaningful query parameters. The actual URL stays in the private entry. No external site is fetched.
- `library_entries` holds the user's title, heading, tags, difficulty, confidence and language. A unique constraint on `(user_id, problem_id)` gives each owner one entry per problem. A second submission keeps the original private details.
- `practice_events` stores the practice day, the time zone when it happened and the timestamp when it was logged. A partial unique index allows one first solve per entry. Later reviews can have their own events.
- `revision_plans` stores version 1 of the shared 1, 3, 7, 14 day plan. A solved entry gets one `revision_schedules` row starting at stage zero. The first due day is the chosen practice day plus one. Day 5 will handle later reviews.
- `practice_private.save_requests` remembers an account, request ID, input fingerprint and entry ID. It lets the server recognize a retry even after midnight.

## Follow one click

1. [AuthGate](src/AuthGate.tsx) subscribes to Supabase Auth. A change of user ID remounts the tracker, clearing drafts, filters and pending requests for the previous account. [AccountTracker](src/AccountTracker.tsx) reads the saved zone and derives calendar days from the Auth signup timestamp and the current time.
2. [LogSolveForm](src/LogSolveForm.tsx) cleans the draft. It passes either a bookmark or a solve with a chosen local day. The Library's **Mark solved today** button sends only the existing entry ID and day with the conversion action.
3. [usePractice](src/usePractice.ts) assigns a request ID, blocks a second submit during the request and disables the relevant controls. An unchanged retry uses the same ID. Editing a failed draft creates a fresh request when the submitted values change.
4. [The API client](src/lib/practice.ts) calls `supabase.rpc("save_practice", ...)`. The SDK attaches the current session. The expected account ID protects against a stale tab. The database derives the actual owner from `auth.uid()` and rejects a mismatch.
5. The database locks that owner's settings row for the transaction. This serializes simultaneous saves for one account. The function checks any prior receipt, then validates the link and fields for a new entry. It compares the practice day with the server clock and signup instant in the saved zone. Bookmarks skip the date and scheduling steps.
6. PostgreSQL resolves the shared problem and private entry. A first solve also writes history and a schedule. The receipt commits in that same transaction. Any error rolls back the whole save.
7. React merges the confirmed entry by its database ID. The form clears only on success. Library applies the selected filters and Today independently selects due entries. Reloading reads the same rows through `practice_library`. Unsaved drafts and retry IDs are in memory.

## Why the permissions work

The app can read the signed-in owner's rows through a view that uses caller permissions. It has no direct write grants on the practice tables. The public RPC runs with caller permissions and delegates to a private function with an empty search path and explicit ownership checks. This lets one operation read the trusted signup timestamp and write all related records without giving the browser general write access. The private catalog and receipts have no client policies by design.

See [Supabase database functions](https://supabase.com/docs/guides/database/functions) and [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Reproduce the checks

```powershell
npm.cmd test
npm.cmd run test:library
npm.cmd run build
```

The Node suite checks calendar rules. Vitest covers library behavior, account settings, loading failures, double submits, unchanged retries and edited drafts. [The SDK tests](src/lib/practice.test.ts) run the real client against a simulated HTTP response. These commands do not require creating real entries.

[checks/practice.sql](checks/practice.sql) is a separate integration check for a development database with two Auth accounts. Run the entire script in one session in the Supabase SQL editor. Its test identities run under the database roles used by the API. The final `rollback` removes the fixtures. Keep the transaction boundaries in place.

To follow a real save in browser developer tools, open Network, filter for `save_practice` and submit a problem. Compare the request's `p_request_id` to the response's `requestId`. Compare `entry.id` to the Library row's `data-entry-id` and the `practice_library` response after refresh. Never copy authorization headers or tokens into a screenshot or issue.

## Verified example

The live browser returned request `05fdb7f4…` and entry `81ae8e4e…`. Postgres linked those IDs. The same entry appeared in Today and Library before and after reload. Two simultaneous requests with a fresh shared ID and one more retry produced no extra events or schedules. The final database check found one problem, two private entries, two events and two schedules. Temporary records were removed afterward.

**Explain it back.** Imagine the server commits a solve but the response gets lost. What does the same request ID protect? What still prevents a second first solve if you reload and submit a new request ID?

The receipt recognizes the original request. The unique user–problem pair, first-solve index and schedule primary key protect the data even with a different ID.

**Next** · [Day 5](ROADMAP.md#day-5--reviews-due-today--phase-03) adds review outcomes and stage advancement.
