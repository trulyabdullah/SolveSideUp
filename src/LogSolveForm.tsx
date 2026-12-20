import { useState, type SubmitEvent } from "react";
import { canLogYesterday, shiftDay } from "./domain/practiceDay";

export type SolveDraft = {
	url: string;
	title: string;
	practiceDay: string;
};

type LogSolveFormProps = {
	signUpDay: string;
	today: string;
	onLog: (draft: SolveDraft) => void;
};

type DayChoice = "today" | "yesterday";

export default function LogSolveForm({ signUpDay, today, onLog }: LogSolveFormProps) {
	const [url, setUrl] = useState("");
	const [title, setTitle] = useState("");
	const [selectedDay, setSelectedDay] = useState<DayChoice>("today");
	const [error, setError] = useState("");
	const yesterdayAllowed = canLogYesterday(signUpDay, today);
	const practiceDay = selectedDay === "today" ? today : shiftDay(today, -1);

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();

		const cleanTitle = title.trim();
		if (!cleanTitle) {
			setError("Enter a problem title.");
			return;
		}

		let link: URL;
		try {
			link = new URL(url.trim());
		} catch {
			setError("Enter a valid problem URL.");
			return;
		}
		if (link.protocol !== "http:" && link.protocol !== "https:") {
			setError("Use an HTTP or HTTPS problem link.");
			return;
		}
		if (selectedDay === "yesterday" && !yesterdayAllowed) {
			setError("Choose Today. Yesterday was before your signup date.");
			return;
		}

		onLog({ url: link.href, title: cleanTitle, practiceDay });
		setUrl("");
		setTitle("");
		setSelectedDay("today");
		setError("");
	}

	return (
		<form
			aria-labelledby="log-solve-heading"
			onSubmit={handleSubmit}
			onChange={() => setError("")}
		>
			<h2 id="log-solve-heading">Log a solve</h2>
			<p>
				<label htmlFor="problem-url">Problem URL</label>
				<input
					id="problem-url"
					type="url"
					required
					value={url}
					onChange={(event) => setUrl(event.target.value)}
				/>
			</p>
			<p>
				<label htmlFor="problem-title">Problem title</label>
				<input
					id="problem-title"
					required
					value={title}
					onChange={(event) => setTitle(event.target.value)}
				/>
			</p>

			<fieldset>
				<legend>Solved on</legend>
				<label>
					<input
						type="radio"
						name="day"
						value="today"
						checked={selectedDay === "today"}
						onChange={() => setSelectedDay("today")}
					/>
					Today
				</label>
				<label>
					<input
						type="radio"
						name="day"
						value="yesterday"
						checked={selectedDay === "yesterday"}
						disabled={!yesterdayAllowed}
						onChange={() => setSelectedDay("yesterday")}
					/>
					Yesterday
				</label>
				{!yesterdayAllowed && <p>Practice history starts on your signup day.</p>}
			</fieldset>
			{error && <p role="alert">{error}</p>}
			<button type="submit">Mark solved</button>

			{(title || url) && (
				<section>
					<h3>Live preview</h3>
					<p>{title}</p>
					<p>{url}</p>
					<p>Solved on <time dateTime={practiceDay}>{practiceDay}</time></p>
				</section>
			)}
		</form>
	);
}
