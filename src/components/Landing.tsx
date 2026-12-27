import { useState, useEffect, type ReactNode } from "react";
import {
	ArrowDown,
	ArrowRight,
	Check,
	Pause,
	Play,
	RotateCcw,
} from "lucide-react";
import { Link } from "react-router";
import { Logo } from "./Shell";
import { StackArt } from "./StackArt";
import { Footer } from "./Policies";
const steps = [
	[
		"Collect",
		"One library for every platform.",
		"Paste a problem link after you solve it. Keep your tags and confidence private.",
	],
	[
		"Revisit",
		"Practice before you forget.",
		"Remember the solution? Extend the interval. Need help? Retry sooner without losing your place.",
	],
	[
		"Improve",
		"See what sticks.",
		"Track active days, topic recall and earned badges as your practice grows.",
	],
] as const;
export default function Landing({
	signIn,
	headerAction,
}: {
	signIn: ReactNode;
	headerAction: ReactNode;
}) {
	const [index, set] = useState(0);
	const [playing, play] = useState(
		() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const [outcome, choose] = useState("");
	useEffect(() => {
		if (!playing) return;
		const timer = setTimeout(() => {
			set((i) => (i + 1) % 3);
			choose("");
		}, 6500);
		return () => clearTimeout(timer);
	}, [index, playing]);
	return (
		<div className="landing">
			<header className="site-head row spread">
				<Logo />
				<div className="row headlinks">
					<a href="#tour">How it works</a>
					{headerAction}
				</div>
			</header>
			<main>
				{location.search.includes("deleted=1") && (
					<p role="status" className="notice">
						Your SolveSideUp account was deleted.
					</p>
				)}
				<section id="start" className="pitch">
					<div className="pitch-copy">
						<span className="kicker">
							<i /> Spaced repetition for code
						</span>
						<h1>
							You solved it
							<br />
							last month.
							<br />
							<span>
								Can you solve
								<br />
								it today?
							</span>
						</h1>
						<p>
							Save coding problems from any platform. Get a daily
							review queue that adapts to what you remember.
						</p>
						{signIn}
						<small>
							Free to use <span>·</span> Private by default
						</small>
						<small>
							By continuing you agree to our{" "}
							<Link to="/terms">Terms</Link>.<br />
							Read our <Link to="/privacy">Privacy Policy</Link>.
						</small>
					</div>
					<div className="art-wrap">
						<StackArt />
						<div className="art-caption">
							<span>01</span> Solve <ArrowRight /> <span>02</span>{" "}
							Recall <ArrowRight /> <span>03</span> Retain
						</div>
					</div>
				</section>
				<section id="tour" className="tour">
					<div className="step-row">
						{steps.map(([title], i) => (
							<button
								key={title}
								aria-pressed={index === i}
								onClick={() => {
									play(false);
									set(i);
									choose("");
								}}
							>
								<span>0{i + 1}</span>
								{title}
							</button>
						))}
						<button
							aria-label={playing ? "Pause demo" : "Play demo"}
							className="icon"
							onClick={() => play(!playing)}
						>
							{playing ? <Pause /> : <Play />}
						</button>
					</div>
					<div className="showcase" key={index}>
						<div>
							<h2>{steps[index][1]}</h2>
							<p>{steps[index][2]}</p>
						</div>
						<div className="demo">
							<div className="row spread">
								<strong>Two Sum</strong>
								<span className="chip">Easy</span>
							</div>
							{index === 0 ? (
								<>
									<div className="example-url">
										leetcode.com/problems/two-sum/
									</div>
									<div className="row spread">
										<span>Arrays · Hash table</span>
										<span className="row success">
											<Check />
											Saved
										</span>
									</div>
								</>
							) : index === 1 ? (
								<>
									<div className="demo-stages">
										{[
											"Solved",
											"1 day",
											outcome === "help"
												? "Retry"
												: "3 days",
											"7 days",
										].map((s, i) => (
											<span
												className={
													i < 2 ||
													(!!outcome && i === 2)
														? "lit"
														: ""
												}
												key={s}
											>
												{s}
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
										<div className="row">
											{["Need help", "Reviewed"].map(
												(s, i) => (
													<button
														key={s}
														className={
															i ? "" : "subtle"
														}
														onClick={() => {
															play(false);
															choose(
																i
																	? "done"
																	: "help",
															);
														}}
													>
														{s}
													</button>
												),
											)}
										</div>
									)}
								</>
							) : (
								<>
									<div className="demo-bars">
										{[
											2, 3, 1, 4, 3, 5, 6, 4, 5, 6, 5, 7,
											6, 8, 7, 8, 10, 9, 10,
										].map((n, i) => (
											<i
												key={i}
												style={{ height: n * 9 + "%" }}
											/>
										))}
									</div>
									<div className="row spread">
										<span>Arrays · 9 of 10 recalled</span>
										<span className="success">90%</span>
									</div>
								</>
							)}
						</div>
					</div>
				</section>
				<section className="outro">
					<h2>Make your next solve stick.</h2>
					<a className="button" href="#start">
						Get started{" "}
						<ArrowDown style={{ transform: "rotate(180deg)" }} />
					</a>
				</section>
			</main>
			<Footer />
		</div>
	);
}
