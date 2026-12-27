import { useState, useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, Check, Pause, Play, RotateCcw } from "lucide-react";
import { Link } from "react-router";
import { Logo, Modal } from "./Shell";
import { KeyBank, ReviewIntervals } from "./KeyArt";
import { Workbench } from "./Workbench";
import { Footer } from "./Policies";

const steps = [
	[
		"Collect",
		"Keep the problem, skip the spreadsheet.",
		"Solved Two Sum on LeetCode? Paste the link and mark it solved. Your first review is due tomorrow. Your tags and confidence stay private.",
	],
	[
		"Revisit",
		"Can you solve it without a hint?",
		"Try Two Sum again on its original site. Choose how it went below. Your next review moves closer or further away.",
	],
	[
		"Improve",
		"See which topics stick.",
		"You solved nine of ten Arrays reviews without help. That’s 90% recall. Compare topics to decide what to practise next.",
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
	const ref = useRef<HTMLElement>(null);
	useEffect(() => {
		const observer = new IntersectionObserver(
			([entry]) =>
				setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.22),
			{ threshold: 0.22 },
		);
		if (ref.current) observer.observe(ref.current);
		return () => observer.disconnect();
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
		<section ref={ref} className="tour" id="tour" aria-label="How it works">
			<div className="tour-title">
				<div>
					<span className="kicker">How it works</span>
					<h2>One problem, three steps.</h2>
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
			<div className="showcase" data-stage={stage} key={stage}>
				<div>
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
	const [prompt, showPrompt] = useState(false);
	const [compact, setCompact] = useState(false);
	useEffect(() => {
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
					<a href="#play">Play Two Sum</a>
					<a href="#tour">How it works</a>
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
				<section id="start" className="pitch">
					<h1>
						Solved it once.
						<br />
						<span>Forgot it already?</span>
					</h1>
					<div className="pitch-copy">
						<p>
							Save problems from any coding site. SolveSideUp brings them back
							for review based on what you remember.
						</p>
						<div className="hero-actions">{signIn}</div>
						<small>
							By signing in you agree to the <Link to="/terms">Terms</Link>.{" "}
							<Link to="/consent">Privacy & consent</Link>
						</small>
					</div>
				</section>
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
							Come back tomorrow and try the problem from memory. Each time you
							solve it on your own, the gap gets longer. Need a hint? Try again
							the next day.
						</p>
					</div>
					<ReviewIntervals />
				</section>
				<Tour />
				<section id="faq" className="answers">
					<h2>Questions, answered.</h2>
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
					<h2>Start with one problem.</h2>
					<a className="button" href="#start">
						Get started ↑
					</a>
				</section>
			</main>
			<Footer />
		</div>
	);
}
