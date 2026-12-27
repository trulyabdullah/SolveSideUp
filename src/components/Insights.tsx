import { getProblemMetadata, type LibraryEntry } from "../domain/library";
import { streaks, type Attempt } from "../domain/review";
import { useState } from "react";
import { formatDay } from "../domain/dates";
import { shiftDay } from "../domain/practiceDay";
import { dailyCounts } from "./ActivityMap";
import { Link } from "react-router";
import { Medal, ChevronRight } from "lucide-react";
export function insights(entries: LibraryEntry[], history: Attempt[]) {
	const langs = new Map<string, number>();
	const topics = new Map<string, { won: number; total: number }>();
	const lookup = new Map(entries.map((e) => [e.id, e]));
	for (const row of history) {
		const entry = lookup.get(row.entry_id);
		if (!entry) continue;
		if (row.kind === "first_solve" && entry.language)
			langs.set(entry.language, (langs.get(entry.language) ?? 0) + 1);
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
function PracticeWeek({
	history,
	today,
}: {
	history: Attempt[];
	today: string;
}) {
	const [selected, select] = useState(today);
	const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
	const counts = dailyCounts(history);
	const most = Math.max(1, ...days.map((day) => counts[day] ?? 0));
	const total = days.reduce((sum, day) => sum + (counts[day] ?? 0), 0);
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
			<div className="bars">
				{days.map((day) => (
					<button
						key={day}
						aria-pressed={selected === day}
						aria-label={label(day)}
						onClick={() => select(day)}
						onFocus={() => select(day)}
						onPointerEnter={() => select(day)}
					>
						<span>
							<i style={{ height: ((counts[day] ?? 0) / most) * 100 + "%" }} />
						</span>
						{new Date(day + "T00:00Z").toLocaleDateString("en-GB", {
							weekday: "short",
							timeZone: "UTC",
						})}
					</button>
				))}
			</div>
			<small aria-live="polite">{label(selected)}</small>
		</section>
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
		<div className="stack">
			<section className="panel summary">
				<span className="eyebrow">Current streak</span>
				<h2>
					{current} {current === 1 ? "day" : "days"}
				</h2>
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
								</span>
							</div>
							<progress value={won} max={total} />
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
						<div className="row spread stat" key={language}>
							<b>{language}</b>
							<span>
								{count === languages[0][1] ? "Top · " : ""}
								{count}
							</span>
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
