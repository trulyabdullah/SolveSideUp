import { ReviewPath } from "./components/ReviewPath";
import { EntryList, type Edit } from "./components/EntryList";
import { QueueRow } from "./components/QueueRow";
import { useDashboardNumber, useListMotion } from "./components/useListMotion";
import { transition } from "./components/transition";
import { heatReadings } from "./domain/heat";
import { nextReview, defaultGaps } from "./domain/review";
import { insights } from "./components/Insights";
import { ComputerLoader } from "./components/ComputerLoader";
import { PersonalProfile } from "./components/PersonalProfile";
import { ActivityMap, dailyCounts } from "./components/ActivityMap";
import { Footer } from "./components/Policies";
import { formatDay } from "./domain/dates";
import {
	useEffect,
	useMemo,
	useState,
	type MouseEventHandler,
	type ReactNode,
} from "react";
import { JournalCache } from "./components/remote";
import { BadgeBurst } from "./components/BadgeBurst";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowUpRight, Layers, Archive } from "lucide-react";
import LibraryFilters from "./LibraryFilters";
import LogSolveForm from "./LogSolveForm";
import {
	defaultLibraryFilters,
	getProblemMetadata,
	isDue,
	matchesLibraryFilters,
	type LibraryEntry,
} from "./domain/library";
import { streaks } from "./domain/review";
import { usePractice } from "./usePractice";
import { ReviewTools, Calendar } from "./components/ReviewTools";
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

