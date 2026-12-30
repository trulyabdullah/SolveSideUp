# SolveSideUp redesign recovery brief

Start a resumed session by reading the current checkpoint and last session log in ROADMAP.md, then this file through its latest dated entry. Continue the first unfinished item. Preserve the working tree, including the existing staged, modified and untracked changes. A fresh checkout would lose local work. Do not reset, stage or commit unrelated work. Append progress here, recording remaining work, failures, verification and any deployment ID. Never include credentials or private user data.

## Authorization and intent · 28 Dec 2026

The user explicitly requested implementation after choosing the recommended direction. The previous hold on design is lifted. They want the assistant to implement the whole redesign, explain each milestone for an intermediate web developer, test and deploy the verified site to the existing free Cloudflare Pages project. They want to be able to explain UI state, requests, identity and data flows. No new billing, database or authentication work is called for. No new design choice is pending. Target Dec 31.

Problem with the previous look: too many large decorative elements, mountains, glow, uppercase copy, geometric panels, crypto-like art, layers of cards and scrolling effects. Visitors struggled to tell what the product did. Remove those distractions freely. Leave useful features discoverable. The first screen should make it clear this tracks coding problems across sites, schedules revision and gives people a way to practice together. Solve on the original platform. No automated submission claims.

## Approved direction

- One visual identity across public pages, sign-in, onboarding, app, settings, profiles and legal pages. Shared type, icon style, accent, surface treatment, controls and motion vocabulary. Pure black base with low-contrast graphite surfaces and one restrained pale mint or silver accent. No dominant blue, red or crimson. Reserve secondary colors for meaningful status distinctions.
- Focus (05) for the landing page. Let visitors paste a problem URL or try an example right away. Demonstrate logging, scheduling and recall through working controls. Product UI is the visual. A visitor's demo stays local and ephemeral. No private data requests or storage for sample interactions. Showcase optional profiles, following, streaks, badges and rankings through a working example.
- Obsidian (01) for the app. Calm, precise desktop sidebar, compact mobile navigation, task-first review queue and quick logging. Emphasize search in Library and clear progress in Insights. Keep each screen's most important action obvious. Preserve keyboard shortcuts, responsive forms, accessible dialogs, mobile touch sizing, focus and reduced motion.
- Mono (04) contributes Swiss typography discipline, deliberate spacing, restrained hierarchy and legible numbers. Avoid shouting headings, ornamental backgrounds, oversized stats, nested panels, redundant icons, unnecessary copy or lengthy transitions. Useful motion can still explain state changes.
- The same problem rows, review controls, calendar, badges and input fields should appear in the demo and the real product. Reuse real React components and domain logic, with sample callbacks and state. Vary density by context.
- Absolute visual rule from AGENTS.md and user: no living forms of any kind including humans, faces, eyes, birds, animals, plants, silhouettes, mascots, avatars or icons. Only nonliving symbols and objects. Use typography and functional controls as the central design.

## Baseline and constraints

- Live https://solvesideup.pages.dev/ on Cloudflare Pages project solvesideup, main branch, deployment c2715a75. Baseline 40 unit tests, 39 Playwright journeys, four public checks each locally and live, 18 routes and 24 assets. Supabase solvesideup-dev already has eight migrations including library_tools. No changes needed to its production data.
- React, TypeScript, Vite, React Router, Supabase, local Geist and Geist Mono. AuthGate renders Landing when signed out, keyed AccountTracker and App when signed in on the same root URL. Google OAuth only. Anonymous public links and policies have their own routes. Preserve consent, privacy switches, account deletion and profile onboarding. Operator India, public email theabdullahcontact@gmail.com.
- Preserve logging solves and bookmarks, today/yesterday boundaries, reviews, tags and languages, archive and deletion with retained history, private lists, public links, search, calendar, analytics, followers, leaderboard, badges, celebrations and cache optimizations. RELEASE.md explains existing behavior. Never publish real user data for tests.
- Local checks in PowerShell: npm.cmd test, npm.cmd run test:library, npm.cmd run build, npm.cmd run test:e2e -- --reporter=list. Use e2e/vite.config.ts at localhost:5188 with sample accounts, /?as=visitor for the signed-out landing. Inspect desktop and small phone views. Replace retired artwork-specific assertions with behavioral checks. Run preview with $env:RELEASE_PREVIEW="yes" and npm.cmd run test:deployed in a separate shell. git -c core.safecrlf=false diff --check. Use tmp/ for disposable previews.
- Once verified, publish using .\node_modules\.bin\wrangler.cmd pages deploy dist --project-name solvesideup --branch main --commit-dirty=true. Then npm.cmd run test:live and npm.cmd run test:deployed without RELEASE_PREVIEW, allowing for CDN propagation. Browser and network commands may need sandbox escalation. Record actual results and limitations in ROADMAP.md, RELEASE.md and here.

