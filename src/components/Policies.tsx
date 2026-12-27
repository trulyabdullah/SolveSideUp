import { Link } from "react-router";
import { Logo } from "./Shell";
export const documents = {
	terms: {
		name: "Terms of Use",
		short: "Terms",
		sections: [
			[
				"Using SolveSideUp",
				"SolveSideUp is a free coding practice journal operated from India. By using it you agree to these terms. Use a Google account you control. If you need permission from a parent or guardian to use this service, obtain it first.",
			],
			[
				"Practice and rankings",
				"You solve problems on the original site and report your own results. Points and badges are for personal motivation. They are not verified credentials. Respect each platform’s rules and copyright.",
			],
			[
				"What you may share",
				"Share only material and links you have permission to publish. You retain your content and allow us to store, process and display it to provide the features you select. Never publish secret tokens, private URLs or another person’s personal information.",
			],
			[
				"Fair use of the service",
				"Do not impersonate others, manipulate rankings, harass anyone, automate abusive traffic or try to access private data. We may limit access or remove content to address abuse or legal obligations.",
			],
			[
				"Availability and changes",
				"We may update features or these terms. Check the date above for changes. Keep a separate copy of important work. Service interruptions and third-party outages can happen. Nothing here limits rights that cannot be excluded by law.",
			],
			[
				"Leaving",
				"You can stop using the service or delete your account in Settings. For concerns about content or access, contact us below.",
			],
		],
	},
	privacy: {
		name: "Privacy Policy",
		short: "Privacy",
		sections: [
			[
				"Who handles your data",
				"SolveSideUp operates from India. Contact us below about privacy, corrections or grievances. We use information to provide the journal, its security and the sharing features you choose.",
			],
			[
				"Sign-in and identity",
				"Google sends sign-in information to Supabase Auth. This can include your Google identifier, email, name and profile picture URL. We use your email for your signed-in account and may suggest a name during setup. Google pictures and email addresses are never placed on your public profile by the app.",
			],
			[
				"Practice data",
				"We store your time zone, problem URLs, titles, private headings and tags, ratings, confidence, languages, schedules, dated attempts and save receipts. These power reminders, history, recognition of duplicate problems, badges and scoring. A shared problem index holds normalized problem keys. Unknown links can include their complete query strings. Never save links containing secrets.",
			],
			[
				"What you control",
				"Profiles start private. Profile publication can show your handle, display name, links, selected badges and any stats you enable. Publishing a list separately exposes your handle, titles, descriptions and full URLs. Followers can see published lists and, if enabled, first solves. Weekly ranking shares your handle, solve count and points. Change each switch independently. Others may retain copies of material you previously shared.",
			],
			[
				"Providers and transfers",
				"Cloudflare serves the website. Google handles sign-in. Supabase handles accounts and database storage. These providers may process IP addresses, browser details and security logs and may process data outside India. The Codeforces importer retrieves public catalog data separately from individual practice. We do not sell your data or use it for targeted ads.",
			],
			[
				"Retention and deletion",
				"Account records remain until you delete your account. Deletion removes the active account and its linked records, including history, public content and awards. Shared catalog facts remain. Provider logs, security records and backup copies can persist under provider retention practices or legal requirements. Deletion does not affect your Google account.",
			],
			[
				"Your choices",
				"Edit your name, links, time zone and public settings in Settings. To withdraw from sharing, switch off each relevant option and unpublish any lists. To stop account processing, delete your account. For a copy, correction, erasure, nomination request, concern about a child’s information or a complaint, email us from your account address. We may verify ownership. You can also use remedies available under applicable law.",
			],
		],
	},
	cookies: {
		name: "Cookies & browser storage",
		short: "Cookies",
		sections: [
			[
				"Keeping you signed in",
				"The Supabase client stores your session and sign-in verifier in this browser’s local storage. These values let the site complete Google sign-in and keep you signed in across reloads. Signing out removes the local session.",
			],
			[
				"Temporary browser storage",
				"During account deletion we keep a short-lived marker in this tab’s session storage to return you to the confirmation step after sign-in. Closing the tab clears it. Practice drafts are held in memory.",
			],
			[
				"Third parties",
				"Google and our infrastructure providers may use cookies during sign-in, routing or abuse prevention. Their own policies apply on their services. SolveSideUp does not install advertising trackers or optional analytics cookies.",
			],
			[
				"Your controls",
				"Use your browser’s site-data controls to inspect, block or clear stored information. Blocking necessary storage may prevent sign-in. Clearing browser data signs you out locally and does not delete your online account.",
			],
		],
	},
	copyright: {
		name: "Copyright",
		short: "Copyright",
		sections: [
			[
				"Original materials",
				"© 2026 SolveSideUp. Original design, illustrations and text belong to their respective rights holders. Separate licenses apply to third-party software, fonts and icons.",
			],
			[
				"Platform content",
				"Problem names, URLs, ratings and tags refer to their original platforms. SolveSideUp is an independent journal and does not claim ownership of problem statements or affiliation with coding platforms. Catalog data includes public Codeforces API data.",
			],
			[
				"Your content",
				"You keep rights in your own notes, display name and lists. Publish only content you have permission to share.",
			],
			[
				"Report infringement",
				"Email us with the page URL, an identification of the work, your relationship to the rights holder and a way to contact you. We will review your report. Please do not send passwords or private authorization tokens.",
			],
		],
	},
} as const;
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
export function DocumentPage({ slug }: { slug: string }) {
	const doc = documents[slug as keyof typeof documents];
	return (
		<main className="reading">
			<Logo />
			<article>
				<div className="kicker">Updated 27 Dec 2026</div>
				<h1>{doc.name}</h1>
				{doc.sections.map(([title, copy]) => (
					<section key={title}>
						<h2>{title}</h2>
						<p>{copy}</p>
					</section>
				))}
				<section>
					<h2>Contact</h2>
					<p>SolveSideUp · India</p>
					<a href="mailto:theabdullahcontact@gmail.com">
						theabdullahcontact@gmail.com
					</a>
				</section>
			</article>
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
