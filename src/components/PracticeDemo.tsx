import { useState, useRef, type FormEvent } from "react";
import { ArrowRight, Link2, RotateCcw, Check } from "lucide-react";
import { formatDay } from "../domain/dates";
import { dayInZone, shiftDay } from "../domain/practiceDay";
import { defaultGaps, nextReview, type Attempt } from "../domain/review";
import { suggest } from "../domain/suggestion";
import { badgeGoals } from "../domain/badges";
import type { LibraryEntry } from "../domain/library";
import { Calendar } from "./ReviewTools";
import { BadgeArt, order } from "./BadgeArt";
import { PracticeWeek } from "./Insights";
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
	const [view, choose] = useState("Library");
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
	function log(event: FormEvent) {
		event.preventDefault();
		const input = problemLink(url.trim() || sample);
		if (!input.link) {
			setError(input.error);
			return;
		}
		setLogged(url.trim() ? problem(input.link.href, today) : twoSum);
		choose("Library");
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
				<h1 id="home-title">
					Remember what you solve<span>.</span>
				</h1>
				<p>
					Track coding problems from any site, review them at the right time and
					see your progress alongside friends.
				</p>
				<div className="trial">
					{!logged ? (
						<form noValidate onSubmit={log}>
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
									{url.trim() ? "Log problem" : "Try Two Sum"} <ArrowRight />
								</button>
							</div>
							{error ? (
								<small role="alert">{error}</small>
							) : (
								<small>
									Live demo · Try a sample or paste your own link. Nothing is
									saved.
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
				<ReviewPath
					key={result ?? logged?.id ?? "start"}
					current={logged ? (update?.stage ?? 0) + 1 : 0}
					retry={result === "need_help"}
				/>
			</section>
			<section className="home-section" id="journal">
				<h2>Your practice journal.</h2>
				<p>See how your reviews, activity and milestones fit together.</p>
				<Sections
					label="Journal demo"
					items={["Library", "Calendar", "Insights", "Badges"]}
					selected={view}
					select={choose}
				/>
				<div
					className="sample-view"
					key={view + cursor + example.id + (result ?? "")}
				>
					{view === "Library" ? (
						<EntryList entries={entries} today={cursor} />
					) : view === "Calendar" ? (
						<Calendar
							entries={entries}
							today={cursor}
							history={history}
							compact
						/>
					) : view === "Insights" ? (
						<PracticeWeek today={cursor} history={history} />
					) : (
						<SampleBadges />
					)}
				</div>
			</section>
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
	{ handle: "mod_7", points: 9, follows: false },
	{ handle: "stacked", points: 6, follows: true },
];
export function CommunityDemo() {
	const [view, select] = useState("Profile");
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
	return (
		<section className="home-section" id="community">
			<h2>Practice together.</h2>
			<p>
				Try sharing a sample profile, following friends and comparing weekly
				scores.
			</p>
			<Sections
				label="Community demo"
				items={["Profile", "Connections", "Leaderboard"]}
				selected={view}
				select={select}
			/>
			<div className="sample-view people" key={view}>
				{view === "Profile" ? (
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
									<strong>{n}</strong>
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
				) : view === "Connections" ? (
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
								<div key={handle} className="person row spread">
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
						<small>Profiles you follow can see your username.</small>
					</>
				) : (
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
				)}
			</div>
		</section>
	);
}
