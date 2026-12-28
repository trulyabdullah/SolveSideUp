import { Archive, ArrowUpRight, CircleCheck, Bookmark } from "lucide-react";
import { formatDay } from "../domain/dates";
import { getProblemMetadata, type LibraryEntry } from "../domain/library";
import { daysBetween, type ReviewAction } from "../domain/review";
import { ManageButton } from "./ReviewTools";
export type Edit = { entry?: LibraryEntry; action: ReviewAction };
export function EntryList({
	entries,
	onMarkSolved,
	saving = null,
	failedId,
	today,
	edit,
	queue = false,
	onReview,
}: {
	entries: LibraryEntry[];
	onMarkSolved?: (id: string) => void;
	saving?: string | null;
	failedId?: string;
	today: string;
	edit?: (c: Edit, trigger: HTMLButtonElement) => void;
	queue?: boolean;
	onReview?: (outcome: "solved" | "need_help") => void;
}) {
	return (
		<ul className="entries">
			{entries.map((entry, index) => {
				const days =
					entry.status === "solved" ? daysBetween(entry.dueDay, today) : 0;
				const platform = getProblemMetadata(entry.url).platform;
				return (
					<li key={entry.id} data-entry-id={entry.id}>
						{queue ? (
							<span className="review-index" aria-hidden="true">
								{String(index + 1).padStart(2, "0")}
							</span>
						) : (
							<span className="entry-status" aria-hidden="true">
								{entry.archived ? (
									<Archive />
								) : entry.status === "solved" ? (
									<CircleCheck />
								) : (
									<Bookmark />
								)}
							</span>
						)}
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
												: queue && !onReview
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
									<span data-rating={entry.personalDifficulty}>
										{entry.personalDifficulty}
									</span>
									<span data-rating={entry.confidence}>
										Confidence {entry.confidence}
									</span>
									{entry.languages?.map((language) => (
										<span key={language} className="language-pill">
											{language}
										</span>
									))}
									{entry.tags.map((tag) => (
										<em key={tag}>{tag}</em>
									))}
								</div>
							)}
						</div>
						<div className="row actions">
							{entry.status === "to-solve" &&
								!entry.archived &&
								onMarkSolved && (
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
										onClick={(event) =>
											onReview
												? onReview("need_help")
												: edit?.(
														{ entry, action: "need_help" },
														event.currentTarget,
													)
										}
									>
										Need help
									</button>
									<button
										className="done-action"
										onClick={(event) =>
											onReview
												? onReview("solved")
												: edit?.(
														{ entry, action: "solved" },
														event.currentTarget,
													)
										}
									>
										Reviewed
									</button>
								</>
							)}
							{edit && (
								<ManageButton
									title={entry.title}
									onClick={(event) =>
										edit(
											{
												entry,
												action: entry.archived
													? "restore"
													: entry.status === "to-solve"
														? "archive"
														: entry.paused
															? "resume"
															: "move",
											},
											event.currentTarget,
										)
									}
								/>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
