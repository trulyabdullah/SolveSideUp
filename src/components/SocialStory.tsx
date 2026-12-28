import { useState, type CSSProperties } from "react";
import { Check, Globe2, LockKeyhole, Plus } from "lucide-react";
import { PrintMark } from "./KeyArt";
import { useThreeChapters } from "./JournalStory";
import "./social.css";
import { portion, smooth, useScrollMotion } from "./scrollMotion";
import network from "../network.webp";

// Pull the city into frame, then move between districts as the demo changes.
function flyover(root: HTMLDivElement) {
	const city = root.querySelector<HTMLElement>(".city")!;
	let previous = "";
	return {
		paint() {
			const scene = root.getBoundingClientRect();
			const h = city.offsetHeight;
			const entry = smooth(portion(h - scene.top, 0, h));
			const journey = portion(-scene.top, 0, scene.height - h);
			const pose = entry.toFixed(3) + "/" + journey.toFixed(3);
			if (previous === pose) return;
			previous = pose;
			city.style.setProperty("--expand", String(entry));
			city.style.setProperty("--travel", String(journey));
		},
		reset() {
			city.style.removeProperty("--expand");
			city.style.removeProperty("--travel");
		},
	};
}

// The same four print marks travel from the profile to the network and rankings.
// All choices live in this example, independent of the visitor's session.
const profiles = [
	{
		handle: "bytefold",
		mark: 5,
		ink: "#baf2d6",
		points: 13,
		solves: 7,
		follower: false,
		solve: "",
	},
	{
		handle: "vector",
		mark: 0,
		ink: "#cdbfff",
		points: 18,
		solves: 10,
		follower: true,
		solve: "Binary Search",
	},
	{
		handle: "mod_7",
		mark: 3,
		ink: "#f7d295",
		points: 9,
		solves: 5,
		follower: false,
		solve: "Two Sum",
	},
	{
		handle: "stacked",
		mark: 9,
		ink: "#f2f2e8",
		points: 6,
		solves: 4,
		follower: true,
		solve: "Merge Intervals",
	},
];
const [you, ...others] = profiles;
const demoDays = [2, 0, 3, 2, 5, 1, 4];
const streak = demoDays.length - 1 - demoDays.lastIndexOf(0);
const dots = demoDays.map((count, i) => [14 + i * 70, 80 - count * 14]);
const chapters = [
	[
		"Profile",
		"Choose what you show.",
		"Your journal starts private. Flip the switch to preview your public profile, then choose whether to share stats.",
	],
	[
		"Connections",
		"Find a practice partner.",
		"Follow @vector to see shared first solves. People you follow can see your username, even with a private profile.",
	],
	[
		"Leaderboard",
		"Compare your week.",
		"First solves earn points. Easy earns one, Medium two and Hard three. Join even with a private profile.",
	],
];
const views = ["Discover", "Following", "Followers"] as const;

