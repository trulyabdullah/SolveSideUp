import { getProblemMetadata, type LibraryEntry } from "../domain/library";
import { streaks, type Attempt } from "../domain/review";
import { useState, type PointerEvent } from "react";
import { SelectionMarker } from "./SelectionMarker";
import { formatDay } from "../domain/dates";
import { shiftDay } from "../domain/practiceDay";
import { ActivityMap, dailyCounts } from "./ActivityMap";
import { Link } from "react-router";
import { Medal, ChevronRight } from "lucide-react";
export function insights(entries: LibraryEntry[], history: Attempt[]) {
	const langs = new Map<string, number>();
	const topics = new Map<string, { won: number; total: number }>();
	const lookup = new Map(entries.map((e) => [e.id, e]));
	for (const row of history) {
		const entry = row.entry_id && lookup.get(row.entry_id);
		if (!entry) continue;
		if (row.kind === "first_solve")
			for (const language of entry.languages ?? [])
				langs.set(language, (langs.get(language) ?? 0) + 1);
		if (row.kind !== "review") continue;
		for (const topic of entry.topics?.length
			? entry.topics
			: getProblemMetadata(entry.url).topics) {
			const stat = topics.get(topic) ?? { won: 0, total: 0 };
			stat.total++;
			if (row.outcome === "solved") stat.won++;
			topics.set(topic, stat);
		}
	}
	return {
		languages: [...langs].sort(
			(a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
		),
		recall: [...topics].sort(
			([, a], [, b]) =>
				(b.total >= 5 ? b.won / b.total : -1) -
				(a.total >= 5 ? a.won / a.total : -1),
		),
	};
}
export function PracticeWeek({
	history,
	today,
}: {
	history: Attempt[];
	today: string;
}) {
	const [selected, select] = useState(today);
	const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
	function scrub(e: PointerEvent<HTMLDivElement>) {
		if (e.pointerType === "mouse" || !e.isPrimary) return;
		const chart = e.currentTarget;
		if (e.type === "pointerdown") chart.setPointerCapture(e.pointerId);
		if (!chart.hasPointerCapture(e.pointerId)) return;
		const { left, width } = chart.getBoundingClientRect();
		const index = Math.floor(((e.clientX - left) * days.length) / width);
		select(days[Math.max(0, Math.min(index, days.length - 1))]);
	}
	const counts = dailyCounts(history);
	const most = Math.max(1, ...days.map((day) => counts[day] ?? 0));
	const total = days.reduce((sum, day) => sum + (counts[day] ?? 0), 0);
	const attempts = history.filter((row) => row.practice_day === selected);
	const solves = attempts.filter((row) => row.kind === "first_solve").length;
	const reviewed = attempts.filter(
		(row) => row.kind === "review" && row.outcome === "solved",
	).length;
	const assisted = attempts.length - solves - reviewed;
	const label = (day: string) =>
		formatDay(day) +
		" · " +
		(counts[day] ?? 0) +
		(counts[day] === 1 ? " attempt" : " attempts");
	return (
		<section
			className="panel week-chart"
			aria-label="Practice in the last seven days"
		>
			<div className="row spread">
				<h2>Last 7 days</h2>
				<small>
					{total} {total === 1 ? "attempt" : "attempts"}
				</small>
			</div>
			<div className="bars" onPointerDown={scrub} onPointerMove={scrub}>
				<SelectionMarker selection={selected} />
				{days.map((day, index) => (
					<button
						key={day}
						aria-pressed={selected === day}
						aria-label={label(day)}
						onKeyDown={(event) => {
							if (event.key !== "ArrowRight" && event.key !== "ArrowLeft")
								return;
							event.preventDefault();
							const next = index + (event.key === "ArrowRight" ? 1 : -1);
							event.currentTarget.parentElement
								?.querySelectorAll("button")
								[next]?.focus();
						}}
						onClick={() => select(day)}
						onFocus={() => select(day)}
						onPointerEnter={(e) => {
							if (e.pointerType === "mouse") select(day);
						}}
					>
						<span className="bar-track" data-day={day}>
							<i
								style={{
									height: ((counts[day] ?? 0) / most) * 100 + "%",
								}}
							/>
							<b>{counts[day] ?? 0}</b>
						</span>
						{new Date(day + "T00:00Z").toLocaleDateString("en-GB", {
							weekday: "short",
							timeZone: "UTC",
						})}
					</button>
				))}
			</div>
			<div className="day-readout" aria-live="polite">
				<small>{label(selected)}</small>
				{attempts.length > 0 && (
					<div key={selected}>
						<span>
							New solves <b>{solves}</b>
						</span>
						<span>
							Reviewed <b>{reviewed}</b>
						</span>
						<span>
							Needed help <b>{assisted}</b>
						</span>
					</div>
				)}
			</div>
		</section>
	);
}

export function StreakDial({
	current,
	longest,
}: {
	current: number;
	longest: number;
}) {
	const percent = longest ? (100 * current) / longest : 0;
	return (
		<div className="streak-dial">
			<svg viewBox="0 0 200 200" aria-hidden="true" fill="none">
				<circle
					cx="100"
					cy="100"
					r="96"
					stroke="#ffffffa0"
					strokeDasharray="1 5.28"
					strokeWidth="4"
				/>
				<circle cx="100" cy="100" r="86" stroke="#ffffff33" strokeWidth="6" />
				<circle
					cx="100"
					cy="100"
					r="86"
					stroke="var(--hot)"
					strokeWidth="6"
					pathLength="100"
					transform="rotate(-90 100 100)"
					strokeDasharray="100"
					strokeDashoffset={100 - percent}
				/>
			</svg>
			<h2>
				<strong>{current}</strong> {current === 1 ? "day" : "days"}
			</h2>
		</div>
	);
}
export default function Insights({
	entries,
	today,
	history,
}: {
	entries: LibraryEntry[];
	today: string;
	history: Attempt[];
}) {
	const { languages, recall } = insights(entries, history);
	const { current, longest } = streaks(
		history.map((a) => a.practice_day),
		today,
	);
	return (
		<div className="insights-layout">
			<section className="panel summary">
				<span className="eyebrow">Current streak</span>
				<StreakDial current={current} longest={longest} />
				<p>
					Personal best · {longest} {longest === 1 ? "day" : "days"}
				</p>
				<Link to="/badges" className="button badge-shortcut">
					<Medal size={18} />
					View badges
					<ChevronRight size={16} />
				</Link>
			</section>
			<PracticeWeek key={today} history={history} today={today} />
			<section className="panel independence">
				<h2>Review outcomes</h2>
				<div className="row spread">
					{["solved", "need_help"].map((outcome, i) => (
						<div key={outcome}>
							<b>
								{
									history.filter(
										(a) => a.kind === "review" && a.outcome === outcome,
									).length
								}
							</b>{" "}
							{i ? "Needed help" : "Recalled solo"}
						</div>
					))}
				</div>
			</section>
			<ActivityMap days={dailyCounts(history)} today={today} />
			<div className="dashboard">
				<section className="panel">
					<h2>Topic recall</h2>
					<p>
						Reviews completed independently. Ranking starts at five attempts.
					</p>
					{recall.map(([topic, { won, total }]) => (
						<div key={topic} className="stat">
							<div className="row spread">
								<b>{topic}</b>
								<span>
									{won} of {total} {total < 5 ? "· unranked" : ""}
									{total >= 5 && " · " + Math.round((100 * won) / total) + "%"}
								</span>
							</div>
							<progress
								aria-label={topic + " independent reviews"}
								value={won}
								max={total}
							/>
						</div>
					))}
					{!recall.length && (
						<p className="empty">
							Complete a review with a catalog topic to see recall.
						</p>
					)}
				</section>
				<section className="panel">
					<h2>Languages</h2>
					<p>First solves by language</p>
					{languages.map(([language, count]) => (
						<div className="stat" key={language}>
							<div className="row spread">
								<b>{language}</b>
								<span>
									{count === languages[0][1] ? "Top · " : ""}
									{count}
								</span>
							</div>
							<progress
								aria-label={language + " first solves"}
								value={count}
								max={languages[0][1]}
							/>
						</div>
					))}
					{!languages.length && (
						<p className="empty">Add a language when logging a solve.</p>
					)}
				</section>
			</div>
		</div>
	);
}
