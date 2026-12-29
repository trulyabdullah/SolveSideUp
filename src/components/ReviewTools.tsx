import { useState, type MouseEventHandler } from "react";
import { SelectionMarker } from "./SelectionMarker";
import {
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	SlidersHorizontal,
} from "lucide-react";
import type { LibraryEntry } from "../domain/library";
import {
	confidenceOptions,
	personalDifficultyOptions,
} from "../domain/library";
import SelectField from "../SelectField";
import { LabelInput } from "./LabelInput";
import { parseTags } from "../domain/library";
import {
	defaultGaps,
	daysBetween,
	parseGaps,
	planDates,
	nextReview,
	type Attempt,
	type ReviewAction,
} from "../domain/review";
import { shiftDay } from "../domain/practiceDay";
import type { ReviewChange } from "../lib/reviews";

import { formatDay } from "../domain/dates";
type ReviewProps = {
	tagOptions: string[];
	languageOptions: string[];
	today: string;
	entries: LibraryEntry[];
	busy: boolean;
	onChange: (c: ReviewChange) => Promise<boolean>;
	error: string;
};
export function ReviewTools({
	tagOptions,
	languageOptions,
	entry,
	action,
	today,
	entries,
	onChange,
	busy,
	error,
	close,
}: ReviewProps & {
	entry?: LibraryEntry;
	action: ReviewAction;
	close: () => void;
}) {
	const [mode, setMode] = useState(action);
	const [tags, setTags] = useState(entry?.tags.join(", ") ?? "");
	const [languages, setLanguages] = useState(
		entry?.languages?.join(", ") ?? "",
	);
	const [confirmed, setConfirmed] = useState(false);
	const [personalDifficulty, setDifficulty] = useState(
		entry?.personalDifficulty ?? "Unknown",
	);
	const [confidence, setConfidence] = useState(
		entry?.confidence ?? "Unrated",
	);
	const [selected, setSelected] = useState(
		entry ? [entry.id] : ([] as string[]),
	);
	const solved = entry?.status === "solved" ? entry : null;
	const [gaps, setGaps] = useState((solved?.gaps ?? defaultGaps).join(", "));
	const edited = parseGaps(gaps);
	const plan = mode === "plan" ? edited : (solved?.gaps ?? defaultGaps);
	const [stage, setStage] = useState(
		mode === "plan" ? 0 : (solved?.stage ?? 0),
	);
	const [date, setDate] = useState("");
	const chooseStage = mode === "resume" || mode === "plan";
	const pick = chooseStage || mode === "move" || mode === "need_help";
	const suggested = shiftDay(today, chooseStage ? (plan?.[stage] ?? 1) : 1);
	const targets = entries.filter((e) => selected.includes(e.id));
	const canApply =
		(mode !== "delete" || confirmed) &&
		(mode === "plan" ? targets.length > 0 : !!entry) &&
		!!plan &&
		stage < plan.length;
	const descriptions: Record<ReviewAction, string> = {
		ratings: "Edit personal ratings",
		labels: "Edit tags and languages",
		delete: "Delete problem",
		solved: "Reviewed independently",
		need_help: "Need help",
		plan: "Custom plan",
		move: "Move reminder",
		pause: "Pause reminders",
		resume: "Resume reviews",
		restart: "Restart cycle",
		archive: "Archive problem",
		restore: "Restore problem",
	};
	const available: ReviewAction[] = entry?.archived
		? ["restore"]
		: solved
			? [
					...(solved.paused
						? ["resume" as const]
						: ["move" as const, "pause" as const]),
					"restart",
					"plan",
					"archive",
				]
			: ["archive"];
	if (entry && !entry.archived) available.push("ratings");
	if (entry) available.push("labels", "delete");
	const controls = !["solved", "need_help"].includes(mode) && entry;
	return (
		<form
			className="stack"
			onSubmit={async (e) => {
				e.preventDefault();
				if (!canApply) return;
				if (
					await onChange({
						action: mode,
						labels:
							mode === "labels"
								? {
										tags: parseTags(tags),
										languages: parseTags(languages),
									}
								: undefined,
						targets:
							mode === "plan" ? targets : entry ? [entry] : [],
						ratings:
							mode === "ratings"
								? { personalDifficulty, confidence }
								: undefined,
						date: pick ? date || suggested : undefined,
						stage: chooseStage ? stage : undefined,
						gaps:
							mode === "plan" ? (edited ?? undefined) : undefined,
					})
				)
					close();
			}}
		>
			<h2>{entry?.title ?? "Customize intervals"}</h2>
			{controls ? (
				<label>
					Action
					<select
						value={mode}
						onChange={(e) => {
							setMode(e.target.value as ReviewAction);
							setConfirmed(false);
							setStage(
								e.target.value === "plan"
									? 0
									: (solved?.stage ?? 0),
							);
							setDate("");
						}}
					>
						{available.map((a) => (
							<option value={a} key={a}>
								{descriptions[a]}
							</option>
						))}
					</select>
				</label>
			) : (
				entry && (
					<>
						<a
							href={entry.url}
							target="_blank"
							rel="noopener noreferrer"
						>
							Open problem ↗
						</a>
						<SelectField
							id="review-outcome"
							label="How did it go?"
							options={["solved", "need_help"] as const}
							optionLabels={descriptions}
							value={mode === "solved" ? "solved" : "need_help"}
							onChange={setMode}
						/>
					</>
				)
			)}
			{mode === "plan" && (
				<>
					<label>
						Day gaps, separated by commas
						<input
							value={gaps}
							onChange={(e) => {
								setGaps(e.target.value);
								setStage(0);
								setDate("");
							}}
						/>
					</label>
					{edited ? (
						<p>
							From today ·{" "}
							{planDates(today, edited)
								.map((d) => formatDay(d))
								.join(" → ")}
						</p>
					) : (
						<p role="alert">
							Use 1–24 whole numbers from 1 to 3650.
						</p>
					)}
					<fieldset className="scroll">
						<legend>Apply this version to</legend>
						{entries
							.filter((e) => !e.archived && e.status === "solved")
							.map((e) => (
								<label key={e.id}>
									<input
										type="checkbox"
										checked={selected.includes(e.id)}
										onChange={() =>
											setSelected(
												selected.includes(e.id)
													? selected.filter(
															(id) => id !== e.id,
														)
													: [...selected, e.id],
											)
										}
									/>
									{e.title}
								</label>
							))}
					</fieldset>
					<small>
						Selected entries will be active. Previous attempts stay
						on your calendar.
					</small>
				</>
			)}
			{chooseStage && plan && (
				<label>
					Stage
					<select
						value={stage}
						onChange={(e) => {
							setStage(Number(e.target.value));
							setDate("");
						}}
					>
						{plan.map((gap, i) => (
							<option key={i} value={i}>
								Stage {i + 1} · {gap} days
							</option>
						))}
					</select>
				</label>
			)}
			{mode === "need_help" && (
				<p>
					This attempt counts. Stay at the same stage and try again
					tomorrow or choose a later date.
				</p>
			)}
			{mode === "solved" && plan && (
				<p>
					Record an independent review for today. Your next review
					will be on{" "}
					{formatDay(nextReview(today, stage, plan, "solved").dueDay)}
					.
				</p>
			)}
			{mode === "labels" && (
				<>
					<LabelInput
						id="edit-tags"
						label="Private tags"
						value={tags}
						onChange={setTags}
						choices={tagOptions}
					/>
					<LabelInput
						id="edit-languages"
						label="Programming languages"
						value={languages}
						onChange={setLanguages}
						choices={languageOptions}
					/>
				</>
			)}
			{mode === "delete" && (
				<>
					<p>
						Remove this problem, reminders and list entries
						permanently. Past solves, reviews and earned badges
						stay. Empty published lists become private.
					</p>
					<label className="row">
						<input
							type="checkbox"
							checked={confirmed}
							onChange={(e) => setConfirmed(e.target.checked)}
						/>
						I understand this can’t be undone
					</label>
				</>
			)}
			{mode === "ratings" && (
				<>
					<SelectField
						id="edit-difficulty"
						label="Personal difficulty"
						options={personalDifficultyOptions}
						value={personalDifficulty}
						onChange={setDifficulty}
					/>
					<SelectField
						id="edit-confidence"
						label="Confidence"
						options={confidenceOptions}
						value={confidence}
						onChange={setConfidence}
					/>
					<small>
						These ratings are private and have no effect on weekly
						points.
					</small>
				</>
			)}
			{mode === "restart" && (
				<p>
					Return to the first interval. Your previous attempts stay on
					the calendar.
				</p>
			)}
			{mode === "pause" && (
				<p>Hide this review from Today until you resume.</p>
			)}
			{mode === "move" && (
				<p>Moving the reminder does not log an attempt.</p>
			)}
			{mode === "archive" && (
				<p>
					Hide this problem and its reminders. Restore it from Library
					at any time.
				</p>
			)}
			{pick && (
				<label>
					{mode === "need_help" ? "Retry date" : "Next review"}
					<span className="date-picker">
						<span aria-hidden="true">
							{formatDay(date || suggested)}
						</span>
						<input
							type="date"
							aria-label={
								mode === "need_help"
									? "Retry date"
									: "Next review"
							}
							min={
								mode === "need_help"
									? shiftDay(today, 1)
									: today
							}
							value={date || suggested}
							onChange={(e) => setDate(e.target.value)}
							required
						/>
					</span>
				</label>
			)}
			{error && <p role="alert">{error}</p>}
			<button disabled={busy || !canApply}>
				{busy
					? "Saving…"
					: mode === "delete"
						? "Delete problem"
						: mode === "plan"
							? "Apply plan"
							: mode === "solved" || mode === "need_help"
								? "Record review"
								: "Save changes"}
			</button>
		</form>
	);
}