export default function App({
	userId,
	signUpDay,
	today,
	zone,
	account,
}: AppProps) {
	const {
		unlocked,
		clearUnlock,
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
	const cache = useMemo(() => new Map(), [userId, entries]);
	const platformOptions = useMemo(
		() => [
			"",
			...new Set(
				entries?.map((entry) => getProblemMetadata(entry.url).platform).sort(),
			),
		],
		[entries],
	);
	const streak = useMemo(
		() =>
			streaks(
				history.map((row) => row.practice_day),
				today,
			),
		[history, today],
	);
	const choices = useMemo(
		() => ({
			tagOptions: [...new Set(entries?.flatMap((e) => e.tags))].sort(),
			languageOptions: [
				...new Set(entries?.flatMap((e) => e.languages ?? [])),
			].sort(),
		}),
		[entries],
	);
	useEffect(() => {
		if (
			(filters.tag && !choices.tagOptions.includes(filters.tag)) ||
			(filters.language && !choices.languageOptions.includes(filters.language))
		) {
			setFilters((previous) => ({
				...previous,
				tag: choices.tagOptions.includes(previous.tag) ? previous.tag : "",
				language: choices.languageOptions.includes(previous.language)
					? previous.language
					: "",
			}));
		}
	}, [choices, filters.tag, filters.language]);
	const [logging, setLogging] = useState<HTMLButtonElement | null>(null);
	const [editing, edit] = useState<
		(Edit & { trigger: HTMLButtonElement }) | null
	>(null);
	const [archived, showArchived] = useState(false);
	const readings = useMemo(
		() => heatReadings(entries ?? [], history, today),
		[entries, history, today],
	);
	const [notice, setNotice] = useState("");
	const pathname = useLocation().pathname.replace(/\/+$/, "") || "/";
	const prepareRemoval = useListMotion(entries, pathname);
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
			if (!e.repeat && ["l", "n"].includes(e.key.toLowerCase())) {
				e.preventDefault();
				document
					.querySelector<HTMLButtonElement>("[data-log-problem]")
					?.click();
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

	const dueToday = active
		.filter(
			(entry): entry is Extract<LibraryEntry, { status: "solved" }> =>
				entry.status === "solved" && isDue(entry, today),
		)
		.sort((a, b) => readings.get(a.id)! - readings.get(b.id)!);
	const weak =
		pathname === "/"
			? insights(active, history)
					.recall.sort((a, b) => a[1].won / a[1].total - b[1].won / b[1].total)
					.slice(0, 3)
			: [];
	const visibleEntries =
		pathname === "/library"
			? entries.filter(
					(e) => !!e.archived === archived && matchesLibraryFilters(e, filters),
				)
			: [];
	const formFeedback = feedback?.target === "form" ? feedback : null;
	const listActions = {
		today,
		saving,
		failedId: feedback?.error ? feedback.target : undefined,
		edit: (change: Edit, trigger: HTMLButtonElement) => {
			clearReviewError();
			if (pathname === "/library" && change.entry)
				void transition(() => edit({ ...change, trigger }));
			else edit({ ...change, trigger });
		},
		onMarkSolved: (entryId: string) =>
			void submit({ action: "convert", entryId, practiceDay: today }),
	};
	const calendar = { today, entries, history };
	const openLog: MouseEventHandler<HTMLButtonElement> = (event) => {
		setLogging(event.currentTarget);
		setNotice("");
		clearFormFeedback();
	};
	const library = (
		<section className="panel library" aria-label="Library">
			<div className="row spread">
				<h2 tabIndex={-1}>
					{archived ? "Archive" : "Problems"} <em>{visibleEntries.length}</em>
				</h2>
				<div className="row">
					<Link className="flat" to="/lists">
						My lists <ArrowUpRight />
					</Link>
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
							onClick={(event) =>
								listActions.edit({ action: "plan" }, event.currentTarget)
							}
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
			<p className="library-legend">
				Heat is an estimate from practice dates. A problem cools to 50 when its
				review is due.
			</p>
			<LibraryFilters
				{...choices}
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
				<EntryList
					selected={editing?.entry?.id}
					readings={readings}
					entries={visibleEntries}
					{...listActions}
				/>
			)}
		</section>
	);
	const retryIds = new Set(
		history
			.filter((a) => a.practice_day === today && a.outcome === "need_help")
			.map((a) => a.entry_id),
	);
	const retries = active.filter(
		(entry) =>
			entry.status === "solved" &&
			!entry.paused &&
			entry.dueDay > today &&
			retryIds.has(entry.id),
	);
	const dashboard = (
		<div className="day-layout">
			<div>
				<section className="queue" aria-label="Today">
					<div className="row spread">
						<h2 tabIndex={-1}>Review queue</h2>
						<small className="instrument-label">
							{dueToday.length} due · Coldest first
						</small>
					</div>
					{reviewError && !editing && <p role="alert">{reviewError}</p>}
					{dueToday.length > 0 ? (
						<>
							<p className="hint">
								Open a problem, solve it again, then grade your recall. Heat is
								an estimate from your review dates.
							</p>
							{dueToday.map((entry) => (
								<QueueRow
									key={entry.id}
									entry={entry}
									value={readings.get(entry.id)!}
									today={today}
									busy={!!saving}
									edit={(trigger) =>
										listActions.edit({ entry, action: "edit" }, trigger)
									}
									grade={async (action, confirmed, row) => {
										clearReviewError();
										const { dueDay } = nextReview(
											today,
											entry.stage ?? 0,
											entry.gaps ?? defaultGaps,
											action,
										);
										let scheduled = dueDay;
										let staysDue = false;
										const ok = await review(
											{
												action,
												targets: [entry],
												date: action === "need_help" ? dueDay : undefined,
											},
											(updated) => {
												const saved = updated.find((e) => e.id === entry.id);
												if (!saved || saved.status !== "solved") return;
												scheduled = saved.dueDay;
												staysDue = isDue(saved, today);
												if (!staysDue) return prepareRemoval(row, confirmed);
											},
										);
										if (ok && row.isConnected) {
											if (!staysDue && !document.querySelector("dialog[open]"))
												row.closest(".queue")?.querySelector<HTMLElement>("h2")
													?.focus({ preventScroll: true });
											setNotice(
												(action === "solved"
													? "Recalled · Next review "
													: "Needed help · Retry ") + formatDay(scheduled),
											);
										}
										return ok;
									}}
								/>
							))}
						</>
					) : (
						<div className="resting">
							<h3>{entries.length ? "All caught up." : "No reviews due."}</h3>
							{entries.length ? (
								<Link
									className="flat"
									to="/library"
									aria-label="Open saved problems"
								>
									Open Library <ArrowUpRight />
								</Link>
							) : (
								<>
									<p>
										Log a problem you solved today. Tomorrow, try it again from
										memory.
									</p>
									<button className="cut" onClick={openLog}>
										Add your first problem <ArrowUpRight />
									</button>
									<ReviewPath />
								</>
							)}
						</div>
					)}
					{retries.map(
						(entry) =>
							entry.status === "solved" && (
								<div className="retry-line row spread" key={entry.id}>
									<span>{entry.title}</span>
									<time>Retry {formatDay(entry.dueDay)}</time>
								</div>
							),
					)}
				</section>
				<section className="upcoming">
					<div className="row spread">
						<h2>Coming up</h2>
						<Link className="flat" to="/calendar" aria-label="Open schedule">
							Calendar <ArrowUpRight />
						</Link>
					</div>
					{upcoming(
						active.filter((entry) => !retryIds.has(entry.id)),
						today,
					)}
				</section>
			</div>
			<aside className="day-side">
				<div className="day-stats">
					{([
						[streak.current, "Day streak"],
						[
							historyReady && !historyError
								? history.filter((a) => a.kind === "first_solve").length
								: entries.filter((e) => e.status === "solved").length,
							"Solved",
						],
						[history.filter((e) => e.kind === "review").length, "Reviews"],
					] as const).map(([n, label]) => (
						<DashboardStat key={label} value={n} label={label} ready={historyReady || historyError} />
					))}
				</div>
				{!historyError && (
					<ActivityMap weeks={16} days={dailyCounts(history)} today={today} />
				)}
				<section className="weak">
					<h2>Weakest topics</h2>
					{weak.length ? (
						weak.map(([name, score]) => (
							<div className="row spread" key={name}>
								{name}
								<small>
									{score.won}/{score.total} recalled
								</small>
							</div>
						))
					) : (
						<p>Review problems with topics to see what needs practice.</p>
					)}
					<Link className="flat" to="/insights">
						All stats <ArrowUpRight />
					</Link>
				</section>
			</aside>
		</div>
	);
	return (
		<JournalCache.Provider value={cache}>
			<Shell
				accountSeed={userId}
				due={dueToday.length}
				date={formatDay(today)}
				log={openLog}
				account={account}
			>
				{unlocked.length > 0 && !editing && !logging && (
					<BadgeBurst codes={unlocked} done={clearUnlock} />
				)}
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
						currentStreak={
							historyReady && !historyError ? streak.current : null
						}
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
					<div className="friends-layout">
						<Board key={historyVersion} />
						<Community owner={userId} />
					</div>
				) : pathname === "/leaderboard" ? (
					<Board key={historyVersion} />
				) : (
					dashboard
				)}
				{logging && (
					<Modal
						label="Log problem"
						trigger={logging}
						busy={!!saving}
						close={() => {
							setLogging(null);
						}}
					>
						<LogSolveForm
							{...choices}
							signUpDay={signUpDay}
							today={today}
							onSave={async (input) => {
								let receipt = "";
								if (
									!(await submit(input, (message) => {
										receipt = message;
									}))
								)
									return false;
								const dialog = document.querySelector<HTMLDialogElement>(
									'dialog[aria-label="Log problem"]',
								);
								const cell =
									input.action === "solve"
										? document.querySelector("[data-today]")
										: null;
								const destination =
									cell &&
									cell.getBoundingClientRect().top < innerHeight &&
									cell.getBoundingClientRect().bottom > 0
										? cell
										: logging;
								if (
									dialog?.animate &&
									!window.matchMedia?.("(prefers-reduced-motion: reduce)")
										.matches
								) {
									const source = dialog.getBoundingClientRect(),
										target = destination.getBoundingClientRect();
									dialog.inert = true;
									await dialog
										.animate(
											[
												{ transform: "none" },
												{
													transform:
														"translate(" +
														(target.left +
															target.width / 2 -
															source.left -
															source.width / 2) +
														"px, " +
														(target.top +
															target.height / 2 -
															source.top -
															source.height / 2) +
														"px) scale(.025)",
													opacity: 0.12,
												},
											],
											{
												duration: 480,
												easing: "cubic-bezier(.87,0,.13,1)",
												fill: "forwards",
											},
										)
										.finished.catch(() => {});
								}
								setLogging(null);
								setNotice(receipt);
								logging.focus({ preventScroll: true });
								return true;
							}}
							saving={saving}
							saveError={formFeedback?.error}
							message={formFeedback?.message}
							clearFeedback={clearFormFeedback}
						/>
					</Modal>
				)}
				{editing && (
					<Modal
						label={
							editing.action === "edit" ? "Edit problem" : "Manage reviews"
						}
						trigger={
							pathname === "/library" && editing.entry
								? undefined
								: editing.trigger
						}
						busy={!!saving}
						close={() => edit(null)}
					>
						{(dismiss) => (
							<ReviewTools
								{...choices}
								entry={editing.entry}
								action={editing.action}
								entries={entries}
								today={today}
								error={reviewError}
								busy={!!saving}
								onChange={(change) => review(
									change,
									change.action === "delete"
										? () => prepareRemoval(editing.trigger.closest("[data-entry-id]"))
										: undefined,
								)}
								close={() =>
									dismiss(() => {
										edit(null);
										setNotice(
											["solved", "need_help"].includes(editing.action)
												? "Review recorded."
												: "Changes saved.",
										);
									})
								}
							/>
						)}
					</Modal>
				)}
				<Footer />
			</Shell>
		</JournalCache.Provider>
	);
}
function DashboardStat({ value, label, ready }: {
	value: number;
	label: string;
	ready: boolean;
}) {
	const { number, reading } = useDashboardNumber(value, ready, label === "Day streak");
	return (
		<div>
			<b><span ref={number}>{reading}</span></b>
			<small>{label}</small>
		</div>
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
				<time dateTime={e.dueDay}>{formatDay(e.dueDay)}</time>
			</div>
		))
	) : (
		<p>No upcoming reviews.</p>
	);
}
