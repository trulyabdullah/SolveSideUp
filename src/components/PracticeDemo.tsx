import { ReviewPath } from "./ReviewPath";
import { useState, useEffect } from "react";
import { Check, ArrowDown } from "lucide-react";
import { CoolingCurve, SignalField } from "./Heat";
import { SelectionMarker, TabPanel } from "./SelectionMarker";
import { delayMotion, transition } from "./transition";
import { QueueRow, type Grade } from "./QueueRow";
import { formatDay } from "../domain/dates";
import { dayInZone, shiftDay } from "../domain/practiceDay";
import { SymbolMark } from "./Identity";
import { nextReview, defaultGaps } from "../domain/review";
import { problemLink } from "./ProblemUrl";
import { suggest } from "../domain/suggestion";
import type { LibraryEntry } from "../domain/library";
type Solved = Extract<LibraryEntry, { status: "solved" }>;
const sample = "https://leetcode.com/problems/two-sum/";
function problem(url: string, day: string): Solved {
	return {
		id: url,
		title: suggest(url)?.title || new URL(url).hostname,
		url,
		practiceDay: day,
		loggedAt: day + "T12:00:00Z",
		status: "solved",
		tags: [],
		personalDifficulty: "Unknown",
		confidence: "Unrated",
		dueDay: shiftDay(day, defaultGaps[0]),
	};
}

function Sections({
	label,
	items,
	selected,
	select,
}: {
	label: string;
	items: string[];
	selected: string;
	select: (v: string) => void;
}) {
	return (
		<div role="group" aria-label={label} className="section-tabs">
			<SelectionMarker selection={selected} />
			{items.map((name) => (
				<button
					type="button"
					key={name}
					aria-pressed={selected === name}
					onClick={() => select(name)}
				>
					{name}
				</button>
			))}
		</div>
	);
}

