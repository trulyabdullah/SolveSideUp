import { Decode } from "./Decode";
import { Link } from "react-router";
import { Logo } from "./Shell";
import "./policies.css";

export const documents = {
	terms: {
		name: "Terms of Use",
		short: "Terms",
		summary:
			"SolveSideUp is a free coding practice journal operated from India. You choose what to record and what to share. These terms cover your use of the site, including its public pages.",
		sections: [
			[
				"Using the journal",
				"By using SolveSideUp you agree to these terms. If you disagree, please stop using the service. You can try the homepage puzzle without an account. Sign in with Google to save problems, plan reviews, follow other accounts or publish material. No paid subscription is required.",
			],
			[
				"Your account",
				"Use a Google account you control and a username you have the right to use. Your username identifies you in shared features. A display name is optional. Protect your Google account and sign out on shared computers. Contact us if you suspect someone else used your journal. Never send us a password, sign-in code or session token.",
			],
			[
				"Eligibility and permission",
				"You must be able to agree to these terms and meet the requirements of the services you use. If you need a parent’s or guardian’s permission, obtain it before creating an account. A parent or guardian concerned about an account can contact us for help with restriction or removal.",
			],
			[
				"Practice and scores",
				"Solve on the original platform and record the outcome honestly. Reviews, streaks and reminders depend on your entries and practice time zone. Badges, points and ranks reflect self-reported activity. They carry no cash value and provide no independent proof of ability or contest performance. We may correct calculation errors or remove manipulated results.",
			],
			[
				"Your content and permissions",
				"You keep your rights in material you create. You give SolveSideUp a non-exclusive permission to store, reproduce and process that material to operate your journal, and to display it to the audiences you select. This includes using hosting and database providers. Publication permission ends when you unpublish, subject to copies already made by others, provider backups and required retention.",
			],
			[
				"Community rules",
				"Do not impersonate someone, harass others, post harmful or deceptive links, reveal private information, upload material without permission or inflate scores. Do not bypass access controls, interfere with other accounts, scrape private data, overload the service or use it to distribute malicious code. Report abuse with the relevant public link and a brief description.",
			],
			[
				"External sites",
				"Problem links, user links and sign-in can take you to other websites. Their terms, privacy settings and contest rules apply there. Check the destination before entering information. A link or catalog entry does not imply affiliation, approval or permanent availability.",
			],
			[
				"Availability and responsibility",
				"Save a separate copy of work you cannot afford to lose. Problems can move, reviews can be delayed and providers can experience outages. The journal is provided as available, without a promise of uninterrupted access, accurate third-party metadata or any particular learning result. Nothing in these terms restricts rights or remedies that applicable law protects.",
			],
			[
				"Restrictions and leaving",
				"We may limit access, hide content or suspend an account to investigate misuse, protect the service or respond to legal requirements. If you think a decision is wrong, send us your username, the decision and relevant context for review. You can stop using the service or delete your account in Settings. Signing out alone keeps your records.",
			],
			[
				"Updates and concerns",
				"Changes to features or policies will be reflected here with an updated date. Review the current terms before continuing after a change. Contact us about a dispute or question with the affected page and the outcome you are seeking. You may also use any remedies available under applicable law.",
			],
		],
	},
	privacy: {
		name: "Privacy Policy",
		short: "Privacy",
		summary:
			"SolveSideUp operates from India. We use your information to run your journal and the sharing features you choose. We do not sell your data or run targeted advertising.",
		sections: [
			[
				"Browsing without an account",
				"You can read these pages and play Two Sum without signing in. Puzzle choices stay in memory and do not create practice records. Hosting a page or loading a public profile involves network requests. Providers can receive the requested address, IP address, browser details and time for delivery, reliability and security.",
			],
			[
				"Google and your identity",
				"Google supplies identity details to Supabase Auth. These can include a Google identifier, email, name and picture URL. We use the account identifier to keep records separate, the signup time to set your earliest practice date and your email to identify your account to you. We can suggest a name during setup. We do not display your Google picture or sign-in email on your public page.",
			],
			[
				"Profile and time zone",
				"We save a unique username, optional display name, any profile links, sharing selections and your practice time zone. Your browser suggests a time zone. The journal uses it to determine today, review dates and streaks. Username availability checks can indicate a name is taken even when a profile is private. Choose a handle that does not reveal sensitive information.",
			],
			[
				"Your journal and the catalog",
				"We store problem links, titles, private headings, tags, programming languages, personal difficulty and confidence. Practice events, review outcomes, schedules, saved lists, badge awards and scores support reminders, history and progress. Save receipts prevent a retried request from creating a second event. Tag and language suggestions come from your own library. Private tags, languages and personal ratings stay out of public profiles and activity feeds.",
			],
			[
				"Links can contain private information",
				"A shared problem index uses normalized keys to identify duplicates and look up metadata. For unfamiliar sites a key can include the entire URL, including its query string. Shared keys and catalog facts can remain after account deletion. Save public problem URLs only. Remove tokens, invite codes and personal identifiers first. Contact us promptly about an accidental disclosure and revoke exposed credentials at the original site.",
			],
			[
				"Who can see what",
				"Profiles start private. A public profile includes your handle, display name, links, published lists and selected badges. Extra switches control statistics, daily counts and follower totals. Following reveals your username to the other account even with a private profile. Only you can open your complete connection lists. Sharing first solves, entering the leaderboard and publishing each list have separate controls.",
			],
			[
				"Providers and processing locations",
				"Cloudflare serves the site. Google supplies sign-in. Supabase manages identity, sessions and database storage. These providers can process data and security logs outside India. A separate catalog import fetches public Codeforces metadata without sending your personal review history. Clicking a problem or profile link sends a request to its destination. We may disclose limited information when legally required or when needed to address misuse.",
			],
			[
				"Retention and security",
				"Your active account and journal remain until deletion. Archiving keeps a problem and its history. Account-scoped database rules limit access to private records. Like any online service, we cannot guarantee absolute security. Report suspicious access to us and secure your Google account. We use the contact details and relevant evidence in a support request to handle it and follow up.",
			],
			[
				"Deleting a problem or list",
				"Deleting a problem removes its library entry, private labels, reminders and links from your lists. A published list becomes private if it loses its last problem. Past attempts, dates, outcomes, scores, earned badges and save receipts remain with your account. The calendar labels these attempts as Deleted problem. Deleting a list removes the list and its public link. It leaves your library and practice history intact.",
			],
			[
				"What account deletion removes",
				"Under Settings, open Delete account, verify with the same Google account and confirm the deletion. This removes the active SolveSideUp account, profile, settings, follows, private practice records, published lists, scores and awards. Your Google account remains. Catalog facts, independent copies, correspondence, provider logs and backups may persist under provider practices or legal requirements.",
			],
			[
				"Requests and grievances",
				"Use Settings to correct your account details or change sharing. Email us from your account address to request access, a copy, correction, erasure, withdrawal, nomination or help with a child’s information. Include your username, the information concerned and the action requested. We may need to verify account ownership. If you are dissatisfied, reply with the unresolved issue for review or use the complaint channels available under applicable law.",
			],
			[
				"Changes to this policy",
				"The date above identifies the current notice. Check this page when you enable a new feature. We will update it as the service changes and request any additional permission needed for new uses.",
			],
		],
	},
	cookies: {
		name: "Cookies & browser storage",
		short: "Cookies",
		summary:
			"The journal uses browser storage to sign you in and help verify account deletion. SolveSideUp does not set advertising cookies or run optional analytics. There are no optional tracking preferences to accept or reject.",
		sections: [
			[
				"How these technologies differ",
				"A browser can send a cookie automatically with matching requests. Local storage holds data for a particular site and can survive a restart. Session storage is associated with a browser tab. Our sign-in client reads stored session data when making authenticated requests. Fonts and icons are delivered with the app.",
			],
			[
				"Sign-in verifier",
				"When you start Google sign-in, the Supabase client saves a temporary verifier in local storage. It pairs the returning authorization code with the browser that began the request. The client removes it during the exchange. An interrupted sign-in can leave it in storage until it is replaced or cleared. Finish sign-in in the same browser.",
			],
			[
				"Persistent session",
				"The Supabase client stores account and session details, including access and refresh tokens, under a project-specific key in local storage. This keeps you signed in across reloads. The client can renew the session while it remains valid. Signing out clears this browser’s session. Never share a screenshot or export of these values.",
			],
			[
				"Verification for deletion",
				"The flags ssu-curve-seen and ssu-return in session storage control the first-visit and sign-in animations in this tab. They contain no account details. When you request account deletion, this tab saves your account ID and a timestamp under ssu-removal in session storage. The app uses the marker for up to ten minutes to return you to confirmation after Google verification. It clears the marker on return or cancellation. Closing the tab normally clears session storage. The marker cannot authorize a deletion by itself.",
			],
			[
				"Memory and cached files",
				"Unsaved form entries, temporary filters, the sidebar layout and puzzle selections live in the open page. Reloading can reset them. Your browser can cache versioned site files such as scripts, fonts and styles to load pages faster. Clearing the cache cannot remove saved online entries.",
			],
			[
				"Other providers",
				"Google may set or read cookies on its own sign-in pages. Cloudflare and other infrastructure providers may use cookies for security or traffic management depending on their configuration. Each provider sets its own retention periods. Opening a linked problem or shared link takes you to a separate site with its own storage practices.",
			],
			[
				"Clear or block storage",
				"Sign out first. Open your browser’s privacy or site data settings, find solvesideup.pages.dev and clear its stored data. This can interrupt a pending sign-in, but your journal stays online. Blocking local storage can prevent login or session persistence. On a shared device, sign out of Google separately and close the browser when finished.",
			],
		],
	},
	consent: {
		name: "Consent & sharing",
		short: "Consent",
		summary:
			"You can use the entire private journal without publishing a profile or joining the leaderboard. This page explains each choice. Reading it changes nothing in your account.",
		sections: [
			[
				"Before you sign in",
				"Try the homepage puzzle without an account. To keep a journal, choose Continue with Google. Google shares identity details with Supabase Auth so we can recognize you. We store a browser session, a unique username and a practice time zone to run the journal. A display name and links are optional. You can cancel at Google. Signing in does not opt you into public sharing.",
			],
			[
				"Profile visibility",
				"In Settings, turn on Make profile public and save to appear in Discover and at your public address. Visitors can see your username, display name, links, published lists and selected badges. Choose separately whether to show solves and streak, daily attempt counts and network totals. Turn the switches off and select Save profile to withdraw those choices.",
				"/settings",
				"Open profile settings",
			],
			[
				"Following and first solves",
				"Following someone shows them your username, even with a private profile. Unfollow from your connections to remove that relationship. Share first solves allows existing followers to see past and future first solves for unarchived problems, including the time and a catalog title when available. Disable it and save to remove those entries from subsequent feed requests. Published lists have their own control.",
				"/profile",
				"Manage connections",
			],
			[
				"Public lists",
				"Publishing a list shares your username, list title, description, item titles and full URLs with anyone who has the link. It can also appear in followers’ feeds and on a public profile. Check each URL before publishing. To withdraw, edit the list, clear Publish to anyone with the link and choose Save privately. Repeat for each published list.",
				"/lists",
				"Manage my lists",
			],
			[
				"Weekly leaderboard",
				"Join the leaderboard makes your username, weekly first-solve count, points and rank visible, including for previous weeks. Scores can appear with a private profile. Disable Join the leaderboard in Settings and save. Your practice history and earned points remain in your account.",
				"/settings",
				"Manage leaderboard visibility",
			],
			[
				"Badge display",
				"Newly earned badges start private. Open an earned badge and choose Show on public profile to display it when your profile is public. Turn that choice off on the same badge to hide it. Hiding a badge keeps the award and your progress.",
				"/badges",
				"Choose visible badges",
			],
			[
				"Withdrawing a choice",
				"Making your profile private hides its public page. It does not unpublish lists, switch off first-solve sharing, leave rankings or remove existing follows. Review each separately. Profile options you leave enabled can become visible again if you republish. Changes affect future requests. Others may already have saved a copy or still have a page open.",
			],
			[
				"Ending account use",
				"Sign out to end this browser’s session. To remove your journal, use Delete account in Settings and complete the verification steps first. Removing the connection at Google alone can prevent future sign-in and does not erase the journal. If you cannot sign in or want help withdrawing a choice, email us with your username and the change you want.",
				"/settings/delete",
				"Review deletion steps",
			],
		],
	},
	copyright: {
		name: "Copyright",
		short: "Copyright",
		summary:
			"© 2026 SolveSideUp. The journal links to coding problems on other platforms. Original materials, user submissions and third-party resources have different owners and permissions.",
		sections: [
			[
				"Site materials",
				"Original SolveSideUp text, interface artwork, code and badge illustrations belong to their respective rights holders. Use the sharing tools for your own profile and lists. For other reuse of site materials, check the applicable licence or ask for permission. Rights and exceptions available under applicable law remain unaffected.",
			],
			[
				"Problem platforms and marks",
				"Problem names, links, ratings and topic tags identify resources on their original sites. The catalog includes metadata from the Codeforces API and curated problem references. Problem statements, test cases, editorials, trademarks and logos remain with their respective rights holders. SolveSideUp is independent of the coding platforms it references.",
			],
			[
				"Material you contribute",
				"You keep rights in your own descriptions, headings and lists. You allow us to store and present them as needed to provide the features you choose. Only share content and links you are entitled to publish. Do not use list descriptions to reproduce protected problem statements, paid solutions or restricted contest material. Public access alone does not grant permission to republish someone else’s work.",
			],
			[
				"Software and design resources",
				"The interface uses Archivo and Martian Mono, Lucide and Phosphor icons, React and other open-source components. Their licences and attribution requirements apply separately. Third-party names and sign-in marks identify the relevant services. They do not indicate sponsorship.",
			],
			[
				"Report a rights concern",
				"Email us with the subject Copyright report. Identify the work, an original source if available, the exact SolveSideUp page or list URL, the specific material at issue, your relationship to the owner and a way to contact you. Explain why you believe the use is unauthorized and confirm that your report is accurate. Avoid unnecessary personal documents, passwords and private tokens.",
			],
			[
				"Review and corrections",
				"We may request more detail, restrict access to disputed material or remove it while we review a report. If you believe a restriction was mistaken, reply with the relevant URL, a description of the affected content and evidence of permission or another reason the use is lawful. Complaints about a problem hosted elsewhere should also go to the original platform.",
			],
		],
	},
} as const;

