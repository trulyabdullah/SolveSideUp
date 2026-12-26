# SolveSideUp · release walkthrough

[Open the app](https://solvesideup.pages.dev/) · [Roadmap](ROADMAP.md) · [Day 4 save trace](DAY-04.md)

## Give the short explanation

SolveSideUp helps you remember coding problems you solved elsewhere. React derives Today, Library and Calendar from the same private records. Supabase handles Google identity. Postgres checks ownership, saves history and advances the schedule together. Cloudflare Pages serves the built HTML, CSS, fonts and JavaScript. Sharing is optional and the server selects exactly what each visitor receives.

## Walk one review from a click to storage

1. **Enter.** [AuthGate](src/AuthGate.tsx) subscribes to sign-in and sign-out. The Google flow uses a one-time code and a verifier stored in the initiating browser. Supabase returns a session. [AccountTracker](src/AccountTracker.tsx) reads the verified signup time and your saved time zone. Switching accounts changes React's component key so previous private state is discarded.
2. **Log.** [LogSolveForm](src/LogSolveForm.tsx) accepts a URL, optional personal notes and a day. An unchanged retry reuses a request ID. Postgres identifies the caller from the session, checks the date and writes a first solve and schedule together. The first gap is one day. Yesterday is disabled on the signup day.
3. **Render.** [App](src/App.tsx) shows active, unpaused entries due on or before the account’s current day. Each entry appears once, including overdue work. The calendar has separate dots for recorded events and current reminders. The date stored on an event stays fixed when you travel.
4. **Review.** [ReviewTools](src/components/ReviewTools.tsx) previews the outcome. [usePractice](src/usePractice.ts) sends entry IDs, expected versions and the action through [changeReviews](src/lib/reviews.ts). The [database function](supabase/migrations/20261226130205_review_engine.sql) locks the rows, checks the owner, version and due date, writes the attempt and advances the schedule. The hook reloads the library and history. A stale tab must reload before trying again.
5. **Explain the dates.** Solve June 1. Review independently June 2 and add three days. Need help June 5 keeps that stage and retries June 6. Success June 6 adds seven days, so June 13 is due. The final fourteen-day gap repeats. Moving a reminder records no attempt. Custom plans create a new version for the selected entries only.

## Explain the design choices

- The green and amber calendar markers also have text and accessible labels. Keyboard users can open the native dialog and press Escape to return focus. The mobile layout stacks the queue and calendar. The mountain illustration, sunrise logo, typography and geometric UI icons are local assets.
- [Suggestions](src/domain/suggestion.ts) recognize Codeforces contest and problemset URLs, LeetCode slugs and CodeChef codes. Catalog lookup is optional. A typed title wins even when a slower reply arrives. Meaningful query strings and fragments stay part of unfamiliar URLs.
- [Lists](src/components/Community.tsx) store a position, an approved public title and a reference to an existing private entry. A problem on two lists has one schedule. Publishing reveals the handle, list details, approved titles and **complete URLs**. Check parameters for sensitive values. Private tags, confidence and personal headings stay out of public responses.
- [Community SQL](supabase/migrations/20261226131857_catalog_and_community.sql) checks current visibility on every read. Profile, first-solve activity, list publication, badge display and weekly rankings have separate switches. Turning off your public profile leaves explicitly published lists accessible. Unpublish a list to revoke its link. Anyone who already saw a page could have saved a copy.
- A weekly score uses each problem’s **first solve** and its stored local practice date. Source Easy, Medium and Hard give 1, 2 and 3. Missing or numeric ratings give 1. A Sunday solve logged Monday belongs to the earlier week. The default week changes at Monday 00:00 UTC. Ties share a rank. Reviews and edits to personal ratings earn no points.
- [Insights](src/components/Insights.tsx) counts independent reviews over all attempts by catalog topic, ranks after five attempts and shows language ties. Need help still counts toward a streak. Permanent milestones cover 10 and 100 consecutive days, 50 distinct solves and 20 catalog topics. Awards start hidden.

## Where to find badges

Open [Badges](https://solvesideup.pages.dev/badges) from the Practice menu or follow **View badges** in Insights. On mobile, open the menu at the top right. All four designs are visible from day one. The counters use your current streak, distinct solves including archived entries and unique catalog topics on solved problems. Saving a bookmark alone gives no credit.

[Badge progress](src/domain/badges.ts) is calculated for display. [Postgres](supabase/migrations/20261226131857_catalog_and_community.sql) awards each milestone permanently. That distinction explains why a 10-day badge remains earned after a streak resets. On the [Badges screen](src/components/Badges.tsx), the display checkbox updates immediately and reverts on a rejected request. Publishing a badge requires both **Show on public profile** and a published profile in Settings.

## Review it yourself

**Personal demo.** Open Today → Log problem. Use a problem you actually solved. On an account older than today, log Yesterday and choose Need help. Move the reminder from the row controls. Refresh, then point out the attempt and the new due date in Calendar. For a brand-new account, log Today and use Move reminder to bring the first review to today. Avoid inventing a past signup date.

**Social demo.** Use separate browser profiles. In A’s Settings save a unique handle, choose the desired sharing options and publish a list using safe links. Follow A in B’s Community → Discover. Visit the public link signed out. Compare a visible weekly score with the first solves. Show an earned badge from Badges if available. Unpublish the list as A and reload the public page and B’s feed. The private entry remains. Restore the desired privacy choices afterward.

**Prediction to check.** Two tabs both display schedule version 3. The first records Need help. What happens when the second submits Reviewed? The first transaction changes the version to 4. The second request carries 3, so the database rejects it before adding another event.

## Live verification · December 26

The published build `60af2864` passed Google session persistence and a separate two-account demo with temporary data. The demo moved a new account’s first reminder to today, recorded Need help and changed its retry date. A refresh kept the attempt on the calendar and the new due date in the library. Another account could neither read nor change the entry.

One Easy problem and three numeric-rated problems gave four points. Together they covered 20 catalog topics. The award started private and appeared on the profile only after display was enabled. A follower received the published list. After unpublishing, a visitor reloading the URL lost access and the list left the feed. Hiding the badge, making the profile private and leaving the leaderboard each removed the corresponding public information. Temporary data and accounts were removed. No exercise was logged on the owner’s account.

## Repeat the checks

Run from the repository root using Node with native TypeScript support and installed Chrome. The browser tests start their own local fixture server on port 5188 when needed.

| Command | Coverage |
| --- | --- |
| `npm.cmd test` | 9 local-date checks |
| `npm.cmd run test:library` | 27 domain, React, SDK and importer checks |
| `npm.cmd run test:e2e` | 7 local browser journeys with simulated account and API responses. No live identity or write. |
| `npm.cmd run build` | Strict TypeScript check followed by Vite. Only `dist` is published. |
| `npm.cmd run test:live` | Compare the deployed HTML, scripts, styles and headers to the current build. Check anonymous access and the Google authorization target. |
| `npm.cmd run test:deployed` | Read-only Chrome tests against the public site, including keyboard focus, cancelled sign-in, unavailable links and retry after a simulated error. |

The SQL checks exercise the real tables and functions. In a development database with the five timestamped migrations, execute each complete file as a separate transaction. [Practice](checks/practice.sql), [reviews](checks/reviews.sql), [community](checks/community.sql) and [awards](checks/awards.sql) create disposable identities and roll back. The community fixture assumes its two demo handles are unused and its five-point tie leads the week. Use a clean development database once people start using the site. Browser fixtures and database checks do not complete a live Google sign-in.

## Operate the release

- **Catalog.** `npm.cmd run catalog` fetches the [Codeforces problem set](https://codeforces.com/apiHelp/methods#problemset.problems) and prepares `tmp/catalog.sql`. Only after success, review the target and run `npx.cmd supabase db query --remote=jzvlobaoltydlpmqxntm --file tmp/catalog.sql --yes`. The import upserts facts in one transaction. The initial load held 11,637 Codeforces and 8 curated LeetCode records. A failed refresh leaves the previous catalog usable.
- **Deployment.** Verify the tests and build, then run `npx.cmd wrangler pages deploy dist --project-name solvesideup --branch main`. The first release used 15 static files plus the headers file, with a largest file below 500 kB. Check [Cloudflare’s limits](https://developers.cloudflare.com/pages/platform/limits/) before expanding the assets. Keep the root free of a custom 404 page for [direct React Router URLs](https://developers.cloudflare.com/pages/configuration/serving-pages/).
- **Authentication.** Supabase Site URL is `https://solvesideup.pages.dev/`. Allow that exact return URL and `http://localhost:5173/`. Google points at the project’s Supabase callback. A preview domain requires its own allowlisted return URL. Use only the project URL and publishable key in Vite. See [Google setup](DAY-03.md).
- **Outage.** A failed library read shows Retry. An unconfirmed save keeps the form and reuses its request ID while the same form remains mounted. Reload to reconcile an uncertain review. The browser has no offline write queue. A catalog outage alone still allows a manual title. For a broken frontend release, return to a previously verified Pages deployment if available. A frontend rollback leaves the database unchanged.

### Backup and restore

Use [Supabase’s backup guidance](https://supabase.com/docs/guides/platform/backups) and [CLI restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Keep regular encrypted exports outside Git and the public build. No live backup or destructive restore was performed in these checks.

1. On a trusted machine, set the source connection string privately. Export roles, schema and data with the CLI's role-only, schema and data-only modes. Include the private schema and preserve migration history separately. Record the Auth provider and redirect configuration securely. Treat exports as private account data.
2. Create an empty recovery project. Verify the destination identifier before importing. Use the documented `psql` sequence with stop-on-error, one transaction, roles then schema, and replica mode for the data copy. This avoids replaying scoring triggers. Restore the migration history and check extensions and permissions.
3. Reconfigure Google and its callback for the recovery project. Compare event, schedule, score and award counts. Test a real account, a signed-out request, a cross-account denial and a public link before switching any traffic. Retain the previous project until verification succeeds.
