import { useState, useRef, useEffect } from "react";
import { defaultGaps, daysBetween, type Attempt } from "../domain/review";
import { getProblemMetadata, type LibraryEntry } from "../domain/library";
import { formatDay } from "../domain/dates";
import { Heat, tint, lessMotion } from "./Heat";
import { ArrowUpRight, Pencil } from "lucide-react";
export type Grade = Attempt["outcome"];
export function QueueRow({
	entry,
	value,
	grade,
	busy,
	edit,
	today,
	hotkeys = true,
}: {
	entry: Extract<LibraryEntry, { status: "solved" }>;
	value: number;
	grade: (action: Grade, confirmed: () => void, row: HTMLDivElement) => Promise<boolean>;
	busy?: boolean;
	edit?: (trigger: HTMLButtonElement) => void;
	today: string;
	hotkeys?: boolean;
}) {
	const [pending, setPending] = useState<Grade>();
	const [outcome, setOutcome] = useState<Grade>();
	const row = useRef<HTMLDivElement>(null);
	const gaps = entry.gaps ?? defaultGaps,
		stage = entry.stage ?? 0;
	const late = daysBetween(entry.dueDay, today);
	useEffect(() => {
		if (!hotkeys) return;
		function key(e: KeyboardEvent) {
			if (
				e.repeat ||
				e.ctrlKey ||
				e.metaKey ||
				e.altKey ||
				e.defaultPrevented ||
				document.querySelector("dialog[open]") ||
				(e.target instanceof Element &&
					e.target.closest("input,textarea,select,[contenteditable]"))
			)
				return;
			if (e.key === "1" || e.key === "2") {
				const node = row.current;
				if (
					!node ||
					node.getBoundingClientRect().bottom < 0 ||
					node.getBoundingClientRect().top > innerHeight
				)
					return;
				const focus = document.activeElement?.closest(".grade-row");
				if (
					focus ? focus !== node : document.querySelector(".grade-row") !== node
				)
					return;
				e.preventDefault();
				node
					.querySelector<HTMLButtonElement>('[data-key="' + e.key + '"]')
					?.click();
			}
		}
		window.addEventListener("keydown", key);
		return () => window.removeEventListener("keydown", key);
	}, [hotkeys]);
	async function send(action: Grade) {
		if (pending || outcome || busy || !row.current) return;
		setPending(action);
		await grade(action, () => {
			setPending(undefined);
			setOutcome(action);
		}, row.current);
		setPending(undefined);
		setOutcome(undefined);
	}
	return (
		<div
			ref={row}
			className="grade-row"
			data-grade={outcome}
			aria-busy={!!pending}
			data-entry-id={entry.id}
			style={{
				...tint(value),
				viewTransitionName: lessMotion()
					? undefined
					: "problem-" + entry.id.replace(/[^a-z0-9-]/gi, ""),
			}}
		>
			<div className="grade-info">
				<div className="row">
					<a href={entry.url} target="_blank" rel="noreferrer">
						{entry.title} <ArrowUpRight size={16} />
					</a>
					{edit && (
						<button
							type="button"
							className="flat"
							disabled={busy}
							onClick={(e) => edit(e.currentTarget)}
							aria-label={"Edit " + entry.title}
						>
							<Pencil size={15} />
						</button>
					)}
				</div>
				<small>
					{getProblemMetadata(entry.url).platform} ·{" "}
					{late > 0
						? late + "d overdue"
						: late === 0
							? "Due today"
							: formatDay(entry.dueDay)}
				</small>
			</div>
			<div className="grade-reading">
				<Heat value={value} grade={outcome} duration={edit ? 360 : 520} />
				<div className="interval-ticks">
					{gaps.slice(0, 6).map((d, i) => (
						<span
							key={i}
							data-lit={
								outcome !== "need_help" &&
								i <= stage + (outcome === "solved" ? 1 : 0)
							}
						>
							{d}d
						</span>
					))}
				</div>
			</div>
			<div className="grade-actions">
				<button
					type="button"
					data-key="1"
					className="cut"
					disabled={busy || !!pending || !!outcome}
					onClick={() => send("solved")}
				>
					<kbd>1</kbd>
					<span className="grade-label">
						<span aria-hidden={pending === "solved"}>Recalled</span>
						{pending === "solved" && <span>Saving…</span>}
					</span>
				</button>
				<button
					type="button"
					data-key="2"
					className="subtle"
					disabled={busy || !!pending || !!outcome}
					onClick={() => send("need_help")}
				>
					<kbd>2</kbd>
					<span className="grade-label">
						<span aria-hidden={pending === "need_help"}>Needed help</span>
						{pending === "need_help" && <span>Saving…</span>}
					</span>
				</button>
			</div>
		</div>
	);
}
