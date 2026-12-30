# SolveSideUp · December 31 release

**Current checkpoint** · 30 Dec 2026 · [SolveSideUp](https://solvesideup.pages.dev/) is live on [9dc13d56](https://9dc13d56.solvesideup.pages.dev/) with all three refinement phases and the [social preview](https://solvesideup.pages.dev/share.png). Next check curve dragging and the privacy preview on a physical phone. See [recovery notes](REDESIGN.md) and the [demo walkthrough](RELEASE.md#how-the-homepage-works). Earlier entries below describe previous releases.

## Thermal redesign · 29 Dec 2026

- [x] Connect the interactive heat estimate, one-problem review and Friends illustration. Keep the privacy and ranking demos under manual control.
- [x] Order Today by heat, add mobile navigation and keyboard controls, and bring Stats, Friends and profile badge plates into the same design.
- [x] Consolidate problem editing in Library. Verify ownership, duplicates, stale edits and preservation of history and schedule references in a database rollback test.
- [x] Verify the build, 42 unit checks, 40 local browser journeys, five preview and five production journeys. Check 18 routes, 17 assets, signed-out restrictions and the Google redirect.
- [ ] On a physical phone, scroll slowly past Friends in both directions and switch the profile between private and public while the browser toolbar moves. Check for blank frames or jumps. Chrome mobile emulation stayed stable for 100 sampled frames.

## Dusty Rose and scroll-driven demos · 29 Dec 2026

- [x] Apply Dusty Rose to the landing page, signed-in workspace, favicon and shared preview.
- [x] Connect Library, Calendar, Insights and Badges with the dates and activity from the sample problem.
- [x] Connect Profile, Connections and Leaderboard. Keep manual choices when scrolling back. Support reduced motion and short viewports.
- [x] Pass strict TypeScript, 40 unit checks, 43 local Chrome journeys and five preview checks.
- [x] Publish and match 18 routes and 23 files. Pass five live journeys, signed-out access checks and the Google redirect check.

## Keyboard redesign · 29 Dec 2026

- [x] Put three interactive keycaps on the homepage. Connect the schedule, journal, orange Community demo and FAQ with scroll transitions. Keep the demo local.
- [x] Use the same silver and orange accents throughout the account screens. Keep title motion brief, data stable and keyboard controls usable.
- [x] Check strict TypeScript, 40 unit tests, 40 local Chrome journeys and four production-preview journeys. Check full motion and reduced motion.
- [x] Publish the optimized build with a new social preview.
- [x] Match 18 production routes and 22 files. Confirm private reads are denied, check the Google redirect and pass four live browser journeys.

## Practice-first redesign · 28 Dec 2026

- [x] Record the design choices, request flow, prior release and verification steps before editing the app.
- [x] Share the URL field, problem list, review buttons, calendar, week chart and badge art between sample and signed-in views. Confirm that demo choices don't reach the database or browser storage.
- [x] Put reviews first on Today and keep search, progress and account controls familiar across phone and desktop. Retire the scenic backgrounds and timed scenes.
- [x] Check 40 unit tests, 38 fixture journeys, four preview journeys, the public release, 18 routes, 21 assets, signed-out restrictions, Google redirect and four live browser journeys.

## Signed-in page transitions and ratings · 28 Dec 2026

- [x] Connect the title marker, landscape covers, day count, calendar and shared problem rows. Check quick taps and reduced motion.
- [x] Keep Personal difficulty and Confidence on one line above their selects. Verify desktop option spacing, keyboard selection and narrow phone layouts.
- [x] Run the regression suite and compare the deployed routes and assets with the production build.

## Signed-in workspace · 28 Dec 2026

- [x] Give Today a numbered review queue and bring the homepage landscapes to the workspace. Verify desktop, tablet and phone layouts.
- [x] Move Log and common destinations into phone navigation. Check keyboard focus, menu contrast, collapse and mobile retry.
- [x] Add a streak dial and a daily breakdown in Insights. Check tap, swipe, arrow keys and reduced motion.
- [x] Update Calendar, Library, lists, badges, settings, setup and social screens. Check the owner and public profiles with sample accounts.
- [x] Publish on Cloudflare Pages. Compare the live files and verify private data restrictions and Google redirect.

## Interactive homepage · 28 Dec 2026

- [x] Draw the problem globe and orbiting titles. Verify dragging, pausing, keyboard control and vertical touch scrolling.
- [x] Connect the mountain, keyboard, review schedule, journal and city. Check short screens and reduced motion.
- [x] Keep Follow in place while the demo tiles move. Test profiles, follows and weekly rankings across phone and desktop layouts.
- [x] Refresh the link preview, publish and compare the live site to the build.

## Signed-in motion and social preview · 28 Dec 2026

- [x] Animate navigation, calendar and tab selection, dashboard updates, dialogs, profile symbols and badge changes. Test mobile menu focus and reduced motion.
- [x] Enable touch selection across the seven-day Insights chart. Check keyboard and touch input with local accounts and sample histories.
- [x] Connect the homepage profile, graph, streak, follow controls and weekly rankings in one interactive example. Check that these actions make no database requests.
- [x] Verify the production build and publish. Test the live community anchor after refresh, file integrity, private access restrictions and Google redirect.

## Homepage motion · 27 Dec 2026

- [x] Turn four keys into the review schedule and six problem rows into a calendar and weekly chart. Check forward and reverse scrolling at phone and desktop widths.
- [x] Add a private and shared list preview, an interactive dial with all twelve badges and a closing transition into the logo.
- [x] Set Collect, Revisit and Improve to 4.5 seconds each. Verify pause, replay, manual selection and reduced motion.
- [x] Publish the verified build and run the live browser, route, asset and signed-out access checks.

## Interface and policy refresh · 27 Dec 2026

- [x] Build a new homepage around the playable computer with mint and lilac keys, review interval cards, a compact header and reduced-motion support.
- [x] Replace all ten navigation icons, add a collapsible desktop sidebar and simplify phone filters. Check layouts from 320 to 1440 pixels.
- [x] Redesign the first journal view, practice queue, profiles and calendar. Verify daily counts on the interactive Insights chart.
- [x] Expand Terms, Privacy, Cookies and Copyright. Add Consent with guidance on changing each sharing choice.
- [x] Verify the production build, publish to Cloudflare Pages and check the deployed files, routes, access restrictions and sign-in redirect.

## Mobile and community follow-up · 27 Dec 2026

- [x] Use warm amber and ivory on black, with custom navigation icons and a miniature computer during loading.
- [x] Make privacy settings readable on narrow phones with short labels and an aligned switch on each row.
- [x] Make Two Sum playable on the homepage. Show the nine-second demo timer, pause control and additional explanations.
- [x] Require a username on new and previously skipped setups. Keep the display name optional and preserve the time zone.
- [x] Give Profile a dedicated page. Show connections, activity, privacy status and earned badges.
- [x] Separate Following, Activity and Discover. Prove that a follow survives a fresh session when there are no posts.
- [x] Present twelve milestones in four collections. Test enlarged previews, progress, swipe controls, keyboard dismissal and opt-in publication.

## Earlier redesign checklist · 27 Dec 2026

- [x] **1 · Visual system** · Black surfaces, electric blue controls, local Geist fonts, nonliving geometric artwork and reduced motion. Check phone and desktop layouts.
- [x] **2 · Homepage** · Lead with the recall problem, then show Collect, Revisit and Improve in one interactive example. Test both review outcomes.
- [x] **3 · Practice** · Put reviews first on Today. Separate Library and Calendar. Check activity, the N and / shortcuts and keyboard focus.
- [x] **4 · Accounts** · Check live username validation, private setup, optional display name, skipping, later edits and account deletion with a fresh session. Confirm cleanup of the disposable account.
- [x] **5 · Public profiles and scores** · Keep new visibility controls off. Check Global and Following, week navigation, long usernames and 26 Dec 2026 date formatting.
- [x] **6 · Badges** · Show eight [milestones](https://solvesideup.pages.dev/badges), progress, private awards and individual display controls. Verify the new rules against event history.
- [x] **7 · Release** · Publish the legal pages, social preview, recovery and unavailable-page states. Compare the deployed files, headers, public routes and access checks with the tested build.

## Release checklist · Dec 26–31, 2026

The original day numbers below are feature groups. The dates here drive the schedule. Budget 4–5 focused hours per day. Codex implements and tests each milestone, explains the design and leaves a demo for review. Keep sharing opt-in, visuals strictly nonliving and billing out of this release.

- [x] **Dec 26 · Days 5–6** · Reviews, retries, calendar, pause, resume, restart, archive, custom plans and the responsive tracker layout. Prove the June example and two-tab race.
- [x] **Dec 27 · Days 7–8** · Link suggestions, catalog importer, outage recovery and the personal demo. Check hosting access, redirects, sign-in and a narrow-screen preview early.
- [x] **Dec 28 · Day 9** · Profiles, visibility controls, ordered lists and direct public links. Inspect the signed-out response before and after unpublishing.
- [x] **Dec 29 · Days 10–11** · Following, paginated feed and opt-in weekly leaderboard. Test ties, backdating and visibility changes.
- [x] **Dec 30 · Days 12–13** · Streaks, the original four badges, recall and language insights, shared comparisons and cross-account regression tests. Finish the mobile and desktop visual pass.
- [x] **Dec 31 · Day 14** · Fix remaining issues, check keyboard and error states, deploy, verify direct URLs and recovery steps and run both demos. Record the live URL and final evidence before marking shipped.

The release was tested with local fixtures, SQL transactions that roll back and real browser sessions on Pages. The remaining learning tasks are personal explain-backs. Billing is still deferred.

Change `[ ]` to `[x]` as each check passes. Finish each day by recording one decision, the file you changed, the proof and the next step at the bottom. Resume at the first unfinished core task.

## Week 1 · Personal tracker

### Day 1 · A solve in memory · Phase 01

- [x] Review the 10-page plan and check local Node, npm and Git.
- [x] Decide the earliest allowed day. A solve cannot predate signup.
- [x] Write `canLogYesterday` and pass the five starting cases.
- [x] Use a real leap day in the sixth case and rerun all six checks.
- [x] Install React, Vite and TypeScript. Configure the npm scripts and run the six tests through npm.
- [x] Configure strict TypeScript and Vite. Render the SolveSideUp heading and tagline and pass the production build.
- [x] Control the URL and title inputs from state and verify the live preview.
- [x] Add Today / Yesterday and disable Yesterday for a new account.
- [x] Submit a valid entry with Mark solved or Enter. Keep the form filled on errors.
- [x] Log a May 31 solve on June 1. Verify it appears in Today. Log a June 1 solve and verify two library entries and one due review.
- [ ] Explain which component owns the draft, why one entry can appear in two views and what a refresh loses.

### Day 2 · Make the library useful · Phase 01

Follow the [Day 2 lesson and demo](DAY-02.md). Allow 4–5 hours with a review after the first block.

- [x] Model bookmarks and solves as distinct entry types. Write `isDue`, build and rerun the Day 1 demo.
- [x] 2A · Verify the narrow layout and Save for later. Confirm one To solve row, no date and no review.
- [x] 2B · Confirm the click reaches `App` with the right ID. Clicking the first, second and first bookmarks logged two distinct IDs and repeated the first ID.
- [x] 2B · Verify that `find` selects the correct bookmark even when two titles match. A missing ID returns `undefined`.
- [x] 2B · Solve that bookmark in place. Verify the same ID, exactly one library row and a review due tomorrow.
- [x] 3A · Add an optional heading. Keep the original title and link visible and verify the heading survives conversion.
- [x] 3B · Parse private tags. Check mixed case, duplicates, multiword tags and empty input.
- [x] 3B · Preview and save tags in both modes. Verify they survive conversion and appear in Today when due.
- [x] 3C.1 · Add personal difficulty. Verify Unknown by default, a rated bookmark after conversion and a rated solve in both views.
- [x] 3C.2 · Add confidence and optional language. Verify that blank language stays hidden and a bookmark keeps both details when solved.
- [x] 4A · Match a search query against the title, optional heading or private tags. Verify partial matches, mixed case, empty input and missing fields.
- [x] 4B · Connect Library search, distinguish an empty library from no matches and clear the query. Verify Today stays unchanged.
- [x] 4C.1 · Combine search and status. Solve a filtered bookmark, clear both controls and verify Today stays independent.
- [x] 4C.2 · Add personal difficulty and confidence. Check that All, Unknown and Unrated behave differently.
- [x] 4C.3 · Look up the platform and sample topics from a saved URL. Check both Codeforces paths and the LeetCode description page.
- [x] 4C.3 · List unfamiliar platforms by hostname, expand the sample topics and connect both dropdowns. Combine all filters and clear them without losing entries, IDs or dates.
- [x] 5A · [Install the testing tools](DAY-02.md#install-test-tools) and add `test:library` while keeping the Day 1 test script.
- [x] 5B · [Test the library rules](DAY-02.md#test-the-library-rules). Pass the first bookmark test, then all six cases including the due date boundary, tags and clearing filters.
- [x] 5C · [Test the React flow](DAY-02.md#test-the-react-flow). Verify bookmark conversion, filtering, independent Today results and Clear.
- [x] 5 · [Verify the results](DAY-02.md#verify-the-results). Pass nine date checks, eight Vitest checks and the build. Explain how conversion keeps one row and why Library filters leave Today unchanged.

### Day 3 · Sign in and protect a row · Phase 02

Follow the [Day 3 lesson](DAY-03.md). Allow about four hours plus breaks.

- [x] 1A · Create or select a dedicated Supabase project, install the SDK, configure the shared client and pass the [first checkpoint](DAY-03.md#first-checkpoint).
- [x] 1B · [Google OAuth settings](DAY-03.md#block-1b--google-oauth-settings). Confirm the provider is enabled and a sign-in request for the local app redirects to Google with the hosted Supabase callback.
- [x] 2A–2B · [Write AuthGate and AuthButton](DAY-03.md#2a--decide-which-screen-to-show). Handle loading, signed out, signed in, sign-out and errors.
- [x] 2C · [Mount AuthGate](DAY-03.md#2c--connect-the-root-and-style-the-account-controls), style the account controls and pass the build and existing tests.
- [x] 2D · [Sign in through Google](DAY-03.md#2d--verify-the-whole-flow), confirm the return to localhost and check the same account remains signed in after refresh.
- [x] 2D · Sign out with a bookmark and draft present, refresh and verify the tracker stays hidden.
- [x] 2D · Sign in with a different Google account and verify it starts with an empty library and draft.
- [x] 3A · [Create and preview a migration](DAY-03.md#3a--create-the-migration) for private settings. Review column grants, owner-only RLS and time-zone checks.
- [x] 3B · Apply the migration to the development project. Verify the migration history, table, grants and policies.
- [x] 3C–3D · Connect settings reads and writes to the authenticated account and derive the signup day from the Auth timestamp. Check the UTC and Kolkata example.
- [x] 3E · Connect the settings screen, remove the fixed app dates and pass both suites and the build.
- [x] 3F · Verify first save, an unsaved selection, editing, reloading and Yesterday as the owner.
- [x] 4 · Use two accounts and a signed-out browser client. Prove B cannot read or change A’s settings through the API. Explain why hiding a button is insufficient.

### Day 4 · Save exactly once · Phase 02

Follow the [Day 4 walkthrough](DAY-04.md) and [database checks](checks/practice.sql).

- [x] Sketch one shared problem and two private entries. Write migrations for problems, entries, events, plans and schedules. Apply ownership policies and uniqueness constraints.
- [x] Implement one transactional save function. Validate the day and URL on the backend. Reuse the request ID on retry. Show saving, saved and retry states while retaining failed input.
- [x] Trace an ID from submit through the RPC response, database and reload. Double-submit and retry. Verify one first solve and one schedule per entry, including when B independently saves the same problem. [Network panel instructions](DAY-04.md#reproduce-the-checks)

### Day 5 · Reviews due today · Phase 03

- [x] Test the 1, 3, 7, 14 day gaps. Advance from the actual review day, repeat the last gap and show each overdue item once with its lateness.
- [x] Write Need help with an optional retry date. Keep the stage, record the attempt and guard changes with a saved version. Rescheduling alone earns no credit.
- [x] Reproduce June 1 solve → June 2 success → June 5 need help → June 6 success → June 13 due. Submit the same stage in two tabs and prove it advances once.

### Day 6 · Calendar and control · Phase 03

- [x] Show credited attempts separately from current due dates. Pause, resume, restart and archive without erasing history.
- [x] Test month end, leap day, daylight saving and a time-zone change. Explain why travel cannot rewrite last week’s streak.
- [x] Edit positive integer gaps, preview dates and choose which entries adopt a new plan version, stage and date.

### Day 7 · Release the tracker · Phases 04 and 08

- [x] Recognize both Codeforces URL forms for 4/A. Suggest editable titles for readable slugs, recognize CodeChef codes and preserve meaningful unknown URL parameters. Allow manual titles immediately.
- [x] Deploy within free quotas, configure redirects, test hard refresh and keyboard controls on Pages, and simulate a failed save on a narrow screen.
- [x] Complete Google sign-in on the Pages domain and confirm the same account survives a hard refresh.
- [x] **Personal demo in isolated browser tests** · Log yesterday, find the review in Today, choose Need help, move the retry, reload and point to the attempt on the calendar. Repeat with an unfamiliar site and no metadata.

## Week 2 · Sharing and proof

### Day 8 · Metadata and catch-up · Phase 04

- [x] Protect personal edits when a suggested title arrives late. Test duplicate URLs, missing ratings and an unavailable catalog. Fix any incomplete personal demo first.
- [x] Write the separate TypeScript Codeforces catalog importer. Cache source, title, topics, rating and fetch time. Verify a failed refresh leaves existing data usable. Keep other sites on manual or slug-based input.

### Day 9 · Public lists · Phase 05

- [x] Add React Router routes, stable account IDs, unique handles, display names and up to three validated profile links. Enforce the cap on the backend.
- [x] Create ordered lists with titles, descriptions and a publish switch. Separate profile, list, activity and ranking visibility. Keep all sharing opt-in.
- [x] Inspect a visitor’s response. Verify private tags and confidence never arrive. Unpublish, reload the direct URL and verify access disappears. Explain why two lists still need one schedule.

### Day 10 · Following · Phase 05

- [x] Implement one-way follow and unfollow. Reject self-follows and duplicates. Keep private profiles out of discovery.
- [x] Show followed accounts’ shared solves and published lists newest first. Paginate and recheck visibility on each read.
- [x] Follow A as B, unpublish as A and verify B’s feed and the signed-out page both lose access while the owners retain their entries.

### Day 11 · Weekly board · Phase 06

- [x] Check matching TypeScript and SQL scoring rules. Use source Easy / Medium / Hard / Unrated points of 1 / 2 / 3 / 1. Treat unmapped ratings as unrated. Award once per account and canonical problem, with rule version.
- [x] Group credited local days Monday–Sunday. Switch the default week Monday at 00:00 UTC. Label scores self-reported. Opt in independently, paginate, share ranks on ties and order ties by username.
- [x] Test a 5–5 tie, Sunday logged Monday, duplicate URLs, a review, archive and re-add, a personal difficulty edit and opt-out. Explain which can change the board.

### Day 12 · Streaks and badges · Phase 07

- [x] Compute current and longest streaks from distinct credited days. Count completed due attempts including Need help. Keep yesterday’s streak alive through today.
- [x] Separate badge definitions from permanent awards. Write the 10-day badge and display switch. Replay nine days, three reviews on day ten and a missed day twice. Verify one award survives.
- [x] Add 100 days, 50 distinct solves and 20 catalog topics. Allow old events to qualify.

### Day 13 · Insights and regression tests · Phases 07 and 08

- [x] Use Playwright with isolated sessions for A, B and a visitor. Recheck retries, private writes, opt-out, unpublishing and public fields. Fix any leaks before release.
- [x] Show topic recall ratios with a five-review minimum for ranking, top languages with ties, and weekly comparisons only for shared metrics. Keep free-form tags private.

### Day 14 · Release and explain · Phase 08

- [x] Run type checks, tests and a production build. Apply migrations in order. Document backup restoration and backend downtime behavior. Check hosting quotas.
- [x] Check keyboard focus, error recovery, direct profile and list routes after reload on Pages using unavailable IDs.
- [x] Repeat the personal demo on Pages with temporary accounts and verify a published profile and list after refresh. New users start today, so move the reminder to today for the first attempt.
- [x] **Social demo** · Publish, follow from B, inspect as a visitor, check a score and show an earned badge. Unpublish and prove access is gone.
- [ ] **Your explain-back** · Walk through one request from click to SQL and back without notes. Explain why a review can earn streak credit without increasing weekly points.

## After the roadmap

- [ ] Revisit paid profile links, a five-list free allowance and a geometric animated badge with reduced-motion support. Decide what happens to existing lists on downgrade. Enforce any future limits on the backend after this roadmap is complete.

## Session log

| Day | Decision and reason                                                                     | File I changed                                                                                               | Evidence                                                                                                                                                                          | Next step                                           |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Compare valid local dates to prevent logging before signup                              | `src/domain/practiceDay.ts`, `checks/yesterday.mjs`                                                          | All six checks passed, including February 29 to March 1, 2024.                                                                                                                    | Set up Vite and render the first React component    |
| 1   | Check types before Vite bundles the app                                                 | `package.json`, `package-lock.json`                                                                          | Installed packages match the lockfile. All six npm tests passed and the date rule passed a standalone strict type check.                                                          | Create the configuration files and mount App        |
| 1   | Mount React once in `main.tsx` and define the UI in `App.tsx`                           | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `tsconfig.json`, `vite.config.ts`             | Six tests passed. The production build succeeded. The browser showed the heading and tagline with no console errors or warnings.                                                  | Build the solve form                                |
| 1   | Start both text fields with empty strings and derive the preview from them              | `src/LogSolveForm.tsx`, `src/App.tsx`                                                                        | Production build and six date tests passed. Browser verified live edits, clearing both fields and invalid URL detection.                                                          | Add the day selector and submit the first solve     |
| 1   | Base the first review on the selected practice day. Filter one library to render Today. | `src/LogSolveForm.tsx`, `src/App.tsx`, `src/domain/practiceDay.ts`, `src/styles.css`, `checks/yesterday.mjs` | Nine tests and production build passed. Verified signup eligibility with both dates and the two-solve demo, validation, keyboard controls and refresh in the browser.             | Explain the data flow and design the bookmark state |
| 2   | Keep a single library for saved links and solves                                        | —                                                                                                            | Day 1 baseline rechecked. Nine tests and production build passed.                                                                                                                 | Write the entry types and `isDue`                   |
| 2   | Narrow the entry by status before reading dates                                         | `src/domain/library.ts`, `src/App.tsx`, `src/LogSolveForm.tsx`                                               | Build and nine tests passed. Four separate checks covered a bookmark, overdue, due today and due tomorrow. Browser showed two solves and one due review.                          | Add Save for later                                  |
| 2   | Share title and URL validation. Only pass a practice date to the solve handler.         | `src/domain/library.ts`, `src/LogSolveForm.tsx`, `src/App.tsx`                                               | Build and nine date tests passed. Verified mode switching, Enter and click, invalid drafts and 360px layout in the browser. Two bookmarks and two solves produced one due review. | Convert a bookmark by ID with `map`                 |
| 2 | Preserve the bookmark ID with `...entry` and schedule from the practice day | `src/App.tsx` | Build and nine tests passed. Direct handler checks covered one row, an unchanged ID and position, same-title neighbors, repeat actions, missing IDs and year rollover. | Add a personal heading |
| 2 | Include the trimmed heading in the shared draft and keep the title as the link | `src/domain/library.ts`, `src/LogSolveForm.tsx`, `src/App.tsx` | Build and nine date tests passed. Browser checks covered preview, error recovery, reset, one converted row with its heading and yesterday's solves with blank and filled headings in both views. | Write and check `parseTags` |
| 2 | Trim and lowercase tags, drop empty strings, then deduplicate | `src/domain/library.ts` | Six direct parser checks passed, including trailing commas, blank input and multiword tags. Build and nine date tests passed. | Connect the private tags input and preview |
| 2 | Keep the raw tag input in state and derive the array for preview and saving | `src/domain/library.ts`, `src/LogSolveForm.tsx`, `src/App.tsx`, `src/styles.css` | Build, nine date tests and six parser checks passed. Browser checks covered trailing commas, mode changes, error recovery, reset, bookmark conversion, both views, blank tags and wrapping at 360px. | Add personal difficulty |
| 2 | Store platform difficulty on the catalog problem and personal difficulty on each owner's library entry | `README.md`, `DAY-02.md` | Agreed on ownership. The rating control is still to build. | Connect a personal difficulty dropdown |
| 2 | Derive personal difficulty from one list and reuse shared fields in both drafts | `src/domain/library.ts`, `src/LogSolveForm.tsx`, `src/App.tsx`, `src/styles.css` | Build and nine date tests passed. Browser verified all four ratings, preview, error recovery, reset, one converted Hard bookmark, an Easy solve in both views and an untouched Unknown solve. | Add confidence and optional language |
| 2 | Use Unrated as the confidence default and hide blank languages | `src/domain/library.ts`, `src/LogSolveForm.tsx`, `src/App.tsx` | Build and nine date tests passed. Browser verified previews, validation, reset, a converted High-confidence C++ bookmark, a Low-confidence solve with blank language in both views and an Unrated C# solve. | Write and check `matchesSearch` |
| 2 | Trim the search query and compare both sides in lowercase | `src/domain/library.ts` | All 16 direct search checks passed, including mixed case, partial tags, blank queries and missing headings. Build and nine date tests passed. | Connect Library search and clear controls |
| 2 | Store the query in App and derive Library and Today independently from all entries | `src/LibraryFilters.tsx`, `src/App.tsx`, `src/styles.css` | Build, 16 search checks and nine date tests passed. Browser verified live search, both empty states, restored rows and dates, and solving a filtered bookmark while Today stayed unchanged. | Combine search with status |
| 2 | Keep the query and status together and require both checks to pass | `src/domain/library.ts`, `src/App.tsx`, `src/LibraryFilters.tsx`, `src/styles.css` | Build, 15 combined filter cases, 16 search checks and nine date tests passed. Browser verified status-only clearing, combined filtering, conversion, restored dates, independent Today results and 360px layout. | Add personal difficulty and confidence filters |
| 2 | Share one typed dropdown across five controls and offer All only in the library filters | `src/SelectField.tsx`, `src/LibraryFilters.tsx`, `src/LogSolveForm.tsx`, `src/domain/library.ts`, `src/styles.css` | Build and nine date tests passed. A direct check covered 375 filter combinations on 32 sample entries. Browser verified rating defaults, combined search, empty results, Clear, independent Today, conversion and 360px layout. | Add platform and topic filters |
| 2 | Use a normalized catalog key while preserving the original URL | `src/domain/library.ts` | Ten metadata checks, the build and nine date tests passed. The proposed filter logic was checked separately in memory. | Type the expanded catalog and wire both dropdowns |
| 2 | Derive platforms from every saved URL and topics from the sample catalog | `src/domain/library.ts`, `src/App.tsx`, `src/LibraryFilters.tsx`, `src/SelectField.tsx` | Build, nine date tests, 12 URL cases, 13 distinct topics and 15 filter cases passed. Browser verified the three-entry demo, combined filters, private tag vs topic, independent Today and Clear. Checked unusual hostname labels separately. | Type Block 5A and the first bookmark test |
| 2 | Check library rules directly and verify form actions through the React UI. Keep the Day 1 suite separate. | [Scripts](package.json), [library rules](src/domain/library.test.ts), [React flows](src/App.test.tsx) | The first bookmark test caught a deliberately reversed expectation. After restoring it, all nine date tests, six library cases, two UI tests and the production build passed. | Day 3 · Trace Google sign-in and the Supabase session |
| 3 | Share one browser client with PKCE. Use Vite environment names and pin the SDK. | [Client](src/lib/supabase.ts), [example](.env.example), [dependencies](package.json), [TypeScript settings](tsconfig.json) | Vite loaded the client with an empty session. The project URL and publishable key matched the development project. Auth settings returned HTTP 200. All 17 tests and the build passed. | Configure Google OAuth in Block 1B |
| 3 | Use Google through hosted Supabase Auth and request the local Vite return URL | [Day 3 lesson](DAY-03.md#block-2--react-authentication-and-sessions) | Live Auth settings reported Google enabled. A PKCE request returned HTTP 302 to Google with the expected Supabase callback. The lesson's React example passed an in-memory check with simulated auth events. The real sign-in and return remain unverified. | Type Block 2 and verify sign-in, refresh, sign-out and account switching |
| 3 | Keep AuthButton at module scope and key the header and tracker together by account ID | [AuthGate](src/AuthGate.tsx), [main](src/main.tsx), [styles](src/styles.css) | Build and all 17 existing tests passed. Simulated session events retained the draft and button state on token refresh, cleared private state and stale errors on account change, and verified subscription cleanup. | Verify real sessions in Block 2D |
| 3 | Keep session persistence separate from in-memory entries | [Browser checks](DAY-03.md#2d--verify-the-whole-flow) | Google returned account A to localhost. After reload the same account was signed in and the demo bookmark was gone. Signing out with a second bookmark and a draft hid the tracker, which stayed hidden after reload. | Sign in with account B and check the empty form and library |
| 3 | Check account B in the same browser | [Day 3 verification](DAY-03.md#2d--verify-the-whole-flow) | B differed from A and had no rows, draft or search text. Filters were at their defaults and B remained signed in after reload. Read-only preflight confirmed two Auth accounts and no public tables or migrations. | Type and preview the Block 3A migration |
| 3 | Review private settings and practice dates | [Blocks 3A–3E](DAY-03.md#block-3--private-account-settings-and-rls) | Migration 20261223142728 matched the live table, grants and three policies. A post-apply dry run found no pending migrations. The same signup instant fell on May 31 in UTC and June 1 in Kolkata. Build and all 17 tests passed. | Check the owner flow in the browser |
| 3 | Verify account B's settings | [Block 3F](DAY-03.md#3f--verify-as-the-owner) | Saving the suggested Asia/Calcutta zone opened the tracker on Dec 26 with Yesterday enabled. Choosing Pacific/Kiritimati kept Dec 26 until Save, then Dec 27 survived reload. Restored Asia/Calcutta and reloaded. Postgres had one row for B. | Verify access to A's row through the API in Block 4 |
| 3 | Check ownership at the API | [Block 4](DAY-03.md#block-4--verify-privacy) | A's test row was present. B's unfiltered read returned B only and the update to A changed zero rows. A separate signed-out client received 401. A's zone stayed UTC. | Persist the private library |
| 4 | Keep the catalog shared and the library private | [Migration](supabase/migrations/20261226123729_persist_practice.sql), [SQL checks](checks/practice.sql) | Applied migration 20261226123729. Two owners shared one problem with independent entries, events and schedules. Invalid links, invalid days, cross-account access and changed request payloads were rejected. | Trace a real browser save and retry |
| 4 | Reconcile the form with a database receipt | [Day 4](DAY-04.md), [save hook](src/usePractice.ts) | The receipt matched the database and both views after reload. Concurrent requests and a retry left one event and schedule for B. Temporary test records were removed. Build, strict unused checks, 9 date tests, 17 Vitest checks and the transactional SQL suite passed. | Day 5 · Advance a review from the actual practice day |
| 5–6 | Store credited attempts separately from current reminders. Compare the saved version inside the write. | [Review engine](supabase/migrations/20261226130205_review_engine.sql), [review checks](checks/reviews.sql) | The June 1–13 example, stale second tab, calendar, plan changes, pause, archive, restore and score preservation passed. | Review the calendar and retry date |
| 7–8 | Treat catalog data as optional so a slow site cannot block saving. | [Importer](scripts/catalog.ts), [browser tests](e2e/journeys.pw.ts) | 11,637 Codeforces and 8 curated LeetCode records. Manual, late and failed lookups each passed the mobile retry and reload journey. | Confirm Google return on Pages |
| 9–11 | Use narrow public responses, per-feature visibility and one first-solve credit. | [Community](src/components/Community.tsx), [SQL checks](checks/community.sql) | Tested opt-in, owner-only ratings, three-link cap, follower feed, 5–5 tie, opt-out and revocation as a visitor. | Review the real sharing demo |
| 12–13 | Replay badge rules against history and use controlled topics for recall. | [Badges](checks/awards.sql), [insights](src/components/Insights.tsx) | Four hidden awards survived replay. Five-attempt ranking, language ties, 6 local browser tests and layouts from 320 to 1440 px passed. | Explain why one missed day preserves earned badges |
| 14 | Publish only the verified build on the free Pages project. | [Release guide](RELEASE.md), [live checks](checks/live.mjs), [deployed browser tests](e2e/deployed.pw.ts) | Deployment 85004fe9. Strict types, 9 date tests, 26 Vitest checks, 4 SQL transactions, 2 deployed browser tests and 8 anonymous access denials passed. The Google authorization endpoint returned the expected callback. | Complete live Google sign-in, refresh, demos and explain the flow |
| 14 | Verify the real callback independently of the test fixtures. | [AuthGate](src/AuthGate.tsx) | Google returned to the live site. The same account persisted in another tab and after a reload on Insights. Yesterday was disabled on signup day. | Inspect badges from the Practice menu |
| 14 | Show every badge goal and keep awards permanent and private by default. | [Gallery](src/components/Badges.tsx), [progress](src/domain/badges.ts), [live walkthrough](RELEASE.md) | Deployment 60af2864. Types, 9 date checks, 27 Vitest cases, 7 local browser journeys, 2 deployed browser tests, live asset and anonymous access checks passed. Two disposable users and a visitor confirmed a review after reload, four first-solve points, the 20-topic badge, visibility controls, feed and revocation. Cleanup confirmed zero demo records. | Explain one request without notes |
| 27 Dec | Separate practice, public sharing and account deletion. Use database checks for ownership and permanent awards. | [Redesign](RELEASE.md), [migration](supabase/migrations/20261226183000_midnight.sql), [tests](checks/midnight.sql) | Deployment ac03bee0. Strict types, 9 date checks, 29 Vitest cases, 12 local browser journeys, 5 SQL suites and 3 public browser journeys passed. Checked 16 routes and all 22 deployed files. A disposable account completed setup, re-login and self-deletion. Zero test accounts remained. | Review the homepage signed out and explain the signup race, one review and privacy switches. |
| 27 Dec | Separate follows from shared activity and require a username during setup. | [Profile](src/components/PersonalProfile.tsx), [network migration](supabase/migrations/20261227021500_network_and_collections.sql), [walkthrough](RELEASE.md) | Deployment 6ebb0b8e. 9 date tests, 30 Vitest checks, 15 local browser journeys including mobile badge swipes, 6 SQL suites and 4 live browser tests passed. Confirmed a follow persisted across sessions with an empty feed and removed both disposable accounts. Checked 17 routes and 22 files. | Explain why Following can show someone whose activity feed is empty. |
| 27 Dec | Distinguish local interactions from saved sharing preferences. | Key art (`KeyArt.tsx`, retired), [shell](src/components/Shell.tsx), [policies](src/components/Policies.tsx), [walkthrough](RELEASE.md#how-the-interface-works) | Deployment 886967ef. Strict types, 9 date checks, 30 Vitest cases, 18 local journeys and 4 live Chrome journeys passed. Verified 18 routes, 22 files and anonymous access restrictions. | Predict which older first solves appear when you switch on sharing. |
| 27 Dec | Compare time-driven playback with scroll-driven shapes. | [Homepage](src/components/Landing.tsx), journal (`JournalStory.tsx`, retired), [walkthrough](RELEASE.md#how-the-homepage-works) | Deployment 5e507ca8. Strict types, 9 date checks, 30 Vitest cases, 21 local journeys and 4 browser journeys on both the production preview and the live site passed. Verified 18 routes, 22 files and signed-out access restrictions. | Predict which homepage examples survive a refresh and explain why. |
| 28 Dec | Keep visual feedback in sync with the selected control and distinguish profile visibility from leaderboard participation. | [Selection marker](src/components/SelectionMarker.tsx), community demo (`SocialStory.tsx`, retired), [walkthrough](RELEASE.md#try-the-social-demo) | Deployment 38b2f873. Strict types, 9 date checks, 30 Vitest cases, 25 local Chrome journeys and 4 browser journeys each on preview and live passed. Verified 18 routes, 22 files and signed-out access restrictions. Signed-in tests used local fixtures. | Predict what a private profile shares after joining the leaderboard and why following someone changes the comparison. |
| 28 Dec | Keep the globe and example profiles local. Let the decorative tiles move independently of the controls. | Globe (`practiceOrbit.ts`, retired), city (`SocialStory.tsx`, retired), [walkthrough](RELEASE.md#how-the-homepage-works) | Deployment 38c77403. Strict types, 39 unit tests, 28 local browser journeys and 4 browser checks each on preview and live passed. Verified 18 routes, 23 assets, signed-out access restrictions and the Google redirect. Tested mobile layouts with Chrome emulation. | Explain why a demo follow disappears on reload and how a signed-in follow persists. |
| 28 Dec | Keep phone and desktop actions connected to the same React state. Derive daily results from existing history. | [Shell](src/components/Shell.tsx), [Insights](src/components/Insights.tsx), [walkthrough](RELEASE.md#inside-the-signed-in-journal) | Deployment 17baad44. Strict types, 39 unit tests, 29 local browser journeys and 4 checks each on preview and live passed. Verified 18 routes, 24 assets, anonymous access restrictions and Google redirect. Used local sample accounts and Chrome mobile emulation for signed-in checks. | Explain why three attempts on one day count once toward the streak. |
| 28 Dec | Keep route motion separate from navigation and preserve the system picker on touch screens. | [Page motion](src/components/RouteMotion.tsx), [form styles](src/styles.css), [walkthrough](RELEASE.md#motion-between-pages) | Deployment 67eaebea. Strict types, 39 unit tests, 32 local browser journeys and 4 checks each on preview and live passed. Verified 18 routes, 24 assets, private resource restrictions and Google redirect. Used local sample accounts and Chrome phone emulation. | Explain how the same day count can move into a new position without another request. |
| 28 Dec | Preserve past attempts when deleting a problem. Reuse private labels and avoid repeated list reads. | [Migration](supabase/migrations/20261228074500_library_tools.sql), [library checks](checks/library_tools.sql), [walkthrough](RELEASE.md#managing-a-private-library), [dialog motion](RELEASE.md#opening-and-closing-a-practice-form) | Deployment c2715a75. Strict types, 40 unit tests, 7 SQL rollback suites, 39 browser journeys and 4 checks each on preview and live passed. Verified 18 routes, 24 assets, signed-out restrictions and Google redirect. Used sample accounts and Chrome mobile emulation including a 100 px toolbar change. | Explain why deleting the last use of a tag removes it from search while the solve stays on the calendar. |
| 28 Dec | Teach the product through the same controls people use after sign-in. Limit the most prominent action to the current task. | [Recovery](REDESIGN.md), [practice demo](src/components/PracticeDemo.tsx), [shared rows](src/components/EntryList.tsx), [walkthrough](RELEASE.md#how-the-homepage-works) | Deployment 4e9e1be6. Strict types, 40 unit tests, 38 fixture journeys, four preview and four live journeys passed. Verified 18 routes, 21 assets, signed-out restrictions and Google redirect. | Compare both outcomes for Two Sum and trace the sample callback versus a signed-in save. |
| 29 Dec | Use the keyboard as a working example of logging and recall. Keep private sessions focused on the next review. | [Key controls](src/components/KeyMotion.tsx), [text reveal](src/components/Decode.tsx), [walkthrough](RELEASE.md#how-the-homepage-works) | Release eaf308e7 passed strict types, 40 unit checks, 40 local browser journeys, four preview and four live journeys. Confirmed 18 routes, 22 files, signed-out restrictions and Google redirect. | Predict what the orange key does before and after logging a sample problem. |
| 29 Dec | Connect the practice and social demos to native scrolling. Preserve manual choices and keep motion out of the signed-in workflow. | [Tour](src/components/Story.tsx), [motion](src/components/storyMotion.ts), [walkthrough](RELEASE.md#how-the-homepage-works) | Release 4d70916d passed strict types, 40 unit checks, 43 local browser journeys, five preview and five live journeys. Confirmed 18 routes, 23 files, signed-out restrictions and Google redirect. | Predict what happens to your sample privacy switch if you scroll past it and back. |
| 29 Dec | Use a single heat estimate in the landing demo and review queue. Edit a saved problem in place. | [Queue](src/components/QueueRow.tsx), [editing](supabase/migrations/20261229064247_edit_problem.sql), [walkthrough](RELEASE.md) | Release 72f63135 passed 42 unit checks, 40 local journeys, five preview and five production journeys. The database rollback test preserved review history. | Predict the heat after two full intervals, then check the curve. |
| 30 Dec | Publish the approved refinements and final social image. | [Curve](src/components/Heat.tsx), [review motion](src/components/useListMotion.ts), [preview](public/share.png) | Release 9dc13d56 passed five local release journeys and five production journeys. All 18 routes and 17 assets matched. | Check horizontal dragging and vertical scrolling on a physical phone. |