const providers = [
	["Google Privacy", "https://policies.google.com/privacy"],
	["Supabase Privacy", "https://supabase.com/privacy"],
	["Cloudflare Privacy", "https://www.cloudflare.com/privacypolicy/"],
];
export function Footer() {
	return (
		<footer role="contentinfo" className="footer row spread">
			<small>© 2026 SolveSideUp</small>
			<div className="row">
				{Object.entries(documents).map(([path, d]) => (
					<Link key={path} to={"/" + path}>
						{d.short}
					</Link>
				))}
			</div>
		</footer>
	);
}
export function DocumentPage({
	slug,
	signedIn,
}: {
	slug: string;
	signedIn: boolean;
}) {
	const doc = documents[slug as keyof typeof documents];
	const sections: readonly (readonly [string, string, string?, string?])[] =
		doc.sections;
	return (
		<main className="reading">
			<header className="row spread">
				<Logo />
				<Link to="/">{signedIn ? "Back to Today" : "Home"} ↗</Link>
			</header>
			<div className="policy-grid">
				<nav aria-label="Policies">
					{Object.entries(documents).map(([path, d]) => (
						<Link
							key={path}
							to={"/" + path}
							aria-current={path === slug ? "page" : undefined}
						>
							{d.short}
						</Link>
					))}
				</nav>
				<article key={slug}>
					<small>Updated 27 Dec 2026</small>
					<h1>
						<Decode quiet>{doc.name}</Decode>
					</h1>
					<p className="abstract">{doc.summary}</p>
					{slug === "consent" && !signedIn && (
						<p>
							<Link to="/">Sign in from the homepage</Link> to manage your saved
							choices. You can read all the options below without signing in.
						</p>
					)}
					<details className="contents">
						<summary>On this page</summary>
						{sections.map(([title], i) => (
							<a href={"#section-" + (i + 1)} key={title}>
								{title}
							</a>
						))}
						<a href="#contact">Contact</a>
					</details>
					{sections.map(([title, copy, to, label], i) => (
						<section key={title} id={"section-" + (i + 1)} tabIndex={-1}>
							<h2>{title}</h2>
							<p>{copy}</p>
							{signedIn && to && <Link to={to}>{label} →</Link>}
						</section>
					))}
					{(slug === "privacy" || slug === "cookies") && (
						<section>
							<h2>Provider notices</h2>
							<div className="row">
								{providers.map(([label, url]) => (
									<a href={url} key={url}>
										{label} ↗
									</a>
								))}
							</div>
						</section>
					)}
					<section id="contact" tabIndex={-1}>
						<h2>Contact</h2>
						<p>SolveSideUp · India</p>
						<a href="mailto:theabdullahcontact@gmail.com">
							theabdullahcontact@gmail.com
						</a>
					</section>
				</article>
			</div>
			<Footer />
		</main>
	);
}
export function Missing() {
	return (
		<main className="setup stack">
			<Logo />
			<div className="kicker">404</div>
			<h1>Page unavailable</h1>
			<p>Check the address or return to your journal.</p>
			<Link to="/">Go home →</Link>
		</main>
	);
}
