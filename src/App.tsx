import { useState } from "react";
import LogSolveForm from "./LogSolveForm";
import {
	isDue,
	type BookmarkDraft,
	type LibraryEntry,
	type SolveDraft,
} from "./domain/library";
import { shiftDay } from "./domain/practiceDay";

// Fixed dates make the signup and month-boundary examples reproducible.
const signUpDay = "2026-05-31";
const today = "2026-06-01";

type EntryListProps = {
	entries: LibraryEntry[];
	onMarkSolved: (id: string) => void;
};

export default function App() {
	const [entries, setEntries] = useState<LibraryEntry[]>([]);
	const dueToday = entries.filter((entry) => isDue(entry, today));

	function handleBookmark(draft: BookmarkDraft) {
		const entry: LibraryEntry = {
			...draft,
			id: crypto.randomUUID(),
			status: "to-solve",
		};
		setEntries((previous) => [...previous, entry]);
	}

	function handleLog(draft: SolveDraft) {
		const entry: LibraryEntry = {
			...draft,
			id: crypto.randomUUID(),
			status: "solved",
			loggedAt: new Date().toISOString(),
			dueDay: shiftDay(draft.practiceDay, 1),
		};
		setEntries((previous) => [...previous, entry]);
	}

	function handleMarkSolved(id: string) {
		const loggedAt = new Date().toISOString();

		setEntries((previous) =>
			previous.map((entry) => {
				if (entry.id !== id || entry.status === "solved") {
					return entry;
				}

				return {
					...entry,
					status: "solved",
					practiceDay: today,
					loggedAt,
					dueDay: shiftDay(today, 1),
				};
			}),
		);
	}

	return (
		<main>
			<h1>SolveSideUp</h1>
			<p>Track. Revise. Improve.</p>
			<p>
				Practice demo · Today is {today}. Refreshing clears your
				library.
			</p>
			<LogSolveForm
				signUpDay={signUpDay}
				today={today}
				onLog={handleLog}
				onBookmark={handleBookmark}
			/>

			<section>
				<h2>Today</h2>
				{dueToday.length === 0 ? (
					<p>No reviews due.</p>
				) : (
					<EntryList
						entries={dueToday}
						onMarkSolved={handleMarkSolved}
					/>
				)}
			</section>
			<section>
				<h2>Library</h2>
				{entries.length === 0 ? (
					<p>No problems saved yet.</p>
				) : (
					<EntryList
						entries={entries}
						onMarkSolved={handleMarkSolved}
					/>
				)}
			</section>
		</main>
	);
}

function EntryList({ entries, onMarkSolved }: EntryListProps) {
	return (
		<ul>
			{entries.map((entry) => (
				<li key={entry.id}>
					<a
						href={entry.url}
						target="_blank"
						rel="noopener noreferrer"
					>
						{entry.title}
					</a>
					{entry.heading && <div>{entry.heading}</div>}
					<div>
						<strong>Personal difficulty</strong> {entry.personalDifficulty}
					</div>
					<div>
						<strong>Confidence</strong> {entry.confidence}
					</div>
					{entry.language && (
						<div>
							<strong>Language</strong> {entry.language}
						</div>
					)}
					{entry.tags.length > 0 && (
						<div className="private-tags">
							{entry.tags.map((tag) => (
								<span key={tag}>{tag}</span>
							))}
						</div>
					)}
					{entry.status === "solved" ? (
						<div>
							Solved{" "}
							<time dateTime={entry.practiceDay}>
								{entry.practiceDay}
							</time>
							{" · "}Due{" "}
							<time dateTime={entry.dueDay}>{entry.dueDay}</time>
						</div>
					) : (
						<div>
							<span>To solve</span>{" "}
							<button
								type="button"
								onClick={() => onMarkSolved(entry.id)}
							>
								Mark solved today
							</button>
						</div>
					)}
				</li>
			))}
		</ul>
	);
}
