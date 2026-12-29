import { Story } from "./Story";
import { Decode, Chapter } from "./Decode";
import { KeyCluster, Platforms } from "./KeyMotion";
import { useState, useRef, type FormEvent } from "react";
import { CodeXml, CornerDownLeft, Link2, RotateCcw, Check } from "lucide-react";
import { formatDay } from "../domain/dates";
import { dayInZone, shiftDay } from "../domain/practiceDay";
import {
	defaultGaps,
	nextReview,
	streaks,
	type Attempt,
} from "../domain/review";
import { suggest } from "../domain/suggestion";
import { badgeGoals } from "../domain/badges";
import type { LibraryEntry } from "../domain/library";
import { Calendar } from "./ReviewTools";
import { BadgeArt, order } from "./BadgeArt";
import { PracticeWeek, StreakDial } from "./Insights";
import { SymbolMark } from "./Identity";
import { EntryList } from "./EntryList";
import { ProblemUrl, problemLink } from "./ProblemUrl";
import { ReviewPath } from "./ReviewPath";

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
	const [today] = useState(() =>
		dayInZone(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone),
	);
	const demoPanel = useRef<HTMLDivElement>(null);
	const [url, setUrl] = useState("");
	const [error, setError] = useState("");
	const [logged, setLogged] = useState<Solved>();
	const [result, record] = useState<Attempt["outcome"]>();

	const twoSum: Solved = {
		...problem(sample, today),
		personalDifficulty: "Easy",
		confidence: "High",
		languages: ["python"],
		tags: ["arrays"],
	};
	const example = logged ?? twoSum;
	const update = result
		? nextReview(example.dueDay, 0, defaultGaps, result)
		: undefined;
	const cursor = logged && result ? logged.dueDay : today;
	const examples: Solved[] = [
		{ ...example, ...update },
		{
			...problem(
				"https://codeforces.com/problemset/problem/4/A",
				shiftDay(today, -2),
			),
			title: "Codeforces 4/A",
			personalDifficulty: "Easy",
			confidence: "Medium",
			languages: ["c++"],
			tags: ["math"],
		},
		{
			...problem(
				"https://leetcode.com/problems/merge-intervals/",
				shiftDay(today, -4),
			),
			personalDifficulty: "Medium",
			confidence: "Low",
			languages: ["java"],
			tags: ["sorting"],
		},
	];
	const entries = examples.filter(
		(entry, i, all) => i === all.findIndex((e) => e.id === entry.id),
	);
	const history: Attempt[] = entries.map((e) => ({
		entry_id: e.id,
		practice_day: e.practiceDay,
		id: e.id,
		kind: "first_solve",
		outcome: "solved",
		time_zone: "UTC",
		original_due_day: null,
	}));
	if (result)
		history.push({
			entry_id: example.id,
			practice_day: example.dueDay,
			id: "review",
			kind: "review",
			outcome: result,
			time_zone: "UTC",
			original_due_day: example.dueDay,
		});
	const streak = streaks(
		history.map((a) => a.practice_day),
		cursor,
	);
	function log(event: FormEvent) {
		event.preventDefault();
		const input = problemLink(url.trim() || sample);
		if (!input.link) {
			setError(input.error);
			return;
		}
		setLogged(url.trim() ? problem(input.link.href, today) : twoSum);

		requestAnimationFrame(() =>
			demoPanel.current?.focus({ preventScroll: true }),
		);
	}
	function reset() {
		setLogged(undefined);
		record(undefined);
		setUrl("");
		requestAnimationFrame(() =>
			document.getElementById("problem-url")?.focus({ preventScroll: true }),
		);
	}
	return (
		<>
			<section className="intro" aria-labelledby="home-title">
				<div className="hero-stack">
					<small className="practice-kicker">
						<span aria-hidden="true" /> <Decode>Coding practice journal</Decode>
					</small>
					<div className="stage-type">
						<h1 id="home-title" aria-label="Solve. Recall.">
							<span>
								<Decode>Solve</Decode>.
							</span>{" "}
							<em>
								<Decode>Recall</Decode>
								<b>.</b>
							</em>
						</h1>
						<KeyCluster
							pressed={!!logged}
							onCode={() => {
								if (logged) demoPanel.current?.focus();
								else document.getElementById("problem-url")?.focus();
							}}
						/>
					</div>
					<p>
						Track coding problems across platforms. Know when to review them and
						see your progress with friends.
					</p>
					<div className="trial">
						{!logged ? (
							<form id="practice-example" noValidate onSubmit={log}>
								<label className="sr-only" htmlFor="problem-url">
									Problem URL
								</label>
								<div className="trial-field">
									<Link2 aria-hidden="true" />
									<ProblemUrl
										value={url}
										onChange={(v) => {
											setUrl(v);
											setError("");
										}}
										sample
									/>
									<button>
										{url.trim() ? "Log problem" : "Try Two Sum"}{" "}
										<CornerDownLeft />
									</button>
								</div>
								{error ? (
									<small role="alert">{error}</small>
								) : (
									<small>
										Interactive demo · No account needed. Nothing is saved.
									</small>
								)}
							</form>
						) : (
							<div
								className="review-example queue"
								ref={demoPanel}
								tabIndex={-1}
								role="group"
								aria-label="Sample review"
							>
								<div className="row spread">
									<small>
										{result ? "Practice demo" : "Tomorrow’s review"} ·{" "}
										{formatDay(logged.dueDay)}
									</small>
									<button className="flat" onClick={reset}>
										<RotateCcw />
										Start over
									</button>
								</div>
								{update ? (
									<div className="row spread result">
										<div role="status">
											<strong>
												{result === "need_help"
													? "Try again tomorrow"
													: "Next review in 3 days"}
											</strong>
											<p>
												{logged.title} · {formatDay(update.dueDay)}
											</p>
										</div>
										<button
											onClick={() => {
												record(undefined);
												demoPanel.current?.focus({ preventScroll: true });
											}}
											className="subtle"
										>
											Try another outcome
										</button>
									</div>
								) : (
									<EntryList
										entries={[logged]}
										today={logged.dueDay}
										queue
										onReview={(outcome) => {
											record(outcome);
											demoPanel.current?.focus({ preventScroll: true });
										}}
									/>
								)}
							</div>
						)}
					</div>
				</div>
				<Platforms />
			</section>
			<section id="schedule" className="spread-section paper">
				<CodeXml className="chapter-key" aria-hidden="true" />
				<div className="folio">
					<Chapter number="01" label="Spaced repetition" />
					<div className="lead-pair">
						<h2>
							<Decode>When to</Decode>{" "}
							<em>
								<Decode>review.</Decode>
							</em>
						</h2>
						<p>
							Try the problem from memory. A successful review gives you a
							longer gap. Need help? Come back tomorrow.
						</p>
					</div>
					<ReviewPath
						key={result ?? logged?.id ?? "start"}
						current={logged ? (update?.stage ?? 0) + 1 : 0}
						retry={result === "need_help"}
					/>
					<a className="return-demo" href="#start">
						{logged ? "Return to your example" : "Try your first review"} ↑
					</a>
				</div>
			</section>

			<Story
				id="journal"
				key={cursor + example.id + (result ?? "")}
				revision={cursor}
				scenes={[
					{
						name: "Library",
						description:
							"Save problems from any coding site. Keep notes, languages and tags together.",
						panel: <EntryList entries={entries} today={cursor} />,
					},
					{
						name: "Calendar",
						description:
							"See when you solved each problem and when to try it again. Pick a date to see what’s due.",
						panel: (
							<Calendar
								entries={entries}
								today={cursor}
								history={history}
								compact
							/>
						),
					},
					{
						name: "Insights",
						description:
							"Select a day to compare new solves with reviews and see how your streak is growing.",
						panel: (
							<div className="demo-insights">
								<PracticeWeek today={cursor} history={history} />
								<div className="demo-streak">
									<StreakDial {...streak} />
									<span>Current streak</span>
								</div>
							</div>
						),
					},
					{
						name: "Badges",
						description:
							"Your first solve earns First Commit. Pick a badge to see what unlocks it.",
						panel: <SampleBadges />,
					},
				]}
			/>
		</>
	);
}

