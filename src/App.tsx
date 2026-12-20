import { useState } from "react";
import LogSolveForm, { type SolveDraft } from "./LogSolveForm";
import { shiftDay } from "./domain/practiceDay";

// Fixed dates make the signup and month-boundary examples reproducible.
const signUpDay = "2026-05-31";
const today = "2026-06-01";

type LibraryEntry = SolveDraft & {
	id: string;
	loggedAt: string;
	dueDay: string;
};

export default function App() {
	const [entries, setEntries] = useState<LibraryEntry[]>([]);
	const dueToday = entries.filter((entry) => entry.dueDay <= today);

	function handleLog(draft: SolveDraft) {
		const entry: LibraryEntry = {
			...draft,
			id: crypto.randomUUID(),
			loggedAt: new Date().toISOString(),
			dueDay: shiftDay(draft.practiceDay, 1),
		};
		setEntries((previous) => [...previous, entry]);
	}

	return (
		<main>
			<h1>SolveSideUp</h1>
			<p>Track. Revise. Improve.</p>
			<p>Practice demo · Today is {today}. Refreshing clears your library.</p>
			<LogSolveForm signUpDay={signUpDay} today={today} onLog={handleLog} />

			<section>
				<h2>Today</h2>
				{dueToday.length === 0 ? <p>No reviews due.</p> : <EntryList entries={dueToday} />}
			</section>
			<section>
				<h2>Library</h2>
				{entries.length === 0 ? <p>No solves logged yet.</p> : <EntryList entries={entries} />}
			</section>
		</main>
	);
}

function EntryList({ entries }: { entries: LibraryEntry[] }) {
	return (
		<ul>
			{entries.map((entry) => (
				<li key={entry.id}>
					<a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.title}</a>
					<div>
						Solved <time dateTime={entry.practiceDay}>{entry.practiceDay}</time>
						{" · "}Due <time dateTime={entry.dueDay}>{entry.dueDay}</time>
					</div>
				</li>
			))}
		</ul>
	);
}
