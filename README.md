# SolveSideUp

Keep a private practice history across coding sites, see what needs review today and choose what to share. Solve on the original site. Log the result here on trust.

[Day 1](ROADMAP.md#day-1--a-solve-in-memory--phase-01) · [Day 2](ROADMAP.md#day-2--make-the-library-useful--phase-01) · [Day 3 lesson](DAY-03.md) · [Day 4 walkthrough](DAY-04.md) · [Daily checklist and session log](ROADMAP.md) · [Original product plan (local only)](tmp/SolveSideUp%20-%20Product%20and%20Build%20Roadmap.pdf)

## Run the tracker

[Open SolveSideUp](https://solvesideup.pages.dev/) · [Release walkthrough and checks](RELEASE.md)

Install the locked packages with `npm.cmd ci`. In a fresh checkout, copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key for a project configured with [Google sign-in](DAY-03.md#block-1b--google-oauth-settings) and the seven [migrations](supabase/migrations) in timestamp order. The linked development project has all seven. Keep secret keys out of Vite.

Run `npm.cmd run dev -- --host localhost --port 5173 --strictPort`. Open [the local app](http://localhost:5173/), sign in with Google and choose a username, optional display name and time zone. A username is required, including for older accounts that skipped choosing one. Your profile starts private. Open Profile to see connections, recent activity and badges. Edit your name and privacy in Settings. Save a bookmark or solve and refresh to see it again. [Day 4 verification](DAY-04.md#reproduce-the-checks) covers the automated checks and request trace.

## Why this stack

| Choice                                    | What it gives us                                                                                             | First place you will see it                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Node, npm, Git and GitHub                 | Run checks, track dependencies and review changes in small commits                                           | Yesterday rule and the first local build      |
| Vite, React, strict TypeScript            | Fast local feedback, UI derived from state and explicit shapes for dates, props and responses                | Log a solve                                   |
| Plain CSS and React Router                | Control responsive layout and keyboard focus. Make a shared list addressable by URL                          | The form first, shareable routes later        |
| Supabase Auth with Google                 | Google sign-in and a stable Supabase user ID for each account's private data                                 | Private library                               |
| PostgreSQL through the Supabase client    | Constraints prevent duplicate records, transactions group writes, and database policies protect private data | Save and reload a solve                       |
| Vitest, React Testing Library, Playwright | Check a calculation, a user interaction and a complete journey in separate browser sessions                  | Date math, radio buttons, two-account privacy |
| Cloudflare Pages                          | Serve Vite’s static build while Supabase handles accounts and data                                           | First deployed tracker                        |

The hosting target is $0 within free quotas. Verify allowances before deployment. A separate web server would add another deployment to maintain. A database function can handle the multi-step save. Keep the Codeforces catalog import outside the submit request so a slow catalog never prevents practice.

## Follow a single solve

**Day 1, local only.** The browser requests HTML and JavaScript from Vite. React mounts the form. You choose Yesterday, which updates the form state. Submitting calls a parent callback that adds an entry. React renders both Library and Today from that array. The browser has made no save request. Refreshing starts with an empty array.

**After sign-in and persistence.** Trace these same steps using one example. You joined May 31, log a May 31 solve on June 1 and expect a review immediately.

1. **Load.** The browser requests the app from Pages. The router selects the screen. The app checks the session before loading private rows.
2. **Identify.** The Supabase client starts [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Google sends an authorization code to Supabase, which redirects back to SolveSideUp with a separate code. The browser client exchanges that code and its PKCE verifier for a [session](https://supabase.com/docs/guides/auth/sessions). Use the Supabase user ID for ownership. Keep the Google client secret in the provider settings.
3. **Submit.** React calls `supabase.rpc("save_practice", …)`. The request carries the session token, a request ID, the expected account ID and the draft or bookmark conversion. An unchanged retry reuses the request ID. The backend derives the owner from the verified identity and checks the day against the Auth signup instant and account time zone.
4. **Authorize.** A publishable key identifies the app’s Supabase project. [Grants and row-level security](https://supabase.com/docs/guides/api/securing-your-api) control which operations and rows are allowed. Grant function execution narrowly, use caller permissions and check ownership on reads and writes. Never bundle secret or service-role keys. A route guard helps navigation but cannot protect database rows.
5. **Commit.** One transaction resolves the shared problem, finds or creates the private entry, records the first solve and sets June 1 as the next due date. A failure rolls back the group. Unique constraints plus request deduplication protect against double clicks and lost responses.
6. **Render.** Use the saved IDs and dates returned by the backend. On refresh, load the owner's library through `practice_library`. Today selects solved entries due on or before the account's local date. Library filters run independently.

## Which record should change?

Suppose two accounts save Codeforces 4/A. Draw the following on paper and change one account’s confidence.

| Record           | Example                                                                                          | Reason to keep it separate                                         |
| ---------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Problem          | One canonical key for both Codeforces paths, shared source metadata                              | Reuse platform facts                                               |
| Library entry    | Two rows, one per account and problem                                                            | Each owner controls their own title, confidence and private tags   |
| Practice event   | First solve or review, outcome, credited local day, zone, logged timestamp and original due date | History survives schedule changes                                  |
| Revision state   | Current stage, versioned plan, next due date, paused flag and row version                        | A different review plan or a stale tab cannot rewrite old attempts |
| Public list item | Ordered reference to a problem and approved public fields                                        | Sharing a list never requires sharing private entries              |

The catalog stores the platform's difficulty for each problem. Each library entry stores its owner's personal difficulty. A problem rated Medium by the platform can be Hard for one account and Unknown for another. An owner changing their rating leaves the platform value and other accounts' ratings untouched.

Keep unknown links private until deliberately published. Before sharing, preview the actual URL and check for private query parameters. Use only approved public fields in the response. Inspect the response in Network as a visitor, then unpublish and try the same URL again.

## Design decisions to explain

- Lead with **Today** and **Log a solve**. Returning users need the next action quickly. New accounts see an empty state with an invitation to paste a link.
- Use the PDF’s deep teal, warm paper background and amber accents as a starting palette. Keep text high contrast, states labeled and keyboard focus clear. Stack the form and library on narrow screens.
- Stick to type, geometric shapes and nonliving objects. Exclude faces, eyes, people, birds, all other living things and depictions of them from every visual. Use a non-personalized [Sign in with Google button](https://developers.google.com/identity/branding-guidelines). Skip profile photos, avatars and mascots.
- Keep monetization in the backlog. If membership arrives, check entitlements where the backend creates a list or updates links. Keep earned milestones separate from paid decoration.

**Explain it back** · Why can two accounts share one problem without sharing review dates? Why does logging May 31 on June 1 create a due item today? If the database committed but the browser lost the response, how can you safely press Retry?