export function Calendar({
	today,
	entries,
	history,
	compact = false,
}: {
	today: string;
	entries: LibraryEntry[];
	history: Attempt[];
	compact?: boolean;
}) {
	const [day, setDay] = useState(today);
	const first = day.slice(0, 8) + "01";
	const nextMonth = shiftDay(first, 32).slice(0, 8) + "01";
	const start = (new Date(first + "T00:00Z").getUTCDay() + 6) % 7;
	const attempts = history.filter((row) => row.practice_day === day);
	const scheduled = entries.filter(
		(e) => e.status === "solved" && !e.archived && !e.paused,
	);
	const due = scheduled.filter(
		(e) => e.status === "solved" && e.dueDay === day,
	);
	const doneDays = new Set(history.map((e) => e.practice_day));
	const dueDays = new Set(
		scheduled.map((e) => e.status === "solved" && e.dueDay),
	);
	return (
		<section
			className={compact ? "panel calendar" : "panel calendar large"}
			aria-label="Practice calendar"
		>
			<div className="row spread">
				<h2>
					{new Date(first + "T00:00Z").toLocaleDateString("en-GB", {
						month: "long",
						year: "numeric",
						timeZone: "UTC",
					})}
				</h2>
				<div className="row">
					<button
						className="icon"
						aria-label="Previous month"
						onClick={() => setDay(shiftDay(first, -1))}
					>
						<ChevronLeft />
					</button>
					<button
						className="icon"
						aria-label="Go to today"
						onClick={() => setDay(today)}
					>
						<CalendarDays />
					</button>
					<button
						className="icon"
						aria-label="Next month"
						onClick={() => setDay(nextMonth)}
					>
						<ChevronRight />
					</button>
				</div>
			</div>
			<div className="month">
				<SelectionMarker selection={day} />
				{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((n) => (
					<small key={n}>{n}</small>
				))}
				{Array.from(
					{ length: daysBetween(first, nextMonth) },
					(_, i) => {
						const key = shiftDay(first, i);
						return (
							<button
								aria-label={
									formatDay(key) +
									(doneDays.has(key) ? " completed" : "") +
									(dueDays.has(key) ? " due" : "")
								}
								style={{
									gridColumnStart:
										i === 0 ? start + 1 : undefined,
								}}
								key={key}
								aria-pressed={key === day}
								data-day={key}
								className={key === today ? "today" : ""}
								onClick={() => setDay(key)}
							>
								{i + 1}
								<span>
									{doneDays.has(key) && <i />}
									{dueDays.has(key) && (
										<i className="amber" />
									)}
								</span>
							</button>
						);
					},
				)}
			</div>
			<div className="row legend">
				<span>
					<i /> Completed
				</span>
				<span>
					<i className="amber" /> Due
				</span>
			</div>
			<div className="day-summary" key={day}>
				{!compact && (
					<span aria-hidden="true" className="calendar-date">
						{day.slice(-2)}
					</span>
				)}
				<strong>{formatDay(day)}</strong>
				{attempts.map((a) => (
					<p key={a.id}>
						{a.kind === "first_solve"
							? "Solved"
							: a.outcome === "need_help"
								? "Needed help"
								: "Reviewed"}{" "}
						·{" "}
						{entries.find((e) => e.id === a.entry_id)?.title ??
							"Deleted problem"}
					</p>
				))}
				{due.map((e) => (
					<p key={e.id}>Due · {e.title}</p>
				))}
				{!attempts.length && !due.length && (
					<p>No activity scheduled or recorded.</p>
				)}
			</div>
		</section>
	);
}

export function ManageButton({
	onClick,
	title,
}: {
	onClick: MouseEventHandler<HTMLButtonElement>;
	title: string;
}) {
	return (
		<button
			className="icon"
			aria-label={"Manage " + title}
			onClick={onClick}
		>
			<SlidersHorizontal />
		</button>
	);
}
