import { ReviewIntervals } from "./components/KeyArt";
import { ComputerLoader } from "./components/ComputerLoader";
import { PersonalProfile } from "./components/PersonalProfile";
import { ActivityMap, dailyCounts } from "./components/ActivityMap";
import { Footer } from "./components/Policies";
import { formatDay } from "./domain/dates";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowUpRight, Check, Clock3, Layers, Archive } from "lucide-react";
import LibraryFilters from "./LibraryFilters";
import LogSolveForm from "./LogSolveForm";
import {
	defaultLibraryFilters,
	getProblemMetadata,
	isDue,
	matchesLibraryFilters,
	type LibraryEntry,
} from "./domain/library";
import { daysBetween, streaks, type ReviewAction } from "./domain/review";
import { usePractice } from "./usePractice";
import { ReviewTools, Calendar, ManageButton } from "./components/ReviewTools";
import { Shell, Modal } from "./components/Shell";
import Insights from "./components/Insights";
import { Badges } from "./components/Badges";
import {
	ProfileSettings,
	Community,
	Lists,
	Board,
} from "./components/Community";

type AppProps = {
	userId: string;
	signUpDay: string;
	today: string;
	zone?: ReactNode;
	account?: ReactNode;
};
type Edit = { entry?: LibraryEntry; action: ReviewAction };

