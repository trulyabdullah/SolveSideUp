import { ArrowUpRight, Pencil } from "lucide-react";
import { useState } from "react";
import { formatDay } from "../domain/dates";
import { getProblemMetadata, type LibraryEntry } from "../domain/library";
import type { ReviewAction } from "../domain/review";
import { Heat, tint } from "./Heat";
import { transition } from "./transition";
export type Edit = { entry?: LibraryEntry; action: ReviewAction };
const columns = ["Heat", "Problem", "Platform", "Tags", "Next review"];
export function EntryList({
	entries,
	onMarkSolved,
	saving,
	failedId,
	edit,
	readings,
	selected,
}: {
	entries: LibraryEntry[];
	onMarkSolved: (id: string) => void;
	saving: string | null;
	failedId?: string;
	edit: (c: Edit, trigger: HTMLButtonElement) => void;
	readings: Map<string, number>;
	selected?: string;
}) {
	const [column, sort] = useState(0),
		[direction, order] = useState(1);
	const list = entries.map((e) => ({
		e,
		platform: getProblemMetadata(e.url).platform,
		value: readings.get(e.id),
	}));
	function field({ e, platform, value }: (typeof list)[number]) {
		return [
			value ?? 101,
			e.title,
			platform,
			e.tags.join(" "),
			e.status === "solved" && !e.paused ? e.dueDay : "~",
		][column];
	}
	if (column)
		list.sort(
			(a, b) =>
				direction *
				String(field(a)).localeCompare(String(field(b)), "en", {
					numeric: true,
					sensitivity: "base",
				}),
		);
	if (!column)
		list.sort((a, b) => direction * ((a.value ?? 101) - (b.value ?? 101)));
	return (
		<>
			<div className="phone-sort">
				<label>
					Sort by
					<select
						value={column}
						onChange={(event) => {
							const i = Number(event.target.value);
							void transition(() => {
								sort(i);
								order(1);
							});
						}}
					>
						{columns.map((name, i) => (
							<option key={name} value={i}>
								{name}
							</option>
						))}
					</select>
				</label>
				<button
					className="subtle"
					onClick={() => transition(() => order(-direction))}
				>
					{direction === 1 ? "↑ Ascending" : "↓ Descending"}
				</button>
			</div>
			<table className="problem-table" aria-label="Saved problems">
				<thead>
					<tr>
						{columns.map((label, i) => (
							<th
								key={label}
								aria-sort={
									column !== i
										? "none"
										: direction === 1
											? "ascending"
											: "descending"
								}
							>
								<button
									className="flat"
									onClick={() =>
										transition(() => {
											sort(i);
											order(column === i ? -direction : 1);
										})
									}
								>
									{label} {column === i ? (direction === 1 ? "↑" : "↓") : ""}
								</button>
							</th>
						))}
						<th aria-label="Actions" />
					</tr>
				</thead>
				<tbody>
					{list.map(({ e, platform, value }) => {
						const open = (button: HTMLButtonElement) =>
							edit({ entry: e, action: "edit" }, button);
						return (
							<tr
								data-entry-id={e.id}
								key={e.id}
								style={{
									...tint(value ?? 0),
									viewTransitionName:
										selected === e.id ? "none" : "problem-" + e.id,
								}}
							>
								<td>{value === undefined ? "—" : <Heat value={value} />}</td>
								<td>
									<div className="row">
										<button
											className="problem-name flat"
											onClick={(event) => open(event.currentTarget)}
										>
											{e.title}
										</button>
										<a
											href={e.url}
											target="_blank"
											rel="noreferrer"
											aria-label={"Open " + e.title}
										>
											<ArrowUpRight size={16} />
										</a>
									</div>
									{e.heading && <p>{e.heading}</p>}
									<div className="meta">
										<span data-rating={e.personalDifficulty}>
											{e.personalDifficulty}
										</span>
										<span data-rating={e.confidence}>
											Confidence {e.confidence}
										</span>
										{e.languages?.map((l) => (
											<span className="language-pill" key={l}>
												{l}
											</span>
										))}
									</div>
									{e.status === "solved" && (
										<small>Solved {formatDay(e.practiceDay)}</small>
									)}
								</td>
								<td>{platform}</td>
								<td>
									{e.tags.map((tag) => (
										<span className="tag-word" key={tag}>
											#{tag}{" "}
										</span>
									))}
								</td>
								<td>
									{e.archived ? (
										"Archived"
									) : e.status === "solved" ? (
										e.paused ? (
											"Paused"
										) : (
											<time dateTime={e.dueDay}>Due {formatDay(e.dueDay)}</time>
										)
									) : (
										<>
											<span className="sr-only">To solve</span>
											<button
												className="subtle"
												disabled={!!saving}
												onClick={() => onMarkSolved(e.id)}
											>
												{saving === e.id
													? "Saving…"
													: failedId === e.id
														? "Retry solve"
														: "Mark solved today"}
											</button>
										</>
									)}
								</td>
								<td>
									<button
										className="flat"
										aria-label={"Edit " + e.title}
										disabled={!!saving}
										onClick={(event) => open(event.currentTarget)}
									>
										<Pencil />
										Edit
									</button>
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</>
	);
}
