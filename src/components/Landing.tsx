import { Decode, Chapter } from "./Decode";
import { useChapterScroll } from "./KeyMotion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Logo, Modal } from "./Shell";
import { Footer } from "./Policies";
import { PracticeDemo, CommunityDemo } from "./PracticeDemo";

export default function Landing({ signIn }: { signIn: ReactNode }) {
	const root = useRef<HTMLDivElement>(null);
	useChapterScroll(root);
	const [prompt, showPrompt] = useState(
		() =>
			location.hash === "#sign-in" ||
			new URLSearchParams(location.search).has("error") ||
			new URLSearchParams(location.hash.slice(1)).has("error"),
	);
	const start = () => showPrompt(true);
	function closePrompt() {
		showPrompt(false);
		if (location.hash === "#sign-in")
			history.replaceState(
				history.state,
				"",
				location.pathname + location.search,
			);
	}
	useEffect(() => {
		const hash = location.hash.slice(1);
		const anchor = document.getElementById(
			hash === "play" ? "start" : hash === "tour" ? "journal" : hash,
		);
		if (anchor?.closest(".landing"))
			anchor.scrollIntoView({ behavior: "instant" });
	}, []);
	return (
		<div className="landing" id="start" ref={root}>
			{/* Match the colored key to the interface while preserving its shading. */}
			<svg
				width="0"
				height="0"
				aria-hidden="true"
				style={{ position: "absolute" }}
			>
				<defs>
					<filter id="rose-cap" colorInterpolationFilters="sRGB">
						<feColorMatrix
							type="matrix"
							values=".619 .637 -.256 0 0  .437 .450 .113 0 0  .504 .519 -.023 0 0  0 0 0 1 0"
						/>
					</filter>
				</defs>
			</svg>
			<header className="site-head row spread">
				<Logo />
				<nav aria-label="Overview">
					<a href="#schedule">How it works</a>
					<a href="#journal">Journal</a>
					<a href="#community">Community</a>
					<a href="#faq">FAQ</a>
				</nav>
				<button className="subtle" onClick={start}>
					Sign in <ArrowRight />
				</button>
			</header>
			{prompt && (
				<Modal label="Sign in" close={closePrompt}>
					<div className="stack sign-prompt">
						<h2>Sign in to SolveSideUp</h2>
						<p>
							Your journal starts private. Demo activity stays out of your
							account.
						</p>
						{signIn}
						<small>
							By signing in you agree to the <Link to="/terms">Terms</Link>.{" "}
							<Link to="/consent">Privacy & consent</Link>
						</small>
					</div>
				</Modal>
			)}
			<main>
				{new URLSearchParams(location.search).get("deleted") === "1" && (
					<p role="status" className="notice">
						Your SolveSideUp account was deleted.
					</p>
				)}
				<PracticeDemo />
				<CommunityDemo />
				<section className="spread-section answers" id="faq">
					<div className="folio duo">
						<div>
							<Chapter number="04" label="FAQ" />
							<h2>
								<Decode>Common</Decode>{" "}
								<em>
									<Decode>questions.</Decode>
								</em>
							</h2>
						</div>
						<div className="questions">
							{[
								[
									"Where do I solve problems?",
									"Use LeetCode, Codeforces, CodeChef or another site you like. Paste the URL here. You can enter your own title if we don’t recognise it.",
								],
								[
									"When will I see a problem again?",
									"The default gaps are 1, 3, 7 and 14 days. An independent review advances the schedule. Need help keeps your place and suggests a retry tomorrow. You can also move a reminder or make your own plan.",
								],
								[
									"What can other people see?",
									"Your library is private. You choose whether to share a profile, selected badges, lists, activity or weekly scores. People you follow see your username.",
								],
								[
									"What else can I track?",
									"Explore your practice calendar, longest streak, recall by topic and language use. Collect twelve badges as you hit milestones.",
								],
							].map(([label, body]) => (
								<details key={label}>
									<summary>{label}</summary>
									<p>{body}</p>
								</details>
							))}
						</div>
					</div>
				</section>
				<section className="home-end folio">
					<h2>
						<Decode>Start</Decode>{" "}
						<em>
							<Decode>practicing.</Decode>
						</em>
					</h2>
					<button onClick={start}>
						Get started <ArrowRight />
					</button>
					<Link to="/consent">Privacy & consent</Link>
				</section>
			</main>
			<Footer />
		</div>
	);
}