## Progress · 28 Dec 2026 · before application edits

1. [x] Captured user choices and release state before editing features.
2. [x] Audit current components and tests. Establish shared visual primitives and local demo data flow.
3. [x] Build landing demonstration and optional social interactions from shared components.
4. [x] Refocus signed-in routes, mobile navigation, onboarding and secondary pages.
5. [x] Check desktop and emulated phone screenshots, keyboard, motion and existing journeys. Update tests and fix issues.
6. [x] Build, preview, publish and verify. Update release docs and teaching notes.

### Shared components · 28 Dec
Reviewed the route and test structure. Extracted EntryList and ProblemUrl with shared validation, exported PracticeWeek and added ReviewPath. Removed scene dependencies from profile views and route motion. Landing now references the new local demo. Next finish PracticeDemo, replace the page styles, update the retired scene tests, then run checks. No tests run or release made at this stage.

### Public demo and workspace · 28 Dec
Implemented the local sample in src/components/PracticeDemo.tsx, shared review interval chart, landing page, profile demo, follower and leaderboard states, and the quiet workspace CSS. The homepage starts at an empty URL field and Try Two Sum. A review outcome changes the sample calendar and seven-day chart. No auth or persistence changes. Desktop Today prioritizes the due queue above metrics, with secondary logging while reviews are waiting. Source components for older art remain disconnected. Initial build passed before the stylesheet replacement. Next inspect the phone/desktop captures from tmp/look.mjs, update e2e/journeys.pw.ts and deployed.pw.ts, test, refresh share.png from the rendered page, verify and publish.

### First verification · 28 Dec
Desktop and mobile captures used local accounts, widths 390 and 1366 plus fixtures at 320, 360 and tablet sizes. Corrected Library’s duplicated search label, primary action styling, shared rating colors, demo dates, keyboard focus, footer, Google button and Insights shortcut placement. Regenerated share.png from the rendered landing page via UPDATE_SOCIAL=yes on the public Playwright test. Strict app and fixture checks and 40 unit tests passed in the first run. The first browser suite passed 37 of 38. Its first-day check expected the old accessible name for review intervals. Restored that accessible name, added a click assertion and started verification again. No new release yet.

### Verification and cleanup · 28 Dec
All 38 fixture journeys and four production preview tests passed. After the first successful pass, tightened first-day spacing, kept the Two Sum sample ratings after selection, aligned heatmap columns and removed the disconnected scene modules and styles. The original source image assets remain outside dist. Rebuilt successfully, strict types and all 40 unit checks passed again. Updated RELEASE.md to explain the shared demo, live account boundary, visibility and example review math. Final fixture/preview rerun and publication are next.

### Published · 28 Dec
The final rerun passed 40 unit tests, 38 Chrome journeys and 4 optimized preview checks, plus strict TypeScript, production build and diff whitespace checks. Cloudflare Pages accepted the build on main, deployment 4e9e1be6, at https://4e9e1be6.solvesideup.pages.dev. The canonical URL is https://solvesideup.pages.dev/. If interrupted before the next entry, run npm.cmd run test:live and npm.cmd run test:deployed with RELEASE_PREVIEW unset. Record the verification result in this brief and the roadmap. No migration or auth configuration changes.