export default function App({
	userId,
	signUpDay,
	today,
	zone,
	account,
}: AppProps) {
	const {
		entries,
		loadFailed,
		retryLoad,
		saving,
		feedback,
		submit,
		clearFormFeedback,
		review,
		history,
		historyError,
		historyVersion,
		historyReady,
		reviewError,
		clearReviewError,
	} = usePractice(userId);
	const [filters, setFilters] = useState(defaultLibraryFilters);
	const [logging, setLogging] = useState(false);
	const [editing, edit] = useState<Edit | null>(null);
	const [archived, showArchived] = useState(false);
	const [notice, setNotice] = useState("");
	const pathname = useLocation().pathname.replace(/\/+$/, "") || "/";
	const navigate = useNavigate();
	const [focusSearch, setFocusSearch] = useState(false);
	useEffect(() => {
		if (!focusSearch || !entries || pathname !== "/library") return;
		document.getElementById("library-search")?.focus();
		setFocusSearch(false);
	}, [focusSearch, entries, pathname]);
	useEffect(() => {
		function shortcut(e: KeyboardEvent) {
			if (
				logging ||
				editing ||
				e.metaKey ||
				e.ctrlKey ||
				e.altKey ||
				e.defaultPrevented ||
				document.querySelector("dialog[open], .side.open") ||
				(e.target instanceof HTMLElement &&
					e.target.closest("input,textarea,select,[contenteditable]"))
			)
				return;
			if (e.key === "n") {
				e.preventDefault();
				clearFormFeedback();
				setLogging(true);
			}
			if (e.key === "/") {
				e.preventDefault();
				setFocusSearch(true);
				if (pathname !== "/library") navigate("/library");
			}
		}
		window.addEventListener("keydown", shortcut);
		return () => window.removeEventListener("keydown", shortcut);
	});
	useEffect(() => {
		if (!notice) return;
		const t = setTimeout(() => setNotice(""), 3000);
		return () => clearTimeout(t);
	}, [notice]);
	if (loadFailed)
		return (
			<main className="setup">
				<p role="alert">Could not load your library.</p>
				<button onClick={retryLoad}>Retry loading</button>
			</main>
		);
	if (!entries) return <ComputerLoader label="Loading your library…" />;
	const active = entries.filter((e) => !e.archived);
	const platforms = entries.map(
		(entry) => getProblemMetadata(entry.url).platform,
	);
	const platformOptions = ["", ...new Set(platforms.sort())];
	const dueToday = entries
		.filter((entry) => isDue(entry, today))
		.sort((a, b) =>
			a.status === "solved" && b.status === "solved"
				? a.dueDay.localeCompare(b.dueDay)
				: 0,
		);
	const visibleEntries = entries.filter(
		(e) => !!e.archived === archived && matchesLibraryFilters(e, filters),
	);
	const formFeedback = feedback?.target === "form" ? feedback : null;
	const streak = streaks(
		history.map((row) => row.practice_day),
		today,
	);
	const listActions = {
		today,
		saving,
		failedId: feedback?.error ? feedback.target : undefined,
		edit: (change: Edit) => {
			clearReviewError();
			edit(change);
		},
		onMarkSolved: (entryId: string) =>
			void submit({ action: "convert", entryId, practiceDay: today }),
	};
	const calendar = { today, entries, history };
	const openLog = () => {
		setLogging(true);
		setNotice("");
		clearFormFeedback();
	};
	const library = (
		<section className="panel library" aria-label="Library">
			<div className="row spread">
				<h2>
					{archived ? "Archive" : "Problems"} <em>{visibleEntries.length}</em>
				</h2>
				<div className="row">
					<button
						className="flat"
						onClick={() => {
							showArchived(!archived);
							setFilters(defaultLibraryFilters);
						}}
					>
						<Archive />
						{archived ? "Active" : "Archived"}
					</button>
					{active.some((e) => e.status === "solved") && (
						<button
							className="flat"
							onClick={() => listActions.edit({ action: "plan" })}
						>
							<Layers />
							Plans
						</button>
					)}
				</div>
			</div>
			{feedback && !formFeedback && (
				<p role={feedback.error ? "alert" : "status"}>
					{feedback.error ?? feedback.message}
				</p>
			)}
			<LibraryFilters
				filters={filters}
				platformOptions={platformOptions}
				topics={entries.flatMap((e) => e.topics ?? [])}
				onFiltersChange={setFilters}
			/>
			{visibleEntries.length === 0 ? (
				<p className="empty" role="status">
					{entries.length === 0
						? "No problems saved yet."
						: archived && !entries.some((e) => e.archived)
							? "No archived problems."
							: "No matches found."}
				</p>
			) : (
				<EntryList entries={visibleEntries} {...listActions} />
			)}
		</section>
	);
	const dashboard =
		entries.length === 0 ? (
			<section className="first-day panel" aria-label="Today">
				<ReviewIntervals />
				<div>
					<h2>No reviews due.</h2>
					<p>
						Log a problem you solved today. Tomorrow, try it again from memory.
						Each independent review spaces the next one further out.
					</p>
					<button onClick={openLog}>
						Add your first problem <ArrowUpRight />
					</button>
				</div>
			</section>
		) : (
			<div className="stack today-stack">
				<section className="panel queue" aria-label="Today">
					<div className="row spread">
						<div>
							<h2>
								{dueToday.length
									? `${dueToday.length} review${dueToday.length === 1 ? "" : "s"} due.`
									: "Review queue"}
							</h2>
						</div>
						{dueToday.length > 0 ? (
							<button
								className="flat"
								onClick={() =>
									listActions.edit({
										entry: dueToday[0],
										action: "solved",
									})
								}
							>
								Review first problem <ArrowUpRight />
							</button>
						) : (
							<Link
								className="flat"
								to="/library"
								aria-label="Open saved problems"
							>
								Library <ArrowUpRight />
							</Link>
						)}
					</div>
					{dueToday.length ? (
						<EntryList entries={dueToday} {...listActions} queue />
					) : (
						<div
							className={
								"empty " + (notice === "Review recorded." ? "complete" : "")
							}
						>
							<span className="stamp">
								<Check />
							</span>
							<h3>All caught up.</h3>
							<p>Your next reviews will appear here.</p>
						</div>
					)}
				</section>
				<div className="metrics">
					{[
						[streak.current, "Day streak"],
						[entries.filter((e) => e.status === "solved").length, "Solved"],
						[history.filter((e) => e.kind === "review").length, "Reviews"],
						[active.filter((e) => e.status === "to-solve").length, "To solve"],
					].map(([n, label]) => (
						<div className="metric" key={label}>
							<b>{n}</b>
							<small>{label}</small>
						</div>
					))}
				</div>
				{!historyError && historyReady && (
					<ActivityMap days={dailyCounts(history)} today={today} />
				)}
				<section className="panel upcoming">
					<div className="row spread">
						<h2>
							<Clock3 /> Coming up
						</h2>
						<Link className="flat" to="/calendar" aria-label="Open schedule">
							Calendar <ArrowUpRight />
						</Link>
					</div>
					{upcoming(active, today)}
				</section>
			</div>
		);
	return (
		<Shell
			due={dueToday.length}
			date={formatDay(today)}
			log={openLog}
			account={account}
		>
			{notice && (
				<p className="notice" role="status">
					{notice}
				</p>
			)}
			{historyError && (
				<p role="alert">
					Could not load activity.{" "}
					<button className="flat" onClick={retryLoad}>
						Retry loading
					</button>
				</p>
			)}
			{pathname === "/profile" ? (
				<PersonalProfile
					owner={userId}
					entries={entries}
					history={history}
					revision={historyVersion}
					today={today}
				/>
			) : pathname === "/library" ? (
				library
			) : pathname === "/calendar" ? (
				<Calendar {...calendar} />
			) : pathname === "/badges" ? (
				<Badges
					history={history}
					owner={userId}
					entries={entries}
					currentStreak={historyReady && !historyError ? streak.current : null}
					revision={historyVersion}
				/>
			) : pathname === "/insights" ? (
				<div className="stack">
					<Insights {...calendar} />
				</div>
			) : pathname === "/settings" ? (
				<div className="stack preferences">
					{zone}
					<ProfileSettings owner={userId} />
					<section className="panel stack danger-page">
						<h2>Account deletion</h2>
						<p>Deleting your account permanently removes your journal.</p>
						<Link to="/settings/delete">Delete account →</Link>
					</section>
				</div>
			) : pathname === "/lists" ? (
				<Lists owner={userId} entries={entries} />
			) : pathname === "/community" ? (
				<Community owner={userId} />
			) : pathname === "/leaderboard" ? (
				<Board key={historyVersion} />
			) : (
				dashboard
			)}
			{logging && (
				<Modal
					label="Log problem"
					close={() => {
						if (!saving) setLogging(false);
					}}
				>
					<LogSolveForm
						signUpDay={signUpDay}
						today={today}
						onSave={submit}
						saving={saving}
						saveError={formFeedback?.error}
						message={formFeedback?.message}
						clearFeedback={clearFormFeedback}
					/>
				</Modal>
			)}
			{editing && (
				<Modal
					label="Manage reviews"
					close={() => {
						if (!saving) edit(null);
					}}
				>
					<ReviewTools
						{...editing}
						entries={entries}
						today={today}
						error={reviewError}
						busy={!!saving}
						onChange={review}
						close={() => {
							edit(null);
							setNotice(
								["solved", "need_help"].includes(editing.action)
									? "Review recorded."
									: "Changes saved.",
							);
						}}
					/>
				</Modal>
			)}
			<Footer />
		</Shell>
	);
}
function upcoming(entries: LibraryEntry[], today: string) {
	const future = entries
		.flatMap((e) =>
			e.status === "solved" && !e.paused && e.dueDay > today ? [e] : [],
		)
		.sort((a, b) => a.dueDay.localeCompare(b.dueDay))
		.slice(0, 4);
	return future.length ? (
		future.map((e) => (
			<div className="row spread" key={e.id}>
				<span>{e.title}</span>
				<small>{formatDay(e.dueDay)}</small>
			</div>
		))
	) : (
		<p>No upcoming reviews.</p>
	);
}
function EntryList({
	entries,
	onMarkSolved,
	saving,
	failedId,
	today,
	edit,
	queue = false,
}: {
	entries: LibraryEntry[];
	onMarkSolved: (id: string) => void;
	saving: string | null;
	failedId?: string;
	today: string;
	edit: (c: Edit) => void;
	queue?: boolean;
}) {
	return (
		<ul className="entries">
			{entries.map((entry) => {
				const days =
					entry.status === "solved" ? daysBetween(entry.dueDay, today) : 0;
				const platform = getProblemMetadata(entry.url).platform;
				return (
					<li key={entry.id} data-entry-id={entry.id}>
						<div className="entry-main">
							<div className="row entry-title">
								<a href={entry.url} target="_blank" rel="noopener noreferrer">
									{entry.title}
								</a>
								<ArrowUpRight />
							</div>
							{entry.heading && <p>{entry.heading}</p>}
							<div className="meta">
								<span>{platform}</span>
								{entry.status === "solved" ? (
									<>
										<span>Solved {formatDay(entry.practiceDay)}</span>
										<span className={queue ? "due" : ""}>
											{entry.paused
												? "Paused"
												: queue
													? days > 0
														? days + "d overdue"
														: "Due today"
													: "Due " + formatDay(entry.dueDay)}
										</span>
									</>
								) : (
									<span>To solve</span>
								)}
							</div>
							{!queue && (
								<div className="meta">
									<span>{entry.personalDifficulty}</span>
									<span>Confidence {entry.confidence}</span>
									{entry.language && <span>{entry.language}</span>}
									{entry.tags.map((tag) => (
										<em key={tag}>{tag}</em>
									))}
								</div>
							)}
						</div>
						<div className="row actions">
							{entry.status === "to-solve" && !entry.archived && (
								<button
									className="subtle"
									disabled={saving !== null}
									onClick={() => onMarkSolved(entry.id)}
								>
									{saving === entry.id
										? "Saving…"
										: failedId === entry.id
											? "Retry solve"
											: "Mark solved today"}
								</button>
							)}
							{queue && (
								<>
									<button
										className="subtle"
										onClick={() => edit({ entry, action: "need_help" })}
									>
										Need help
									</button>
									<button
										className="done-action"
										onClick={() => edit({ entry, action: "solved" })}
									>
										Reviewed
									</button>
								</>
							)}
							<ManageButton
								title={entry.title}
								onClick={() =>
									edit({
										entry,
										action: entry.archived
											? "restore"
											: entry.status === "to-solve"
												? "archive"
												: entry.paused
													? "resume"
													: "move",
									})
								}
							/>
						</div>
					</li>
				);
			})}
		</ul>
	);
}
