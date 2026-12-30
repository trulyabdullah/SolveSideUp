# SolveSideUp · release walkthrough

[Open the app](https://solvesideup.pages.dev/) · [Roadmap](ROADMAP.md) · [Day 4 save trace](DAY-04.md)

## Thermal interface · 29 Dec 2026

[Release 72f63135](https://72f63135.solvesideup.pages.dev/) · [Recovery brief](REDESIGN.md)

The main question is “Which problem should I try again today?” Log a link from a coding site. Each review updates the next practice date. Today sorts due problems by a heat estimate, with the coldest first. Practice takes place on the original site and grading is self-reported.

## How the homepage works

1. Move your pointer across the illustrative seven-day curve, or focus it and press the arrow keys. Its [heat function](src/domain/heat.ts) is `100 × 0.5 ^ (elapsed days / interval days)`. The interval runs from the most recent practice day to the scheduled review day. A zero-length interval uses one day. Heat starts at 100, reaches 50 on the due date and falls to 25 after another interval. There’s no assessment of memory or additional database column.
2. [The practice demo](src/components/PracticeDemo.tsx) and Today render the same [queue row](src/components/QueueRow.tsx). Press **1** for Recalled or **2** for Needed help. The demo changes local state only. Try another outcome and compare the interval diagram. A custom link is parsed locally. No problem is sent to your account.
3. [The Friends illustration](src/components/Heat.tsx) samples the letters once per layout. Scroll progress moves the same dots from links into type and then into five ranking traces. Scrolling never picks a tab. Profile, Connections and Leaderboard are manual choices. Switch privacy, follow @vector and join the sample board. The demo has no access to the real network of accounts.
4. Reduced motion skips the introductory animation, scroll interpolation, grading wait and document transitions. The privacy preview keeps its own space. Updating the message does not remeasure or rebuild a pinned section.

## Signed-in controls

| Goal | Control |
| --- | --- |
| Log a solve or bookmark | **L** or **Log a solve**. Phones put Log in the middle of the bottom bar. |
| Find a problem | **/** opens Library search. Sort a column, or use the phone sort menu. Choose tags and languages in Library filters. |
| Review | Open the original problem. Grade it in Today with **1** or **2**. In a long queue, focus the intended row first. |
| Check progress | Stats shows streaks, activity, topic recall, solo and assisted reviews and languages. |
| Explore shared practice | Friends combines weekly rankings, activity, following and discovery. Sharing stays optional. |
| Find secondary pages | **Ctrl/⌘ K** opens Commands. Account includes Profile, Settings, Calendar, My lists, Badges, Leaderboard and account deletion. |

[Shell](src/components/Shell.tsx) keeps navigation and dialogs separate from the changing page. Google uses a full redirect. A tab-local flag plays a short introduction on return. [Transitions](src/components/transition.ts) give the active marker, edited problem and reordered rows a stable visual identity. Browsers without View Transitions update the same React state directly. [Log dialog motion](src/components/useDialogMotion.ts) tracks the opener. A successful save shrinks the panel toward today's activity cell when available.

## Managing a private library

**To try it**, log a problem with `JAVA, Java, c++` and `graph, Graph`. Open a second problem and type `gr`. Select the suggestion by tapping or pressing Down then Enter. In Library, combine the Tag and Language filters.

1. [LabelInput](src/components/LabelInput.tsx) suggests matches for the last name after a comma. [App](src/App.tsx) builds both menus from the current account’s entries, including archived ones. Each name gets trimmed, lowercased and deduplicated. No request goes out while typing a label. A new name becomes a suggestion when the entry saves.
2. [The migration](supabase/migrations/20261228074500_library_tools.sql) copies existing language values into arrays, normalizes both arrays on write and keeps the previous single-field response for open tabs. One problem can count toward several languages in Stats. Its solve still counts once on the calendar.
3. **Library → Edit** opens the title, URL, heading, private tags, languages and both ratings. **Schedule and more** contains reminder controls, archive and deletion. Archive is reversible. Delete drops the problem, reminders and list memberships. It unpublishes a list if the last problem disappears. The calendar keeps past dates and outcomes under *Deleted problem*. A receipt prevents a late retry from reviving the problem. Freshly logging the same link starts a new schedule. The unique score per account and problem prevents duplicate points.
4. **My lists** opens private lists directly from the title. Owners can edit and reorder them, change public titles or delete a whole list without deleting problems. [The signed-in cache](src/components/remote.tsx) reuses recent reads for 30 seconds, shares requests in progress and expires with the account session. Public links fetch fresh data. A save updates or invalidates cached results.
5. [Reviews](src/lib/reviews.ts) return the affected entries. [The practice hook](src/usePractice.ts) merges them by ID. Only recording an attempt needs a history refresh. The database returns the badges earned in that transaction, so [the celebration](src/components/BadgeBurst.tsx) runs once. Reduced motion keeps the announcement and skips flying particles.

**Prediction** · What happens to the tag filter if you delete the last problem tagged `graph`? The menu is derived from the remaining entries, so the tag disappears even though its old attempts are still on the calendar. Deleting the account also removes detached history.


## Trace a saved problem edit

[ReviewTools](src/components/ReviewTools.tsx) pre-fills the controls. [The client](src/lib/reviews.ts) passes the original fields and proposed values together to [edit_problem](supabase/migrations/20261229064247_edit_problem.sql). The database checks the current session, locks the owner's entry and compares the original fields. Another tab's newer edit wins. Correcting a URL updates the catalog reference and rejects a duplicate. The entry keeps its ID, practice history and reminder schedule. Saving returns the authoritative row so the library and filters update without a full reload.

## Walk one review from a click to storage

1. **Enter.** [AuthGate](src/AuthGate.tsx) subscribes to sign-in and sign-out. The Google flow uses a one-time code and a verifier stored in the initiating browser. Supabase returns a session. [AccountTracker](src/AccountTracker.tsx) reads the verified signup time and your saved time zone. Switching accounts changes React's component key so previous private state is discarded.
2. **Log.** [LogSolveForm](src/LogSolveForm.tsx) accepts a URL, optional personal notes and a day. An unchanged retry reuses a request ID. Postgres identifies the caller from the session, checks the date and writes a first solve and schedule together. The first gap is one day. Yesterday is disabled on the signup day.
3. **Render.** [App](src/App.tsx) shows active, unpaused entries due on or before the account’s current day. Each entry appears once, including overdue work. The calendar has separate dots for recorded events and current reminders. The date stored on an event stays fixed when you travel.
4. **Review.** The queue animates the chosen outcome. [usePractice](src/usePractice.ts) sends entry IDs, expected versions and the action through [changeReviews](src/lib/reviews.ts). The [database function](supabase/migrations/20261226130205_review_engine.sql) locks the rows, checks the owner, version and due date, writes the attempt and advances the schedule. The hook merges returned rows and refreshes history. A stale tab must reload before trying again.
5. **Explain the dates.** Solve June 1. Review independently June 2 and add three days. Needed help on June 5 keeps that stage and retries June 6. Success June 6 adds seven days, so June 13 is due. The final fourteen-day gap repeats. Moving a reminder records no attempt. Custom plans create a new version for the selected entries only.

- [Suggestions](src/domain/suggestion.ts) recognize Codeforces contest and problemset URLs, LeetCode slugs and CodeChef codes. Catalog lookup is optional. A typed title wins even when a slower reply arrives. Meaningful query strings and fragments stay part of unfamiliar URLs.
- [Lists](src/components/Community.tsx) store a position, an approved public title and a reference to an existing private entry. A problem on two lists has one schedule. If you edit a URL, every published list containing that problem will show the new URL. Publishing reveals the handle, list details, approved titles and **complete URLs**. Check parameters for sensitive values. Private tags, confidence and personal headings stay out of public responses.
- [Community SQL](supabase/migrations/20261226131857_catalog_and_community.sql) checks current visibility on every read. Profile, first-solve activity, list publication, badge display and weekly rankings have separate switches. Turning off your public profile leaves explicitly published lists accessible. Unpublish a list to revoke its link. Anyone who already saw a page could have saved a copy.
- A weekly score uses each problem’s **first solve** and its stored local practice date. Source Easy, Medium and Hard give 1, 2 and 3. Missing or numeric ratings give 1. A Sunday solve logged Monday belongs to the earlier week. The default week changes at Monday 00:00 UTC. Ties share a rank. Reviews and edits to personal ratings earn no points.
- [Insights](src/components/Insights.tsx) counts independent reviews over all attempts by catalog topic, ranks after five attempts and shows language ties. Need help still counts toward a streak. The original four milestones cover 10 and 100 consecutive days, 50 distinct solves and 20 catalog topics. Awards start hidden.

## Where to find badges

Open [Badges](https://solvesideup.pages.dev/badges) from Account or follow **View badges** in Stats. On mobile, open the menu at the top right. Four collections each have three milestones. Tap any of the twelve designs for a large preview, progress or an earned date. Use the arrows or swipe for adjacent badges. The counters use your current streak, distinct solves including archived entries and unique catalog topics on solved problems. Saving a bookmark alone gives no credit.

[Badge progress](src/domain/badges.ts) is calculated for display. [Postgres](supabase/migrations/20261226131857_catalog_and_community.sql) awards each milestone permanently. That distinction explains why a 10-day badge remains earned after a streak resets. On the [Badges screen](src/components/Badges.tsx), the display checkbox updates immediately and reverts on a rejected request. Publishing a badge requires both **Show on public profile** and a published profile in Settings.

| Badge | Permanent award condition |
| --- | --- |
| First Commit | Log a first solve. |
| Double Digits | Solve 10 distinct problems. |
| High Noon | Practise for 30 consecutive days. |
| In Sync | Complete 10 reviews independently. |
| Total Recall | Complete 50 reviews independently. |
| Recall | Complete a review independently. |
| Comeback | Choose Need help, then later complete an independent review of that same problem. |
| Cross-platform | Solve on three of LeetCode, Codeforces, CodeChef, AtCoder and HackerRank. |

## Explain the account flow

1. [Username checks](src/components/Identity.tsx) run on each edit. A valid handle waits 350 ms before querying availability to avoid a request on every keystroke. A late reply cannot mark a different handle available. Another signup could still take the name between the check and submission.
2. [Setup](src/AccountTracker.tsx) sends the profile and zone to [finish_setup](supabase/migrations/20261227021500_network_and_collections.sql). The database unique constraint resolves a race. Both writes succeed together or both roll back. The profile is created first. An extra insert policy on settings requires that username. A returning account with only a saved zone must finish setup. Its previous practice and privacy choices are preserved.
3. The private journal is separate from public data. Each public profile request checks publication first. Counts, activity and the follower totals are included only when enabled. The leaderboard’s Global tab uses all participants. Following filters that set to you and the accounts you follow before calculating rank. A private profile can opt in to ranking independently.
4. [Account deletion](src/components/Deletion.tsx) starts a ten-minute request in the database. A temporary marker in the tab brings the same account back after Google sign-in. The server requires a distinct session created after the request, for the same owner, plus the exact word DELETE. The server derives the account from the authenticated session. Removing that identity removes its dependent records. A fresh Google sign-in later starts a new account.

**Prediction to check.** Two people see Available for the same name and both press Continue. Which user gets the handle, and what happens to the second user’s time zone? The first successful transaction keeps it. The second rolls back both inserts and can retry with a different username.

## Trace a follow

[Profile](https://solvesideup.pages.dev/profile) brings together your own display name, username, visibility, badge previews, recent practice and both directions of your network. The public page at `/u/handle` remains a separate view.

1. In Friends → Discover, pressing Follow sends the target handle with the authenticated request. Postgres checks that the target is public and stores the pair once. React confirms the change after the request succeeds.
2. [Following and Followers](src/components/Community.tsx) call [my_network](supabase/migrations/20261227021500_network_and_collections.sql). It reads the current user from the session. There is no parameter for someone else's user ID. Connections see each other's usernames. A private profile hides its display name and profile link. Only counts can appear on a public profile.
3. Activity reads a separate feed of shared solves and public lists. A new connection with no shared activity still appears in Following. Unfollowing removes the connection from both lists. These cases are covered by [the network tests](checks/network.sql).

**Prediction to check.** Someone you follow unpublishes their profile but keeps a published list. What remains visible? Their username remains in your private Following list with an Unfollow button. The profile URL becomes unavailable. The independently published list keeps its link.

## Public information

[Terms](https://solvesideup.pages.dev/terms), [Privacy](https://solvesideup.pages.dev/privacy), [Cookies](https://solvesideup.pages.dev/cookies), [Consent](https://solvesideup.pages.dev/consent) and [Copyright](https://solvesideup.pages.dev/copyright) share [one layout](src/components/Policies.tsx). They use SolveSideUp as the operator name, India as the operating country and the supplied contact address. Review the operator identity, age policy, provider retention and complaint handling with a qualified adviser. Review materials include [India's Digital Personal Data Protection Act](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf), [the commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) and [Google's user data policy](https://developers.google.com/terms/api-services-user-data-policy). Revisit the wording before introducing analytics, billing or any new use of personal data.


**Prediction to check.** If you turn on sharing for first solves today, could followers see a solve from yesterday? Yes. The [feed query](supabase/migrations/20261226131857_catalog_and_community.sql) checks the current sharing flag and unarchived entries when someone loads Activity. It has no cutoff at the moment you flipped the switch.

## Review it yourself

**Personal demo.** Open Today → Log a solve. Use a problem you actually solved. On an account older than today, log Yesterday and choose Need help. Open Library and choose **Edit → Schedule and more → Move reminder**. Refresh, then point out the attempt and the new due date in Calendar. For a brand-new account, log Today and use Move reminder to bring the first review to today. Avoid inventing a past signup date.

**Social demo.** Use separate browser profiles. In A’s Settings save a unique handle, choose the desired sharing options and publish a list using safe links. Follow A in B’s Friends → Discover. Visit the public link signed out. Compare a visible weekly score with the first solves. Show an earned badge from Badges if available. Unpublish the list as A and reload the public page and B’s feed. The private entry remains. Restore the desired privacy choices afterward.

**Prediction to check.** Two tabs both display schedule version 3. The first records Need help. What happens when the second submits Reviewed? The first transaction changes the version to 4. The second request carries 3, so the database rejects it before adding another event.

## Mobile and community release · 27 Dec 2026

Deployment `6ebb0b8e` introduced the required username, personal profile, network lists, new visual theme and twelve-badge collection. The production database accepted the migration after all six SQL suites passed in rollback transactions. They passed again after deployment.

Two temporary accounts reproduced the important edge case. B followed A twice, then used a fresh session to read Following. The result contained A once and the activity feed was empty. A saw B's username without the private display name. Unpublishing A preserved the connection, and unfollowing subsequently cleared both lists. Both temporary accounts were removed and the cleanup check found zero remaining test identities. No existing account was made to follow anyone.

## Earlier live verification · 27 Dec 2026

[Deployment ac03bee0](https://solvesideup.pages.dev/) passed the signed-out browser journeys, including the interactive demo, policies, navigation by keyboard, cancelled sign-in, unavailable URLs and retry. The live HTML and security headers matched on 16 routes. The HTML, 19 bundled files, favicon and social preview matched the local build. Anonymous reads were denied on eight private resources.

One temporary private account exercised the deployed database through the Supabase client. Setup, saving a solve, a private First Commit award and reading the library in a second session succeeded. The original session could not delete the account. The new session rejected lowercase confirmation and accepted the exact word DELETE. Cleanup was confirmed independently. The five database test suites also passed in transactions that rolled back.

This release checked the Google authorization redirect and callback address. The disposable account used two test sign-ins to exercise the database checks. The last complete manual Google sign-in was on the prior release. No real user's account was deleted.

## Earlier live verification · 26 Dec 2026

The published build `60af2864` passed Google session persistence and a separate two-account demo with temporary data. The demo moved a new account’s first reminder to today, recorded Need help and changed its retry date. A refresh kept the attempt on the calendar and the new due date in the library. Another account could neither read nor change the entry.

One Easy problem and three numeric-rated problems gave four points. Together they covered 20 catalog topics. The award started private and appeared on the profile only after display was enabled. A follower received the published list. After unpublishing, a visitor reloading the URL lost access and the list left the feed. Hiding the badge, making the profile private and leaving the leaderboard each removed the corresponding public information. Temporary data and accounts were removed. No exercise was logged on the owner’s account.

## Repeat the checks

Run from the repository root using Node with native TypeScript support and installed Chrome. The browser tests start their own local fixture server on port 5188 when needed.

| Command | Coverage |
| --- | --- |
| `npm.cmd test` | 9 local-date checks |
| `npm.cmd run test:library` | 33 domain, React, SDK and importer checks |
| `npm.cmd run test:e2e` | 40 local browser journeys with simulated account and API responses, including heat calculations, mobile profile stability, direct editing, practice scheduling, route transitions, social previews, touch input, reduced motion, keyboard access, mobile filters and sharing choices. |
| `npm.cmd run build` | Strict TypeScript check followed by Vite. Only `dist` is published. |
| `npm.cmd run test:live` | Compare the deployed HTML, scripts, styles and headers to the current build. Check anonymous access and the Google authorization target. |
| `npm.cmd run test:deployed` | Five read-only Chrome journeys against the public site, including the mobile scroll sequence, keyboard focus, cancelled sign-in, unavailable links, retry after a simulated error, the practice and community demos, legal pages, unknown URLs and signed-out Profile access. Set `RELEASE_PREVIEW=yes` only for a local rehearsal against the production build on port 4190. |

The SQL checks exercise the real tables and functions. In a development database with the nine timestamped migrations, execute each complete file as a separate transaction. [Practice](checks/practice.sql), [reviews](checks/reviews.sql), [community](checks/community.sql), [awards](checks/awards.sql), [setup and deletion](checks/midnight.sql), [network](checks/network.sql), [library tools](checks/library_tools.sql) and [saved problem editing](checks/edit_problem.sql) create disposable identities and roll back. The community fixture assumes its two demo handles are unused and its five-point tie leads the week. Use a clean development database once people start using the site. Browser fixtures and database checks do not complete a live Google sign-in.

## Operate the release

- **Catalog.** `npm.cmd run catalog` fetches the [Codeforces problem set](https://codeforces.com/apiHelp/methods#problemset.problems) and prepares `tmp/catalog.sql`. Only after success, review the target and run `npx.cmd supabase db query --remote=jzvlobaoltydlpmqxntm --file tmp/catalog.sql --yes`. The import upserts facts in one transaction. The initial load held 11,637 Codeforces and 8 curated LeetCode records. A failed refresh leaves the previous catalog usable.
- **Deployment.** Verify the tests and build, then run `npx.cmd wrangler pages deploy dist --project-name solvesideup --branch main`. The social preview is a 1200 × 630 screenshot of the homepage artwork. To regenerate it before building, set the UPDATE_SOCIAL environment variable for the local homepage browser test. Check [Cloudflare’s limits](https://developers.cloudflare.com/pages/platform/limits/) before expanding the assets. Keep the root free of a custom 404 page for [direct React Router URLs](https://developers.cloudflare.com/pages/configuration/serving-pages/).
- **Authentication.** Supabase Site URL is `https://solvesideup.pages.dev/`. Allow that exact return URL and `http://localhost:5173/`. Google points at the project’s Supabase callback. A preview domain requires its own allowlisted return URL. Use only the project URL and publishable key in Vite. See [Google setup](DAY-03.md).
- **Outage.** A failed library read shows Retry. An unconfirmed save keeps the form and reuses its request ID while the same form remains mounted. Reload to reconcile an uncertain review. The browser has no offline write queue. A catalog outage alone still allows a manual title. For a broken frontend release, return to a previously verified Pages deployment if available. A frontend rollback leaves the database unchanged.

### Backup and restore

Use [Supabase’s backup guidance](https://supabase.com/docs/guides/platform/backups) and [CLI restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Keep regular encrypted exports outside Git and the public build. No live backup or destructive restore was performed in these checks.

1. On a trusted machine, set the source connection string privately. Export roles, schema and data with the CLI's role-only, schema and data-only modes. Include the private schema and preserve migration history separately. Record the Auth provider and redirect configuration securely. Treat exports as private account data.
2. Create an empty recovery project. Verify the destination identifier before importing. Use the documented `psql` sequence with stop-on-error, one transaction, roles then schema, and replica mode for the data copy. This avoids replaying scoring triggers. Restore the migration history and check extensions and permissions.
3. Reconfigure Google and its callback for the recovery project. Compare event, schedule, score and award counts. Test a real account, a signed-out request, a cross-account denial and a public link before switching any traffic. Retain the previous project until verification succeeds.