function SampleBadges() {
	const [selected, select] = useState(order[0]);
	const goal = badgeGoals.find((b) => b.code === selected)!;
	return (
		<div className="demo-awards">
			<div>
				{order.slice(0, 6).map((code) => (
					<button
						key={code}
						className="flat"
						aria-label={badgeGoals.find((b) => b.code === code)?.label}
						aria-pressed={code === selected}
						onClick={() => select(code)}
					>
						<BadgeArt code={code} />
					</button>
				))}
			</div>
			<strong>{goal.label}</strong>
			<p>{goal.detail}</p>
		</div>
	);
}

const members = [
	{ handle: "vector", points: 18, follows: true },
	{ handle: "stacked", points: 6, follows: true },
	{ handle: "mod_7", points: 9, follows: false },
];
export function CommunityDemo() {
	const [preview, setPreview] = useState(0);
	// Only the demo follows the scroll. An explicit choice always wins.
	const [publicChoice, publish] = useState<boolean>();
	const shared = publicChoice ?? preview >= 1;
	const [joined, join] = useState(false);
	const [choices, follow] = useState<string[]>();
	const following = choices ?? (preview >= 2 ? ["mod_7", "vector"] : ["mod_7"]);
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
	return (
		<Story
			id="community"
			onPreview={setPreview}
			revision={[scope, board, joined, following.join(",")].join("/")}
			scenes={[
				{
					name: "Profile",
					description:
						"Start with a private journal. Try sharing a profile with your username and keep your stats private.",
					panel: (
						<>
							<div className="row spread">
								<strong className="row">
									<SymbolMark handle="bytefold" />
									<Decode>@bytefold</Decode>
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
									? "Anyone with your link can see your profile. Your stats stay private until shared."
									: "Only you can open this profile. Your journal starts private."}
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
									onClick={() => join(!joined)}
								>
									{joined ? "Joined" : "Join"} <i />
								</button>
							</div>
							{scores.map((m, i) => (
								<div
									className="board-row"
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
								Weekly points for first solves. Easy earns 1, Medium 2 and Hard
								3.
							</small>
						</>
					),
				},
			]}
		/>
	);
}