### Verified release · 28 Dec 2026 · complete

Cloudflare Pages main is live at https://solvesideup.pages.dev/ with release 4e9e1be6. The first two checks saw a temporarily mismatched route and asset during rollout. On retry all 18 HTML routes and headers and all 21 assets matched the production build. Anonymous requests were denied on eight private resources and the network lookup. The Google authorization endpoint and Supabase return target passed. All four public Chrome checks passed against production as well as local preview.

All six tasks are complete. ROADMAP.md and RELEASE.md now describe this release. Signed-in journeys used local simulated accounts. Mobile checks used Chrome emulation. No live account was changed and no new Google session was created. No database work or new packages. Working tree changes remain uncommitted. A resumed session should start with ROADMAP.md and this final entry. Do not deploy again unless the app changes or the user requests it.

For a product review, open the signed-out homepage in a private tab. Try Two Sum, try both outcomes, inspect Library and Insights, follow @vector and check the Following leaderboard. Compare the signed-in controls on a phone. The live journal has its own state and writes. The demo resets on refresh. See RELEASE.md for the request and scheduling walkthrough.

## New overhaul · 28 Dec 2026 · takes precedence over the earlier release

Starting release 4e9e1be6. User explicitly requests complete redesign throughout, retaining existing flows, with animation on the public page and subtle feedback after login. Studied the supplied 40-second adarshg.dev recording and page. Use the pacing, scramble-to-text and single late color change as inspiration only. The user specifically rejected copying the structure and the mountain or sun. Do not use scenic art. Center the identity on coding and keyboard actions with the new original transparent code, braces and Enter keycaps. Preserve the absolute no living imagery rule, the local journal and community demos, privacy, existing functionality and mobile/desktop QA. Use Obsidian Silver on pure black, with a limited safety-orange accent corresponding to the Enter key. No auth, data model or billing changes. Implement, test, rebuild and deploy to the existing Pages project under prior authorization. Preserve the dirty working tree. Update this brief as work proceeds.

### Keyboard redesign in the working tree

The three nonliving keys are one 189 KB transparent WebP atlas in src/keys.webp. Their controls in [KeyMotion](src/components/KeyMotion.tsx) focus the URL field, open the sample journal and run the demo. [Decode](src/components/Decode.tsx) keeps the original words in the accessibility tree. Symbol overlays resolve once, with a shorter title reveal in the app. Reduced motion bypasses the effect. The orange Enter key is echoed by the Community chapter and selected controls. Today pairs due work with upcoming dates on wide screens, Insights puts the week first and the dial alongside, and the profile and badges use the same geometric linework as the sample community. No changes to accounts or stored data.

Strict type checks and 40 unit checks passed. The browser suite is in progress. Check tmp/dialog-suite.txt before the final build. Verify the new share.png, preview the production build, publish to the existing solvesideup project and confirm production before marking the release complete.

### 29 Dec 2026 · Ready for deployment

The keyboard design, dashboard update, social preview and walkthrough are complete. The final Enter key submits the sample form using its HTML form attribute. After a sample solve the code key focuses the review and Enter shows the schedule. The heading now has an explicit accessible name, and narrow letters receive smaller random symbols. The orange and silver sections expand on entry and skip this movement for reduced motion.

Strict TypeScript, 40 unit checks, 40 local journeys in tmp/keys-suite.txt and four preview checks passed. Normal motion checked at 390, 820, 1366 and 1920 px. For local screenshots use the fixture port 5188. The compiled build contains one WebP, the keyboard. Check the latest entry below for production status.

### 29 Dec 2026 · Published and verified