function ActivityTrace() {
	return (
		<div className="trace">
			<svg
				viewBox="0 0 448 94"
				role="img"
				aria-label={"Daily attempts, Monday to Sunday, " + demoDays.join(", ")}
			>
				{[10, 45, 80].map((y) => (
					<path
						key={y}
						d={"M14 " + y + "h420"}
						stroke="currentColor"
						strokeOpacity=".17"
						strokeDasharray="2 4"
					/>
				))}
				<polyline
					points={dots.map((p) => p.join(",")).join(" ")}
					fill="none"
					stroke="currentColor"
					strokeWidth="3.5"
					strokeLinejoin="round"
					pathLength="1"
				/>
				{dots.map(([x, y], i) => (
					<circle
						key={i}
						cx={x}
						cy={y}
						r="4.2"
						fill={i === 6 ? "#cdbfff" : "#1b1e22"}
						stroke="currentColor"
						strokeWidth="2.2"
					/>
				))}
			</svg>
			<div>
				{Array.from("MTWTFSS", (d, i) => (
					<span key={i}>{d}</span>
				))}
			</div>
		</div>
	);
}
export function SocialStory() {
	const flight = useScrollMotion(flyover);
	const { ref, stage, jump } = useThreeChapters();
	const [published, publish] = useState(false);
	const [stats, showStats] = useState(false);
	const [following, follow] = useState(["mod_7"]);
	const [view, show] = useState<(typeof views)[number]>("Discover");
	const [joined, join] = useState(false);
	const [friendsOnly, compare] = useState(false);
	const contacts = others.filter(
		(person) =>
			view === "Discover" ||
			(view === "Following"
				? following.includes(person.handle)
				: person.follower),
	);
	const scores = profiles
		.filter((person) =>
			person === you
				? joined
				: !friendsOnly || following.includes(person.handle),
		)
		.sort((a, b) => b.points - a.points);
	const visibleStats = !published || stats;

	const caption = [
		published
			? "People can find @bytefold by username."
			: "Only you can open this profile.",
		"Following " +
			following.length +
			" · Followers " +
			others.filter((person) => person.follower).length,
		joined
			? "Your score is visible on the weekly board."
			: "Your score is off the board.",
	][stage];
	return (
		<div ref={flight} className="network">
			<div className="city" aria-hidden="true">
				<img src={network} loading="lazy" alt="" />
			</div>
			<div className="city-title">
				<span>04 &nbsp; / &nbsp; Community</span>
				<h2>
					Practice
					<br />
					together.
				</h2>
				<a href="#community">Try the social demo ↓</a>
				{["Your profile", "Meet @vector", "Weekly rankings"].map((name, i) => (
					<button
						key={name}
						className="city-beacon"
						onClick={() => {
							jump(i);
							const destination = ref.current!;
							if (
								getComputedStyle(destination.querySelector(".journal-scene")!)
									.position !== "sticky"
							)
								destination.scrollIntoView({ behavior: "instant" });
							destination
								.querySelectorAll<HTMLButtonElement>(".chapter-picker button")
								[i].focus({ preventScroll: true });
						}}
					>
						<span aria-hidden="true">0{i + 1}</span>
						{name}
					</button>
				))}
			</div>
			<section
				ref={ref}
				className="journal-scroll social-story"
				aria-label="Community demo"
				id="community"
				style={{ "--manual": stage } as CSSProperties}
			>
				<div className="journal-scene">
					<div className="journal-info">
						<div className="kicker">Community · Interactive demo</div>
						<div className="chapter-picker">
							{chapters.map(([label], index) => (
								<button
									key={label}
									aria-label={label}
									aria-pressed={stage === index}
									// Land before a follow can change the focused row. The
									// card animates between the two views independently.
									onClick={() => jump(index, "instant")}
								>
									{label}
								</button>
							))}
						</div>
						<div className="chapter-copy" key={stage}>
							<h2>{chapters[stage][1]}</h2>
							<p>{chapters[stage][2]}</p>
						</div>
					</div>
					<figure>
						<div
							className="social-print"
							data-view={stage}
							data-published={published}
						>
							{stage === 0 && (
								<div className="social-sheet">
									<div className="pass-head">
										<b>@{you.handle}</b>
										<button
											aria-label="Public profile preview"
											role="switch"
											aria-checked={published}
											onClick={() => publish(!published)}
										>
											{published ? <Globe2 /> : <LockKeyhole />}
											{published ? "Public" : "Private"}
											<i />
										</button>
									</div>
									<div className="pass-content" data-reveal={visibleStats}>
										<div className="pass-facts" aria-hidden={!visibleStats}>
											<div>
												<strong>{streak}</strong>Day streak
											</div>
											<div>
												<strong>42</strong>Problems solved
											</div>
										</div>
										<div className="pass-cover" aria-hidden={visibleStats}>
											<LockKeyhole /> Solves and streak hidden
										</div>
									</div>
									{published ? (
										<button
											className="stat-toggle"
											role="switch"
											aria-checked={stats}
											onClick={() => showStats(!stats)}
										>
											Show solves and streak <i />
										</button>
									) : (
										<div className="trace-wrap">
											<span>Attempts · Last 7 days</span>
											<ActivityTrace />
										</div>
									)}
									{published && (
										<div className="pass-note">
											Your problem history, tags and confidence stay private.
										</div>
									)}
								</div>
							)}
							{stage === 1 && (
								<div className="social-sheet">
									<div className="pass-owner">
										@bytefold <span>· You</span>
									</div>
									<div className="social-filters">
										{views.map((v) => (
											<button
												key={v}
												aria-pressed={v === view}
												onClick={() => show(v)}
											>
												{v}
											</button>
										))}
									</div>
									{!contacts.length && (
										<p className="social-empty">
											Follow a username in Discover to start.
										</p>
									)}
								</div>
							)}
							{stage === 2 && (
								<div className="social-sheet">
									<div className="pass-head">
										<b>Weekly points</b>
										<button
											aria-label="Join demo leaderboard"
											role="switch"
											aria-checked={joined}
											onClick={() => join(!joined)}
										>
											{joined ? "Joined" : "Join"} <i />
										</button>
									</div>
									<div className="social-filters">
										{["Global", "Following"].map((v, i) => (
											<button
												key={v}
												aria-pressed={friendsOnly === !!i}
												onClick={() => compare(!!i)}
											>
												{v}
											</button>
										))}
									</div>
									{!scores.length && (
										<p className="social-empty">
											Follow a profile or join the board to compare points.
										</p>
									)}
								</div>
							)}
							{profiles.map((person, i) => {
								const isYou = person === you;
								const follows = following.includes(person.handle);
								const contact = contacts.indexOf(person);
								const rank = scores.indexOf(person);
								const hidden =
									stage === 1 ? !isYou && contact < 0 : stage === 2 && rank < 0;
								return (
									<div
										key={person.handle}
										className="social-record"
										data-hidden={hidden}
										aria-hidden={hidden || stage === 0}
										style={
											{
												"--pigment": person.ink,
												"--start": i,
												"--contact-y": isYou
													? 4
													: 32 + Math.max(0, contact) * 20,
												"--score-y": 30 + Math.max(0, rank) * 15,
												"--score": person.points / 18,
											} as CSSProperties
										}
									>
										<div className="social-key" aria-hidden="true">
											<PrintMark index={person.mark} />
										</div>
										{stage === 1 && !isYou && !hidden && (
											<div className="social-person">
												<div>
													<b>@{person.handle}</b>
													<span>
														{follows
															? "Solved " + person.solve
															: person.follower
																? "Follows you"
																: "Public profile"}
													</span>
												</div>
												<button
													aria-label={
														(follows ? "Unfollow @" : "Follow @") +
														person.handle
													}
													aria-pressed={follows}
													onClick={() =>
														follow((prev) =>
															follows
																? prev.filter((h) => h !== person.handle)
																: [...prev, person.handle],
														)
													}
												>
													{follows ? <Check /> : <Plus />}
													{follows ? "Following" : "Follow"}
												</button>
											</div>
										)}
										{stage === 2 && !hidden && (
											<div className="social-score">
												<div>
													<b>
														#{rank + 1} @{person.handle}
														{isYou ? " · You" : ""}
													</b>
													<span>{person.solves} solves</span>
													<strong>{person.points}</strong>
												</div>
												<div className="score-gauge">
													<i />
												</div>
											</div>
										)}
									</div>
								);
							})}
						</div>
						<figcaption>
							<span aria-live="polite">{caption}</span>
							<span>0{stage + 1} / 03</span>
						</figcaption>
					</figure>
				</div>
			</section>
		</div>
	);
}
