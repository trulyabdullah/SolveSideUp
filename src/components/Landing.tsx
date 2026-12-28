import {
	useState,
	useEffect,
	useRef,
	type ReactNode,
	type CSSProperties,
} from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { Link } from "react-router";
import { Logo, Modal } from "./Shell";
import { KeyBank, PrintMark, ReviewIntervals, useKeyFlight } from "./KeyArt";
import { Workbench } from "./Workbench";
import { JournalStory, SharingDemo, BadgeWheel } from "./JournalStory";
import { SocialStory } from "./SocialStory";
import { Summit } from "./Summit";
import "./story.css";
import "./scenes.css";
import "./chapters.css";
import { Footer } from "./Policies";

const steps = [
	[
		"Collect",
		"Save the problem link.",
		"Log Two Sum today. Your first review is due tomorrow.",
	],
	[
		"Revisit",
		"Try it without a hint.",
		"Pick an outcome to see when Two Sum comes back.",
	],
	[
		"Improve",
		"See which topics stick.",
		"Nine of ten Arrays reviews without help means 90% recall.",
	],
] as const;
function Tour() {
	const [stage, select] = useState(0);
	const [playing, play] = useState(
		() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const [manual, setManual] = useState(!playing);
	const [visible, setVisible] = useState(false);
	const [outcome, choose] = useState("");
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		function updatePreference() {
			if (motion.matches) {
				play(false);
				setManual(true);
			}
		}
		motion.addEventListener("change", updatePreference);
		const observer = new IntersectionObserver(
			([entry]) =>
				setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.5),
			{ threshold: 0.5 },
		);
		if (ref.current) observer.observe(ref.current);
		return () => {
			observer.disconnect();
			motion.removeEventListener("change", updatePreference);
		};
	}, []);
	const running = playing && visible;
	function change(i: number) {
		select(i);
		choose("");
	}
	function showStep(i: number) {
		setManual(true);
		play(false);
		change(i);
	}
	return (
		<section
			className="tour"
			data-step={stage}
			id="tour"
			aria-label="How it works"
		>
			<div className="tour-title">
				<div>
					<span className="kicker">How it works</span>
					<h2>
						One problem.
						<br />
						Three steps.
					</h2>
				</div>
				<button
					className="icon"
					aria-label={playing ? "Pause demo" : "Play demo"}
					onClick={() => {
						setManual(false);
						play(!playing);
					}}
				>
					{playing ? <Pause /> : <Play />}
				</button>
			</div>
			<div className="step-row">
				{steps.map(([name], i) => (
					<button
						key={name}
						aria-pressed={i === stage}
						onClick={() => showStep(i)}
					>
						{" "}
						<span>0{i + 1}</span> {name}
						{stage === i && (
							<i
								className={manual ? "selected-step" : "timed"}
								data-running={running}
								style={{
									animationPlayState: running ? "running" : "paused",
								}}
								onAnimationEnd={() => {
									if (running) change((stage + 1) % steps.length);
								}}
							/>
						)}
					</button>
				))}
			</div>
			<div ref={ref} className="showcase" data-stage={stage}>
				<div className="demo-copy" key={stage}>
					<h3>{steps[stage][1]}</h3>
					<p>{steps[stage][2]}</p>
				</div>
				<div className="demo" onFocus={() => play(false)}>
					<div className="row spread">
						<strong>Two Sum</strong>
						<span className="chip">Easy</span>
					</div>
					{stage === 0 ? (
						<>
							<div className="example-url">leetcode.com/problems/two-sum/</div>
							<div className="row spread">
								<span>Arrays · Hash table</span>
								<span className="row success">
									<Check />
									Saved
								</span>
							</div>
							<button onClick={() => showStep(1)}>
								Try a review <ArrowRight />
							</button>
						</>
					) : stage === 1 ? (
						<>
							<div className="demo-stages">
								{[
									"Solved",
									"1 day",
									outcome === "help" ? "Retry" : "3 days",
									"7 days",
								].map((label, i) => (
									<span
										key={label}
										className={i < 2 || (outcome && i === 2) ? "lit" : ""}
									>
										{label}
									</span>
								))}
							</div>
							{outcome ? (
								<div className="row spread">
									<b role="status">
										{outcome === "help"
											? "Try again tomorrow"
											: "Review again in 3 days"}
									</b>
									<button
										className="icon"
										aria-label="Reset demo"
										onClick={() => choose("")}
									>
										<RotateCcw />
									</button>
								</div>
							) : (
								<div className="review-buttons">
									<button
										className="subtle"
										onClick={() => {
											play(false);
											choose("help");
										}}
									>
										Need help
									</button>
									<button
										onClick={() => {
											play(false);
											choose("done");
										}}
									>
										Reviewed
									</button>
								</div>
							)}
						</>
					) : (
						<>
							<div className="demo-bars" aria-hidden="true">
								{[
									2, 3, 1, 4, 3, 5, 6, 4, 5, 6, 5, 7, 6, 8, 7, 8, 10, 9, 10,
								].map((n, i) => (
									<i key={i} style={{ height: n * 9 + "%" }} />
								))}
							</div>
							<div className="row spread">
								<span>Arrays · 9 of 10 recalled</span>
								<b className="success">90%</b>
							</div>
						</>
					)}
				</div>
			</div>
		</section>
	);
}
export default function Landing({ signIn }: { signIn: ReactNode }) {
	const flight = useKeyFlight();
	const [prompt, showPrompt] = useState(false);
	const [compact, setCompact] = useState(false);
	useEffect(() => {
		// The initial anchor may arrive while AuthGate is still checking the session.
		const anchor = document.getElementById(window.location.hash.slice(1));
		if (anchor?.matches(".landing section"))
			anchor.scrollIntoView({ behavior: "instant" });
		function updateHeader() {
			setCompact(window.scrollY > 96);
		}
		updateHeader();
		window.addEventListener("scroll", updateHeader, { passive: true });
		return () => window.removeEventListener("scroll", updateHeader);
	}, []);
	return (
		<div className="landing">
			<header className={"site-head row spread" + (compact ? " compact" : "")}>
				<Logo />
				<nav className="row headlinks" aria-label="Overview">
					<a href="#play">Play</a>
					<a href="#tour">How it works</a>
					<a className="journal-link" href="#journal">
						Journal
					</a>
					<a className="social-link" href="#community">
						Community
					</a>
					<a href="#faq">FAQ</a>
				</nav>
				<button className="button subtle" onClick={() => showPrompt(true)}>
					Sign in <ArrowRight />
				</button>
			</header>
			{prompt && (
				<Modal label="Sign in" close={() => showPrompt(false)}>
					<div className="stack sign-prompt">
						<h2>Sign in to SolveSideUp</h2>
						<p>
							Google confirms your identity. Your journal stays private until
							you choose what to share.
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
				{location.search.includes("deleted=1") && (
					<p role="status" className="notice">
						Your SolveSideUp account was deleted.
					</p>
				)}
				<Summit signIn={signIn} />
				<div ref={flight} className="key-journey">
					<div className="arcade-title">
						<span>01 &nbsp; / &nbsp; Try a problem</span>
						<h2>Two Sum</h2>
						<span>Choose two numbers</span>
					</div>
					<section
						className="playground"
						id="play"
						aria-label="Two Sum playground"
					>
						<KeyBank side="left" />
						<Workbench />
						<KeyBank side="right" />
					</section>
					<section className="method">
						<div className="method-intro">
							<div className="kicker">Spaced repetition</div>
							<h2>
								What happens after <span>“Accepted”?</span>
							</h2>
							<p>
								Come back tomorrow and try the problem from memory. Each time
								you solve it on your own, the gap gets longer. Need a hint? Try
								again the next day.
							</p>
						</div>
						<ReviewIntervals />
					</section>
				</div>
				<Tour />
				<JournalStory />
				<SharingDemo />
				<SocialStory />
				<BadgeWheel />
				<section id="faq" className="answers">
					<h2>
						FAQ<span>.</span>
					</h2>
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
				</section>
				<section className="outro">
					<div className="imprint" aria-hidden="true">
						{Array.from({ length: 10 }, (_, index) => (
							<span
								key={index}
								style={{ "--place": (index % 5) - 2 } as CSSProperties}
							>
								<PrintMark index={index} />
							</span>
						))}
					</div>
					<h2>
						Start with
						<br />
						one problem.
					</h2>
					<a className="button" href="#start">
						Get started <ArrowRight aria-hidden="true" />
					</a>
				</section>
			</main>
			<Footer />
		</div>
	);
}