[Production](https://solvesideup.pages.dev/) runs [eaf308e7](https://eaf308e7.solvesideup.pages.dev/). The initial production check saw older HTML on the consent route during rollout. The repeat matched 18 routes and 22 files, confirmed anonymous access was denied on eight private resources and the network lookup, and checked the Google authorization target. All four live browser journeys passed. Account testing used local fixtures. A fresh Google login and physical phone review remain outside automation. No deployment or data migration remains pending. See [the walkthrough](RELEASE.md#how-the-homepage-works).

### 29 Dec 2026 · Dusty Rose and scroll-driven demos

The user chose the Dusty Rose preview (#E8A4BD). Keep the nonliving keycaps and obsidian/silver system. Paper schedule stays interactive. Tie Library, Calendar, Insights and Badges to native scroll progress. Make the Enter key expand into the rose Community section, connect Profile, Connections and Leaderboard, and return to black for FAQ. Tabs still work and reversing scroll reverses transitions. Preserve manual choices. Fallback to manual tabs on reduced motion, short screens or failed loading. Load GSAP and ScrollTrigger only in the public demo. No changes to authentication, data storage or billing. Verify the sample interactions, production build and public release. Prior stable version eaf308e7.

### 29 Dec 2026 · Scroll interactions deployed

Cloudflare Pages accepted [4d70916d](https://4d70916d.solvesideup.pages.dev/). [Story](src/components/Story.tsx) renders the existing interactive controls. [Story motion](src/components/storyMotion.ts) measures the sample rows, days, graph, selected badge and social controls before animating between them. Each handoff settles so that pausing a scroll leaves a complete panel. React keeps manual choices ahead of the automatic preview. The animation module is a separate 47.2 kB gzipped chunk for the public demos when motion is allowed and there is enough room. A denied or failed import falls back to buttons. The palette also covers the signed-in workspace, favicon and social preview. No account, backend or schema changes.

Strict types, 40 unit checks, 43 local browser journeys and five preview checks passed. The calendar fixture now starts from the same example date while letting the animation clock advance. The social assertions check the exact username. See [release walkthrough](RELEASE.md#how-the-homepage-works) for the demo flow. The first production check still saw older HTML on one route. The repeat passed all 18 routes, 23 build files, eight private resources, network visibility, Google redirect and five live browser journeys, including mobile scrolling on the optimized site. Mobile checks used Chrome emulation and signed-in journeys used fixtures. No fresh Google login. This iteration is complete. Next review on a physical phone if available.

### 29 Dec 2026 · Phone recording and larger transitions

User wants slower, focused objects that pop or turn between the demo screens. Phone recording shows black frames around 1.76, 2.01 and 2.16 seconds while Public/Private changes. On the original build, changing privacy six times at 432 × 805 caused six animation rebuilds and a 20px height swing. Keep the existing palette, real interactive panels, manual choices, reverse scrolling, motion preferences and short-screen fallback. Verify frame continuity, creative transitions and release checks before publishing.

### 29 Dec 2026 · Thermal redesign supersedes the icon experiment

The user rejected the isolated spinning icons before deployment. Keep last production 4d70916d until verified. Studied andreas.vision in the browser. Its dithered framing pixels shrink into headline type, appear as preview backgrounds and return as a zoomed map. Take the continuity, purposeful whitespace, oversized type, variable scale and hover feedback. Use a single new visual language drawn from a cooling curve throughout SolveSideUp. No pasted icons, no rounded cards or pills, no living imagery and no forced slide changes. Black, white, #5B4BFF #B23BE0 #FF3D6E #FF7A1A #FFE45C. Archivo 125/800 display, normal body, Martian Mono numbers. The user provided an extensive motion spec on 29 Dec, including recalled and needed-help timings, no looping and reduced motion. Heat = 100 × 0.5 ^ (days since last practice / interval), always labelled an estimate. Show an interactive illustrative curve, one-problem demo queue and feature table. Thin rail / mobile bottom bar, L logs, 1/2 grade, Ctrl/Cmd K menu. Today coldest first, stats, heat calendar, weak topics. Library sortable table, ONE editor for all saved problem details, keep history, remove tag search from sidebar. Friends race standings and feed. Profile badge plates. Preserve existing features and security. Two new local font dependencies installed. Previous tests for the icon demo will be replaced with tests for the thermal design. Carry work through verification, deployment and recovery docs.

### 29 Dec 2026 · Thermal implementation

- Landing uses the shared review row, the illustrative seven-day heat curve and a single canvas that interpolates link → TOGETHER → race traces. Scroll controls the illustration. Privacy, following and ranking controls stay manual. The previous pinned scenes and GSAP are gone.
- Today orders reviews by heat. The app uses a rail, mobile bottom bar and a geometric account mark. Library sorting and filters include tags. The single Edit dialog saves source link, title, heading, tags, languages, confidence and difficulty. Editing a URL also updates that URL in published lists. The editor warns before saving it. Settings, badges, calendar and lists remain accessible from Account and Commands.
- Applied 20261229064247_edit_problem.sql to solvesideup-dev after checking the linked target. Rollback tests covered identity, duplicates, stale writes and preserved event/schedule references. There is no change to the Google flow. The logo introduction plays on return from the redirect.
- At 432 × 805, a local optimized Chrome mobile emulation check sampled 100 animation frames while toggling profile privacy. Panel position, height, opacity and hit testing stayed stable. A physical handset remains unverified. See RELEASE.md for the walkthrough and reproduction commands.
- [72f63135](https://72f63135.solvesideup.pages.dev/) is live on [Cloudflare Pages](https://solvesideup.pages.dev/). Build and strict types passed, along with 42 unit checks, 40 local browser journeys and five preview journeys. Two initial production runs each timed out once, first on Sign in and then on an unavailable public profile. All five production journeys passed together on rerun. Checks matched 18 routes and 17 assets, confirmed signed-out restrictions and verified the Google redirect target. Signed-in browser journeys used fixtures.

## 30 Dec 2026 · Phase 1 approved · local only

Keep local Archivo and Martian Mono with both axes, 105% / 700 headings, 87.5% mono, 16px / 1.6 body text, wider gutters, section spacing and responsive review intervals and Library columns. Passed 42 unit checks, 40 Chrome journeys, layouts at 320, 390, 820, 1366 and 1920px, production build, local Cloudflare CSP, keyboard and reduced motion checks. No deployment.

## 30 Dec 2026 · Phase 2 approved · local only

Keep reversible Log motion and fine-pointer URL focus, the sliding tab marker, stable counts and loading panels, route fades and confirmed review feedback. Passed 42 unit checks, 45 Chrome journeys, five viewport widths, production build and local Cloudflare keyboard, CSP and reduced motion checks. Touch tested in emulation. No deployment.

## 30 Dec 2026 · Phase 3 approved · local only

Keep the draggable 30-day curve and date presets, confirmed review feedback, closing queue gaps, one-time completion, tab count and profile transitions. Passed 42 unit checks, 50 Chrome journeys, five viewport widths, strict types, production build and local Cloudflare checks. Touch was tested in emulation. No deployment.

Regenerated [the social preview](public/share.png) from the approved homepage with UPDATE_SOCIAL=yes. The capture hides interactive controls and checks the full time axis fits. Verified the 1200 × 630 PNG, a 480 × 240 crop, the Open Graph URL and an identical copy in the production build.

## 30 Dec 2026 · Production release

[9dc13d56](https://9dc13d56.solvesideup.pages.dev/) is live on [Cloudflare Pages](https://solvesideup.pages.dev/). Updated the mobile release test to expect day 30 and heat 5 at the end of the curve. All five local and five production journeys passed. The first check saw old asset references on /cookies during rollout. The complete rerun matched 18 routes and 17 assets, including share.png, and verified signed-out restrictions and the Google authorization target. No database changes.
