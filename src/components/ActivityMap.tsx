import { useState } from "react";
import { shiftDay } from "../domain/practiceDay";
import { formatDay } from "../domain/dates";
import { monday, type Attempt } from "../domain/review";
export function dailyCounts(history: Attempt[]) {
	const counts: Record<string, number> = {};
	for (const a of history)
		counts[a.practice_day] = (counts[a.practice_day] ?? 0) + 1;
	return counts;
}
export function ActivityMap({
	days,
	today,
	weeks = 53,
}: {
	days: Record<string, number>;
	today: string;
	weeks?: number;
}) {
	const [focus, set] = useState(today);
	const start = shiftDay(monday(today), (1 - weeks) * 7);
	const keys = Array.from({ length: weeks * 7 }, (_, i) => shiftDay(start, i));
	const activeDays = keys.filter((k) => days[k]).length;
	const summary = (day: string) =>
		formatDay(day) +
		" · " +
		(days[day] ?? 0) +
		" " +
		(days[day] === 1 ? "attempt" : "attempts");
	return (
		<section className="panel heat" aria-label="Practice activity">
			<div className="row spread">
				<h2>Activity</h2>
				<small>
					{activeDays} active {activeDays === 1 ? "day" : "days"}
				</small>
			</div>
			<div className="heat-scroll">
				<div className="month-tags">
					{keys
						.filter((_, i) => i % 7 === 0)
						.map((k, i) =>
							i < weeks - 2 && k.slice(-2) <= "07" ? (
								<small key={k} style={{ gridColumn: i + 1 }}>
									{formatDay(k).slice(3, 6)}
								</small>
							) : null,
						)}
				</div>
				<div className="heat-grid">
					{keys.map((k) =>
						k > today ? (
							<span key={k} />
						) : (
							<button
								key={k}
								className={"heat-" + Math.min(4, days[k] ?? 0)}
								data-today={k === today || undefined}
								style={{
									animationDelay: (keys.indexOf(k) / keys.length) * 300 + "ms",
								}}
								title={summary(k)}
								data-selected={focus === k}
								aria-label={summary(k)}
								tabIndex={focus === k ? 0 : -1}
								onKeyDown={(e) => {
									const offset = (
										{
											ArrowUp: -1,
											ArrowDown: 1,
											ArrowLeft: -7,
											ArrowRight: 7,
										} as Record<string, number>
									)[e.key];
									if (!offset) return;
									e.preventDefault();
									const el =
										e.currentTarget.parentElement?.children[
											keys.indexOf(k) + offset
										];
									if (el instanceof HTMLButtonElement) el.focus();
								}}
								onFocus={() => set(k)}
								onPointerEnter={() => set(k)}
								onClick={() => set(k)}
							/>
						),
					)}
				</div>
			</div>
			<div className="row spread">
				<small aria-live="polite">{summary(focus)}</small>
				<div className="row scale">
					<small>Less</small>
					{[0, 1, 2, 3, 4].map((i) => (
						<i key={i} className={"heat-" + i} />
					))}
					<small>More</small>
				</div>
			</div>
		</section>
	);
}
