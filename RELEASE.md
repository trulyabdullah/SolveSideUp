# SolveSideUp · release walkthrough

[Open the app](https://solvesideup.pages.dev/) · [Roadmap](ROADMAP.md) · [Day 4 save trace](DAY-04.md)

## Dusty Rose and scroll-driven demos · 29 Dec 2026

[Live site](https://solvesideup.pages.dev/) · [Deployment 4d70916d](https://4d70916d.solvesideup.pages.dev/) · [Recovery notes](REDESIGN.md)

The opening screen offers one experiment. Try Two Sum, choose a review outcome and inspect the new date. Once signed in, Today puts due reviews before totals. With an empty journal, the first action is adding a problem. Library gives search the most space. Insights leads with the interactive week. On wide screens it sits alongside the streak dial. Profile brings together connections, recent activity, visibility and earned badges.

The build passed TypeScript, 40 unit checks, 43 local browser journeys and five checks each on preview and production. All 18 live routes and 23 files matched the build. Signed-out access restrictions and the Google redirect also passed. Signed-in flows used simulated accounts and Chrome mobile emulation. No database migration was needed.

## Managing a private library

**To try it**, log a problem with `JAVA, Java, c++` and `graph, Graph`. Open a second problem and type `gr`. Select the suggestion by tapping or pressing Down then Enter. Use **Search by tag** in the sidebar, then choose a language in Library to narrow the results.

1. [LabelInput](src/components/LabelInput.tsx) suggests matches for the last name after a comma. [App](src/App.tsx) builds both menus from the current account’s entries, including archived ones. Each name gets trimmed, lowercased and deduplicated. No request goes out while typing a label. A new name becomes a suggestion when the entry saves.
2. [The migration](supabase/migrations/20261228074500_library_tools.sql) copies existing language values into arrays, normalizes both arrays on write and keeps the previous single-field response for open tabs. One problem can count toward several languages in Insights. Its solve still counts once on the calendar.
3. **Library → Manage → Action** lets you change ratings, edit tags and languages, archive or delete. Archive is reversible. Delete drops the problem, reminders and list memberships. It unpublishes a list if the last problem disappears. The calendar keeps past dates and outcomes under *Deleted problem*. A receipt prevents a late retry from reviving the problem. Freshly logging the same link starts a new schedule. The unique score per account and problem prevents duplicate points.
4. **My lists** opens private lists directly from the title. Owners can edit and reorder them, change public titles or delete a whole list without deleting problems. [The signed-in cache](src/components/remote.tsx) reuses recent reads for 30 seconds, shares requests in progress and expires with the account session. Public links fetch fresh data. A save updates or invalidates cached results.
5. [Reviews](src/lib/reviews.ts) return the affected entries. [The practice hook](src/usePractice.ts) merges them by ID. Only recording an attempt needs a history refresh. The database returns the badges earned in that transaction, so [the celebration](src/components/BadgeBurst.tsx) runs once. Reduced motion keeps the announcement and skips flying particles.

**Prediction** · What happens to the tag menu if you delete the last problem tagged `graph`? The menu is derived from the remaining entries, so the tag disappears even though its old attempts are still on the calendar. Deleting the account also removes detached history.

## Opening and closing a practice form

[Dialog motion](src/components/useDialogMotion.ts) measures the actual opener and dialog. It moves a crop around the form while keeping the letters at their natural size. A quick Escape reverses the active movement. After saving a review, the original button may already have left Today. Focus then returns to the queue. With reduced motion the native dialog opens immediately.

On phones the Log shortcut stays above the safe area at the bottom of the screen. Once a form opens, the dialog owns focus. Closing it restores focus to the button you used whenever it still exists.

## Motion between pages

Try going from Today to Insights and back, then from Today to Calendar. The streak number settles into the dial. The small dot next to today's date expands toward the matching calendar cell. When you switch between Today and Library, the problem IDs determine which rows move together.

[RouteMotion](src/components/RouteMotion.tsx) measures the old positions in React's `getSnapshotBeforeUpdate` and the new ones in `componentDidUpdate`. Subtracting the coordinates gives the distance to travel. For example, if a number moves from 100px to 140px, it starts 40px left of its destination and animates to a zero offset. The temporary marks are separate from the interactive controls.

**Predict what happens if you tap another link halfway through.** The new route takes over immediately. React cancels the previous animations and removes the temporary artwork. That layer ignores taps and screen readers. The transition adds no requests and does not alter stored data. Motion takes up to 285ms on phones and 370ms on larger screens. Reduced motion skips it.

The [form styles](src/styles.css) reserve inline labels for radio buttons and checkboxes. Difficulty and Confidence sit above the native selects and stack on narrow phones. Desktop browsers with customizable select support get taller option rows. Touch users keep their system picker.

## Inside the signed-in journal

**Try it.** Open Today, then Insights. Select a day with activity by tapping a bar, dragging across the chart or focusing a bar and pressing the arrow keys. Compare the breakdown with that date in Calendar.

**Where the numbers come from.** The signed-in account loads its entries and practice history through [usePractice](src/usePractice.ts). [Today](src/App.tsx) checks the entries for reviews that are due. [Insights](src/components/Insights.tsx) counts attempts by practice date. Its ring compares your current streak with your longest one. A zero best leaves the ring empty. Selecting a bar changes a React state value and filters the loaded rows. You can confirm that in the Network panel by switching between two dates.

**One action, two layouts.** [Shell](src/components/Shell.tsx) watches the viewport with `matchMedia`. On phones up to 740 pixels wide, Log moves into the bottom navigation. The header and phone layouts both receive the same callback from App. Opening the dialog changes local UI state. Submitting a solve sends the authenticated save request. This keeps validation, retry behavior and stored data consistent across screen sizes.

**Who can see what.** The [owner view](src/components/PersonalProfile.tsx) shows personal totals, badges, connections and recent activity. The [public route](src/components/Community.tsx) uses the public response and its visibility checks. Both share a small geometric mark derived from the handle. Opening a profile leaves the relationship unchanged. Follow sends a request and refreshes the relationship after it succeeds.

**Prediction.** If you log two first solves and one review with help on the same practice day, how many attempts, new solves and active days will you see? The chart counts three attempts and two new solves. The streak counts one active date. The assisted review contributes to the topic's review total and earns no independent recall credit.

<details>
<summary>Earlier observatory illustration and generation prompt, retired 28 Dec</summary>

The earlier release used a landscape for Today and setup. This prompt is retained for context. The current build uses neither the scene nor its background animation.

> Create an original ultra-wide cinematic panoramic digital matte painting, very wide 3:1 landscape image intended to be cropped to 4:1 across its center. Edge to edge environment illustration, no UI, no typography. An extremely striking empty sci-fi observatory on a high crag of black volcanic rocks overlooking a glowing sea of mint turquoise clouds in a remote desolate alien alpine mountain range. The only main subject, located 73% of the way across the image, is a single iconic massive white industrial futuristic parabolic radio telescope dish tilted upward to the left on an angular gimbal, with a slender truss antenna. Small cyan indicator lights on the machinery, a few low black angular service buildings. Beautiful silver foil panels on the back of the dish reflecting luminous mint light. Distant angular layers of lavender jagged mountain ridges with snow and teal glints in receding haze, bright ivory horizon light behind the observatory. A huge pale mint-white distant crescent planet arcs above and behind it extending off the top, against a starry deep dark petrol teal sky. The left 40 percent of the picture is a distant dark mountain slope and dark sky, calm unobtrusive shadow tones for adding text later. Composition with horizon at mid-height, entire dish visible in the middle 55 percent of height. Foreground rocky outcroppings at bottom framing the valley in black. Art direction of a high budget theatrical hand painted Japanese sci-fi animation background with graphic ink shapes, cinematic light, atmospheric depth, exquisite gouache brushwork, majestic scale. Color palette nearly black, lavender-purple, mint, teal and snowy ivory. Strictly no living things whatsoever, no human figures or human silhouettes, no eyes or faces, no creatures, birds, animals, insects, trees, plants, vegetation or grass. No vehicles, no writing or labels, no watermark, no framing or border. Only bare rocks, clouds, light, sky and machinery.

</details>

## Give the short explanation

SolveSideUp helps you remember coding problems you solved elsewhere. React derives Today, Library and Calendar from the same private records. Supabase handles Google identity. Postgres checks ownership, saves history and advances the schedule together. Cloudflare Pages serves the built HTML, CSS, fonts and JavaScript. Sharing is optional and the server selects exactly what each visitor receives.

## Walk one review from a click to storage

1. **Enter.** [AuthGate](src/AuthGate.tsx) subscribes to sign-in and sign-out. The Google flow uses a one-time code and a verifier stored in the initiating browser. Supabase returns a session. [AccountTracker](src/AccountTracker.tsx) reads the verified signup time and your saved time zone. Switching accounts changes React's component key so previous private state is discarded.
2. **Log.** [LogSolveForm](src/LogSolveForm.tsx) accepts a URL, optional personal notes and a day. An unchanged retry reuses a request ID. Postgres identifies the caller from the session, checks the date and writes a first solve and schedule together. The first gap is one day. Yesterday is disabled on the signup day.
3. **Render.** [App](src/App.tsx) shows active, unpaused entries due on or before the account’s current day. Each entry appears once, including overdue work. The calendar has separate dots for recorded events and current reminders. The date stored on an event stays fixed when you travel.
4. **Review.** [ReviewTools](src/components/ReviewTools.tsx) previews the outcome. [usePractice](src/usePractice.ts) sends entry IDs, expected versions and the action through [changeReviews](src/lib/reviews.ts). The [database function](supabase/migrations/20261226130205_review_engine.sql) locks the rows, checks the owner, version and due date, writes the attempt and advances the schedule. The hook reloads the library and history. A stale tab must reload before trying again.
5. **Explain the dates.** Solve June 1. Review independently June 2 and add three days. Need help June 5 keeps that stage and retries June 6. Success June 6 adds seven days, so June 13 is due. The final fourteen-day gap repeats. Moving a reminder records no attempt. Custom plans create a new version for the selected entries only.

## How the homepage works

The three [keyboard controls](src/components/KeyMotion.tsx) have real jobs. The code key focuses the URL field, the braces jump to the journal, and Enter submits the same form as **Try Two Sum**. HTML connects the Enter button to the form by its ID, even though they sit in different parts of the layout. Once the example is active, the code key returns focus to the review and Enter shows the schedule.

**Predict what happens if you tap the rose Enter key twice.** The first tap changes local React state. React renders a schedule button in place of the submit button. The second tap scrolls to the intervals. Neither action writes a row to your account.

[Decode](src/components/Decode.tsx) leaves the text in the document and measures each letter. A short-lived overlay swaps symbols for letters without moving adjacent words. Screen readers get the original text. Public headings resolve in about half a second. Inside the journal the title takes about a fifth of a second, and names and problem titles stay still.

[Story](src/components/Story.tsx) measures each demo below the header. When the whole demo fits, CSS holds it in place while you scroll. [The motion module](src/components/storyMotion.ts) loads GSAP and ScrollTrigger on demand. Scroll position selects a moment on a reversible timeline. React selects the active panel and marks the other panels inert so keyboard navigation stays in the visible demo. Tabs jump to the corresponding point. Short windows and reduced motion keep ordinary buttons.

In **Practice history**, follow a library row into the calendar. Seven dates become the matching bars in Insights. The streak ring lands on the selected badge. The rose Enter key then opens **Practice together**. Watch a profile turn into connections and the follow controls stretch into ranking bars. The bars lead back to black at the FAQ.

Try switching the sample profile to private after the preview first makes it public. Scroll back and forward. The preview only supplies a default until you choose for yourself. Your choice stays in React until the page reloads. The demo never sends a follow, joins a real leaderboard or changes your account.

Open the [homepage](https://solvesideup.pages.dev/) signed out. Choose **Try Two Sum** or paste a problem URL. The example jumps to the first scheduled review. Choose **Reviewed**, check the date in Library, then choose **Try another outcome** and **Need help**. Inspect the selected day under Insights.

1. [ProblemUrl](src/components/ProblemUrl.tsx) renders the same URL input in the demo and the real logging form. It parses the address locally. Typing or trying the link doesn't fetch that website. The title comes from the URL or hostname.
2. [PracticeDemo](src/components/PracticeDemo.tsx) holds the example problem and your answer in React state. It derives the library row, practice events, calendar and graph from them. Changing the answer recomputes those views. It does not append a second review.
3. [EntryList](src/components/EntryList.tsx) displays the same problem rows and review buttons in both contexts. In the demo the callback updates local state. In the app the callback opens the review form. Confirming that form sends an authenticated request. [ReviewPath](src/components/ReviewPath.tsx) also appears on an empty Today screen.
4. [The scheduling function](src/domain/review.ts) advances the stage after an independent review. If you need help it keeps your stage and offers another attempt tomorrow. The date labels are the exact gaps. The arcs show their order.

**Predict the result.** You log a solve on 28 Dec and review it on 29 Dec. Which date does each button suggest? Reviewed moves you forward three days to 01 Jan. Need help keeps you at the first stage and suggests 30 Dec. Reloading the demo clears the sample choices. Signing in opens your own journal with no sample entries.

## Try the social demo

Open [Community](https://solvesideup.pages.dev/#community) signed out. All three views share the same [local sample state](src/components/PracticeDemo.tsx).

1. Toggle the example profile for @bytefold between private and public. Stats have their own sharing permissions.
2. In Connections, follow @vector. Check Following, then return to Profile to see the count change.
3. In Leaderboard, select Following and join. The example score appears below @vector. Leaving removes it again. This works independently of the profile setting.

The interactive demo uses no account data. A real follow or change to a privacy setting requires an authenticated request.

## Why the signed-in controls move

The sidebar, calendar, tabs and weekly chart share a [selection marker](src/components/SelectionMarker.tsx). The route or local React state determines the active control. The marker reads its position and size before paint. A ResizeObserver measures again when the layout changes, including when follower counts arrive. [CSS](src/workspace.css) moves only the highlight. The selected date, focus and database writes never wait for the animation.

Try dragging across the last seven days on Insights. Pointer capture keeps the drag on the chart, and the browser still handles vertical scrolling. In the mobile menu, the workspace is temporarily inert. Escape closes the menu and restores focus to its toggle. Reduced motion keeps these interactions available with immediate state changes.

## Explain the design choices

- Black, thin dividers, Geist text and monospaced dates keep both layouts recognizable. Silver marks the main action. Orange connects the Enter key to the active navigation item and selected dates. The review queue leads Today, search leads Library and the seven-day breakdown leads Insights. The Log shortcut remains available without competing with a due review.
- An empty Today page explains the default review intervals and offers to log your first problem. Once the journal has entries, Today shows totals and the review queue. The same entries feed Library and Calendar, so filters never change the queue. Press **N** to log a problem, **/** to search the library and **Escape** to dismiss a dialog. Use arrow keys on the activity grid. Dates go through [formatDay](src/domain/dates.ts) for display. Keeping calendar days as strings avoids accidentally shifting a day when converting midnight to another time zone. The editable date control uses your browser’s native picker.
- [Suggestions](src/domain/suggestion.ts) recognize Codeforces contest and problemset URLs, LeetCode slugs and CodeChef codes. Catalog lookup is optional. A typed title wins even when a slower reply arrives. Meaningful query strings and fragments stay part of unfamiliar URLs.
- [Lists](src/components/Community.tsx) store a position, an approved public title and a reference to an existing private entry. A problem on two lists has one schedule. Publishing reveals the handle, list details, approved titles and **complete URLs**. Check parameters for sensitive values. Private tags, confidence and personal headings stay out of public responses.
- [Community SQL](supabase/migrations/20261226131857_catalog_and_community.sql) checks current visibility on every read. Profile, first-solve activity, list publication, badge display and weekly rankings have separate switches. Turning off your public profile leaves explicitly published lists accessible. Unpublish a list to revoke its link. Anyone who already saw a page could have saved a copy.
- A weekly score uses each problem’s **first solve** and its stored local practice date. Source Easy, Medium and Hard give 1, 2 and 3. Missing or numeric ratings give 1. A Sunday solve logged Monday belongs to the earlier week. The default week changes at Monday 00:00 UTC. Ties share a rank. Reviews and edits to personal ratings earn no points.
- [Insights](src/components/Insights.tsx) counts independent reviews over all attempts by catalog topic, ranks after five attempts and shows language ties. Need help still counts toward a streak. The original four milestones cover 10 and 100 consecutive days, 50 distinct solves and 20 catalog topics. Awards start hidden.

## Where to find badges

Open [Badges](https://solvesideup.pages.dev/badges) from the Practice menu or follow **View badges** in Insights. On mobile, open the menu at the top right. Four collections each have three milestones. Tap any of the twelve designs for a large preview, progress or an earned date. Use the arrows or swipe for adjacent badges. The counters use your current streak, distinct solves including archived entries and unique catalog topics on solved problems. Saving a bookmark alone gives no credit.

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

1. In Community → Discover, pressing Follow sends the target handle with the authenticated request. Postgres checks that the target is public and stores the pair once. React confirms the change after the request succeeds.
2. [Following and Followers](src/components/Community.tsx) call [my_network](supabase/migrations/20261227021500_network_and_collections.sql). It reads the current user from the session. There is no parameter for someone else's user ID. Connections see each other's usernames. A private profile hides its display name and profile link. Only counts can appear on a public profile.
3. Activity reads a separate feed of shared solves and public lists. A new connection with no shared activity still appears in Following. Unfollowing removes the connection from both lists. These cases are covered by [the network tests](checks/network.sql).

**Prediction to check.** Someone you follow unpublishes their profile but keeps a published list. What remains visible? Their username remains in your private Following list with an Unfollow button. The profile URL becomes unavailable. The independently published list keeps its link.

## Public information

[Terms](https://solvesideup.pages.dev/terms), [Privacy](https://solvesideup.pages.dev/privacy), [Cookies](https://solvesideup.pages.dev/cookies), [Consent](https://solvesideup.pages.dev/consent) and [Copyright](https://solvesideup.pages.dev/copyright) share [one layout](src/components/Policies.tsx). They use SolveSideUp as the operator name, India as the operating country and the supplied contact address. Review the operator identity, age policy, provider retention and complaint handling with a qualified adviser. Review materials include [India's Digital Personal Data Protection Act](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf), [the commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) and [Google's user data policy](https://developers.google.com/terms/api-services-user-data-policy). Revisit the wording before introducing analytics, billing or any new use of personal data.

## How the interface works

1. [Landing](src/components/Landing.tsx) shares the [review diagram](src/components/ReviewPath.tsx) and [default schedule](src/domain/review.ts) with a new journal. Visitors choose the pace. No timed scene changes the content while they read.
2. [Shell](src/components/Shell.tsx) keeps the page URL, the selected link and the heading aligned. Collapsing the sidebar changes local state. Reloading restores the default layout. [Library filters](src/LibraryFilters.tsx) filter already loaded entries, so opening the controls or changing a filter needs no database call.
3. [Insights](src/components/Insights.tsx) groups practice events by the practice day already stored for each attempt. Selecting a bar changes the date and count you see. The heatmap uses the same grouping.
4. [Consent](https://solvesideup.pages.dev/consent) is readable while signed out. The session controls whether links to account actions appear. Opening this page saves no preferences. Each sharing setting changes only when you use its control.

**Prediction to check.** If you turn on sharing for first solves today, could followers see a solve from yesterday? Yes. The [feed query](supabase/migrations/20261226131857_catalog_and_community.sql) checks the current sharing flag and unarchived entries when someone loads Activity. It has no cutoff at the moment you flipped the switch.

## Review it yourself

**Personal demo.** Open Today → Log problem. Use a problem you actually solved. On an account older than today, log Yesterday and choose Need help. Open Library and move the reminder from the row controls. Refresh, then point out the attempt and the new due date in Calendar. For a brand-new account, log Today and use Move reminder to bring the first review to today. Avoid inventing a past signup date.

**Social demo.** Use separate browser profiles. In A’s Settings save a unique handle, choose the desired sharing options and publish a list using safe links. Follow A in B’s Community → Discover. Visit the public link signed out. Compare a visible weekly score with the first solves. Show an earned badge from Badges if available. Unpublish the list as A and reload the public page and B’s feed. The private entry remains. Restore the desired privacy choices afterward.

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
| `npm.cmd run test:library` | 31 domain, React, SDK and importer checks |
| `npm.cmd run test:e2e` | 43 local browser journeys with simulated account and API responses, including reversible scrolling, saving manual demo choices, practice scheduling, route transitions, social previews, touch input, reduced motion, keyboard access, mobile filters and sharing choices. |
| `npm.cmd run build` | Strict TypeScript check followed by Vite. Only `dist` is published. |
| `npm.cmd run test:live` | Compare the deployed HTML, scripts, styles and headers to the current build. Check anonymous access and the Google authorization target. |
| `npm.cmd run test:deployed` | Five read-only Chrome journeys against the public site, including the mobile scroll sequence, keyboard focus, cancelled sign-in, unavailable links, retry after a simulated error, the practice and community demos, legal pages, unknown URLs and signed-out Profile access. Set `RELEASE_PREVIEW=yes` only for a local rehearsal against the production build on port 4190. |

The SQL checks exercise the real tables and functions. In a development database with the eight timestamped migrations, execute each complete file as a separate transaction. [Practice](checks/practice.sql), [reviews](checks/reviews.sql), [community](checks/community.sql), [awards](checks/awards.sql), [setup and deletion](checks/midnight.sql), [network](checks/network.sql) and [library tools](checks/library_tools.sql) create disposable identities and roll back. The community fixture assumes its two demo handles are unused and its five-point tie leads the week. Use a clean development database once people start using the site. Browser fixtures and database checks do not complete a live Google sign-in.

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
