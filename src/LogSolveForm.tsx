import { formatDay } from "./domain/dates";
import { useEffect, useState, type SubmitEvent } from "react";
import { suggest } from "./domain/suggestion";
import { lookup } from "./lib/catalog";
import SelectField from "./SelectField";
import { canLogYesterday, shiftDay } from "./domain/practiceDay";
import {
	confidenceOptions,
	parseTags,
	personalDifficultyOptions,
	type BookmarkDraft,
	type Confidence,
	type PersonalDifficulty,
} from "./domain/library";
import type { PracticeInput } from "./lib/practice";

type LogSolveFormProps = {
	signUpDay: string;
	today: string;
	onSave: (input: PracticeInput) => Promise<boolean>;
	saving: string | null;
	saveError?: string;
	message?: string;
	clearFeedback: () => void;
};

type FormMode = "solve" | "bookmark";
type DayChoice = "today" | "yesterday";

export default function LogSolveForm({
	signUpDay,
	today,
	onSave,
	saving,
	saveError,
	message,
	clearFeedback,
}: LogSolveFormProps) {
	const [mode, setMode] = useState<FormMode>("solve");
	const [url, setUrl] = useState("");
	const [title, setTitle] = useState("");
	const [heading, setHeading] = useState("");
	const [tagInput, setTagInput] = useState("");
	const [personalDifficulty, setPersonalDifficulty] =
		useState<PersonalDifficulty>("Unknown");
	const [confidence, setConfidence] = useState<Confidence>("Unrated");
	const [languageInput, setLanguageInput] = useState("");
	const [selectedDay, setSelectedDay] = useState<DayChoice>("today");
	const [error, setError] = useState("");

	const suggestion = suggest(url);
	const key = suggestion?.key;
	const [catalog, setCatalog] = useState<{
		key: string;
		title: string;
		difficulty: string | null;
	}>();
	useEffect(() => {
		if (!key) return;
		let active = true;
		const timer = setTimeout(() => {
			lookup(key)
				.then((row) => {
					if (active && row)
						setCatalog({
							key,
							title: row.title,
							difficulty: row.platform_difficulty,
						});
				})
				.catch(() => {});
		}, 350);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	}, [key]);
	const facts = catalog && catalog.key === key ? catalog : undefined;
	const fallback = facts?.title ?? suggestion?.title;
	const cleanTitle = title.trim() || fallback || "";
	const cleanHeading = heading.trim() || undefined;
	const cleanLanguage = languageInput.trim() || undefined;
	const tags = parseTags(tagInput);
	const hasPreview =
		cleanTitle.length > 0 ||
		url.trim().length > 0 ||
		cleanHeading !== undefined ||
		tags.length > 0 ||
		personalDifficulty !== "Unknown" ||
		confidence !== "Unrated" ||
		cleanLanguage !== undefined;
	const yesterdayAllowed = canLogYesterday(signUpDay, today);
	const practiceDay = selectedDay === "today" ? today : shiftDay(today, -1);

	async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		if (saving !== null) return;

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

		if (link.username || link.password || link.href.length > 2048) {
			setError("Use a link without credentials, up to 2048 characters.");
			return;
		}
		if (tags.length > 30 || tags.some((tag) => tag.length > 60)) {
			setError("Use up to 30 tags of up to 60 characters each.");
			return;
		}
		const draft: BookmarkDraft = {
			url: link.href,
			title: cleanTitle,
			heading: cleanHeading,
			tags,
			personalDifficulty,
			confidence,
			language: cleanLanguage,
		};
		if (
			mode === "solve" &&
			selectedDay === "yesterday" &&
			!yesterdayAllowed
		) {
			setError("Choose Today. Yesterday was before your signup date.");
			return;
		}

		setError("");
		const saved = await onSave(
			mode === "bookmark"
				? { action: "bookmark", draft }
				: { action: "solve", draft, practiceDay },
		);
		if (!saved) return;

		setMode("solve");
		setUrl("");
		setTitle("");
		setHeading("");
		setTagInput("");
		setPersonalDifficulty("Unknown");
		setConfidence("Unrated");
		setLanguageInput("");
		setSelectedDay("today");
		setError("");
	}

	return (
		<form
			aria-labelledby="log-solve-heading"
			onSubmit={handleSubmit}
			aria-busy={saving === "form"}
			onChange={() => {
				setError("");
				clearFeedback();
			}}
		>
			<h2 id="log-solve-heading">Add a problem</h2>
			<fieldset className="draft-fields" disabled={saving === "form"}>
				<fieldset>
					<legend>Action</legend>
					<label>
						<input
							type="radio"
							name="mode"
							value="solve"
							checked={mode === "solve"}
							onChange={() => setMode("solve")}
						/>
						Log a solve
					</label>
					<label>
						<input
							type="radio"
							name="mode"
							value="bookmark"
							checked={mode === "bookmark"}
							onChange={() => setMode("bookmark")}
						/>
						Save for later
					</label>
				</fieldset>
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
						maxLength={200}
						placeholder={fallback ?? "Enter a title"}
						required={!fallback}
						value={title}
						onChange={(event) => setTitle(event.target.value)}
					/>
					{fallback && !title && (
						<small>Suggested title · Type to override</small>
					)}
					{facts?.difficulty && (
						<small> · Source rating {facts.difficulty}</small>
					)}
				</p>
				<p>
					<label htmlFor="problem-heading">
						Problem heading (optional)
					</label>
					<input
						id="problem-heading"
						maxLength={200}
						value={heading}
						onChange={(event) => setHeading(event.target.value)}
					/>
				</p>
				<p>
					<label htmlFor="private-tags">
						Private tags (optional)
					</label>
					<input
						id="private-tags"
						aria-describedby="private-tags-hint"
						value={tagInput}
						onChange={(event) => setTagInput(event.target.value)}
					/>
					<small id="private-tags-hint">
						Separate tags with commas.
					</small>
				</p>
				<p>
					<SelectField
						id="personal-difficulty"
						label="Personal difficulty"
						options={personalDifficultyOptions}
						value={personalDifficulty}
						onChange={setPersonalDifficulty}
					/>
				</p>
				<p>
					<SelectField
						id="confidence"
						label="Confidence"
						options={confidenceOptions}
						value={confidence}
						onChange={setConfidence}
					/>
				</p>
				<p>
					<label htmlFor="programming-language">
						Programming language (optional)
					</label>
					<input
						id="programming-language"
						maxLength={60}
						value={languageInput}
						onChange={(event) =>
							setLanguageInput(event.target.value)
						}
					/>
				</p>

				{mode === "solve" && (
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
						{!yesterdayAllowed && (
							<p>Practice history starts on your signup day.</p>
						)}
					</fieldset>
				)}
			</fieldset>
			{(error || saveError) && <p role="alert">{error || saveError}</p>}
			<button type="submit" disabled={saving !== null}>
				{saving === "form"
					? "Saving…"
					: saveError
						? "Retry save"
						: mode === "solve"
							? "Mark solved"
							: "Save for later"}
			</button>
			{message && (
				<p className="save-status" role="status">
					{message}
				</p>
			)}

			{hasPreview && (
				<section>
					<h3>Live preview</h3>
					{cleanTitle && <p>{cleanTitle}</p>}
					{cleanHeading && <p>{cleanHeading}</p>}
					<p>
						<strong>Personal difficulty</strong>{" "}
						{personalDifficulty}
					</p>
					<p>
						<strong>Confidence</strong> {confidence}
					</p>
					{cleanLanguage && (
						<p>
							<strong>Language</strong> {cleanLanguage}
						</p>
					)}
					{tags.length > 0 && (
						<p>
							<strong>Private tags</strong> {tags.join(", ")}
						</p>
					)}
					{url && <p>{url}</p>}
					{mode === "solve" && (
						<p>
							Solved on{" "}
							<time dateTime={practiceDay}>
								{formatDay(practiceDay)}
							</time>
						</p>
					)}
				</section>
			)}
		</form>
	);
}