export function PracticeDemo() {
	const [first] = useState(() => {
		try {
			return !sessionStorage.getItem("ssu-curve-seen");
		} catch {
			return true;
		}
	});
	useEffect(() => {
		try {
			sessionStorage.setItem("ssu-curve-seen", "1");
		} catch {
			/* optional */
		}
	}, []);
	const [today] = useState(() =>
		dayInZone(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone),
	);
	const [url, type] = useState(""),
		[example, select] = useState(() => problem(sample, shiftDay(today, -1)));
	const [error, warn] = useState(""),
		[graded, grade] = useState<Grade>(),
		[busy, setBusy] = useState(false);
	const next = graded ? nextReview(today, 0, defaultGaps, graded) : null;
	return (
		<>
			<section
				className={"instrument" + (first ? " first-visit" : "")}
				aria-labelledby="home-title"
			>
				<div className="hero-text">
					<div className="instrument-label">
						<i />
						Coding practice journal
					</div>
					<h1 id="home-title">
						Solve it.
						<svg aria-hidden="true" viewBox="0 0 140 82">
							{Array.from({ length: 24 }, (_, i) => {
								const h =
									36 *
									Math.sin((Math.PI * i) / 24) ** 2 *
									(0.6 + 0.4 * Math.cos(0.59 * i));
								return (
									<rect
										key={i}
										x={i * 6}
										width={4}
										y={40 - h}
										height={2 + 2 * h}
										fill={
											["#5b4bff", "#b23be0", "#ff3d6e", "#ff7a1a", "#ffe45c"][
												Math.floor(i / 5)
											]
										}
									/>
								);
							})}
						</svg>{" "}
						Recall it.
					</h1>
					<p>
						Track coding problems across platforms. Review them before they go
						cold.
					</p>
					<a className="demo-jump" href="#journal">
						Try a review <ArrowDown size={16} />
					</a>
				</div>
				<CoolingCurve grade={graded} />
			</section>
			<section className="demo-queue" id="journal">
				<div className="instrument-label">01 / Interactive demo</div>
				<div className="row spread">
					<h2>{graded ? "Review logged." : "One problem due."}</h2>
					<span className="demo-label">Sample data</span>
				</div>
				<p>
					{graded
						? "Compare the next review date with the other outcome."
						: "Could you solve it again without hints? Grade the review to see what changes."}
				</p>
				{!graded ? (
					<QueueRow
						entry={example}
						value={50}
						today={today}
						grade={async (action, confirmed) => {
							confirmed();
							setBusy(true);
							await delayMotion(1220);
							grade(action);
							setBusy(false);
							return true;
						}}
					/>
				) : (
					<div className="demo-answer" role="status">
						<div>
							<strong>{example.title}</strong>
							<p>
								{graded === "solved"
									? "Recalled · Next review in 3 days"
									: "Needed help · Try again tomorrow"}{" "}
								· {formatDay(next!.dueDay)}
							</p>
						</div>
						<button className="subtle" onClick={() => grade(undefined)}>
							Try another outcome
						</button>
					</div>
				)}
				<details className="try-url">
					<summary>Try your own problem link</summary>
					<form
						className="row"
						onSubmit={(e) => {
							e.preventDefault();
							const check = problemLink(url.trim() || sample);
							if (!check.link) {
								warn(check.error);
								return;
							}
							select(problem(check.link.href, shiftDay(today, -1)));
							grade(undefined);
							warn("");
						}}
					>
						<input
							type="url"
							value={url}
							aria-label="Problem URL"
							placeholder={sample}
							onChange={(e) => type(e.target.value)}
						/>
						<button disabled={busy} className="subtle">
							{url ? "Use link" : "Try Two Sum"}
						</button>
					</form>
					{error && <p role="alert">{error}</p>}
					<small>This demo stays in this tab. Reload to reset.</small>
				</details>
			</section>
			<section id="schedule" className="manual-section">
				<div>
					<div className="instrument-label">02 / Features</div>
					<h2>
						From solve
						<br />
						to recall.
					</h2>
					<ReviewPath
						key={graded}
						current={graded === "solved" ? 2 : 1}
						retry={graded === "need_help"}
					/>
				</div>
				<dl className="specs">
					{[
						[
							"Library",
							"Save any problem link. Sort by heat, platform or next review. Filter by topic, tag or language.",
						],
						[
							"Reviews",
							"Revisit after 1, 3, 7 and 14 days or set your own intervals. Get a shorter retry after a hint.",
						],
						[
							"Stats",
							"Track streaks, languages and recall by topic. See which problems needed help.",
						],
						[
							"Lists",
							"Group problems by goal. Keep lists private or share a link.",
						],
						[
							"Friends",
							"Follow usernames, share first solves and compare weekly points. Choose what your profile shows.",
						],
					].map(([name, detail]) => (
						<div key={name}>
							<dt>{name}</dt>
							<dd>{detail}</dd>
						</div>
					))}
				</dl>
			</section>
		</>
	);
}
const members = [
	{ handle: "vector", points: 18, follows: true },
	{ handle: "stacked", points: 6, follows: true },
	{ handle: "mod_7", points: 9, follows: false },
];
export function CommunityDemo() {
	const [tab, choose] = useState("Profile");
	const [shared, publish] = useState(false);
	const [joined, join] = useState(false);
	const [following, follow] = useState(["mod_7"]);
	const [scope, filter] = useState("Discover");
	const [board, rank] = useState("Global");
	const people = members.filter(
		(m) =>
			scope === "Discover" ||
			(scope === "Following" ? following.includes(m.handle) : m.follows),
	);
	const scores = [
		...members.filter(
			(m) => board === "Global" || following.includes(m.handle),
		),
		...(joined ? [{ handle: "bytefold", points: 12 }] : []),
	].sort((a, b) => b.points - a.points);
	const scenes = [
		{
			name: "Profile",
			description:
				"Start with a private journal. Try sharing a profile with your username and keep your stats private.",
			panel: (
				<>
					<div className="row spread">
						<strong className="row">
							<SymbolMark handle="bytefold" />
							@bytefold
						</strong>
						<button
							className="subtle"
							role="switch"
							aria-label="Public profile"
							aria-checked={shared}
							onClick={() => publish(!shared)}
						>
							{shared ? "Public" : "Private"}
							<i />
						</button>
					</div>
					<div className="practice-numbers">
						{[
							[42, "Solved"],
							[5, "Day streak"],
							[following.length, "Following"],
							[2, "Followers"],
						].map(([n, name]) => (
							<div key={name}>
								<strong data-count={n}>{n}</strong>
								<small>{name}</small>
							</div>
						))}
					</div>
					<small role="status">
						{shared
							? "Anyone with your link can see your profile. Stats stay private."
							: "Only you can open this profile. Your journal stays private."}
					</small>
				</>
			),
		},
		{
			name: "Connections",
			description:
				"Find a practice partner by username. Follow @vector to keep up with shared solves.",
			panel: (
				<>
					<Sections
						label="Profiles"
						items={["Discover", "Following", "Followers"]}
						selected={scope}
						select={filter}
					/>
					{people.map(({ handle, follows }) => {
						const active = following.includes(handle);
						return (
							<div
								key={handle}
								className="person row spread"
								data-handle={handle}
							>
								<div className="row">
									<SymbolMark handle={handle} />
									<strong>@{handle}</strong>
									{follows && <small>Follows you</small>}
								</div>
								<button
									className={active ? "flat" : "subtle"}
									aria-label={(active ? "Unfollow @" : "Follow @") + handle}
									onClick={() =>
										follow(
											active
												? following.filter((h) => h !== handle)
												: [...following, handle],
										)
									}
								>
									{active ? (
										<>
											<Check />
											Following
										</>
									) : (
										"Follow"
									)}
								</button>
							</div>
						);
					})}
					{!people.length && (
						<p>Follow a profile in Discover to see it here.</p>
					)}
					<small>
						Following {following.length} · Profiles you follow see your
						username.
					</small>
				</>
			),
		},
		{
			name: "Leaderboard",
			description:
				"Compare weekly points with friends or everyone. Join the sample board to see where you’d rank.",
			panel: (
				<>
					<div className="row spread">
						<Sections
							label="Weekly rankings"
							items={["Global", "Following"]}
							selected={board}
							select={rank}
						/>
						<button
							role="switch"
							aria-label="Join leaderboard"
							aria-checked={joined}
							className="subtle"
							onClick={() => transition(() => join(!joined))}
						>
							{joined ? "Joined" : "Join"} <i />
						</button>
					</div>
					{scores.map((m, i) => (
						<div
							className="board-row"
							style={{ viewTransitionName: "race-" + m.handle }}
							data-handle={m.handle}
							key={m.handle}
							data-self={m.handle === "bytefold"}
						>
							<small>{i + 1}</small>
							<strong>@{m.handle}</strong>
							<span>
								<i style={{ width: (m.points / 18) * 100 + "%" }} />
							</span>
							<small>{m.points} pts</small>
						</div>
					))}
					<small>
						Weekly points for first solves. Easy earns 1, Medium 2 and Hard 3.
					</small>
				</>
			),
		},
	];
	const current = scenes.find((s) => s.name === tab)!;
	return (
		<section id="community" className="network-section">
			<h2>
				Practice <span className="sr-only">together.</span>
			</h2>
			<SignalField />
			<div className="network-strip">
				<div>
					<div className="instrument-label">03 / Friends demo</div>
					<p>{current.description}</p>
				</div>
				<div>
					<Sections
						label="Community demo"
						items={scenes.map((s) => s.name)}
						selected={tab}
						select={choose}
					/>
					<TabPanel index={scenes.indexOf(current)}>
						<div className="people tab-rows" key={tab}>
							{current.panel}
						</div>
					</TabPanel>
				</div>
			</div>
		</section>
	);
}
