import { useId, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import {
	badgeGoals,
	collections,
	badgeProgress,
	type BadgeCode,
} from "../domain/badges";
import type { LibraryEntry } from "../domain/library";
import type { Attempt } from "../domain/review";
import { formatDay } from "../domain/dates";
import { awards, displayAward } from "../lib/community";
import { useAction, useRemote } from "./remote";
import { Modal } from "./Shell";
import "./badges.css";

const order = collections.flatMap((group) => group.codes);
const colours = [
	["#094939", "#16d39d", "#bcffe4"],
	["#4b3579", "#b693ff", "#fbebff"],
	["#7c420e", "#ffbd42", "#fff6cd"],
];
const shapes = [
	"M33 15H107L126 34V103L104 124H36L14 103V34Z",
	"M70 7 101 16 124 40 132 71 121 102 98 124 70 132 42 124 19 102 8 71 16 40 39 16Z",
	"M10 36 41 16 70 30 99 16 130 36 115 98 70 133 25 98Z",
	"M60 9H80L132 61V79L80 131H60L8 79V61Z",
];
function tone(code: BadgeCode) {
	const [dark, gem, light] = colours[order.indexOf(code) % 3];
	return { "--dark": dark, "--gem": gem, "--shine": light } as CSSProperties;
}
export function BadgeArt({
	code,
	locked = false,
}: {
	code: BadgeCode;
	locked?: boolean;
}) {
	const id = useId();
	const series = Math.floor(order.indexOf(code) / 3);
	const tier = order.indexOf(code) % 3;
	const shape = shapes[series];
	const fill = (name: string) => "url(#" + id + name + ")";
	const scale = (size: number) =>
		"translate(70 70) scale(" + size + ") translate(-70 -70)";
	return (
		<svg
			className={"badge-art" + (locked ? " sealed" : "")}
			style={tone(code)}
			viewBox="0 0 140 144"
			aria-hidden="true"
		>
			<defs>
				<linearGradient
					id={id + "silver"}
					x1="0"
					x2=".55"
					y1="0"
					y2="1"
				>
					{[
						"#706e70",
						"#fcfcfa",
						"#b6b4b2",
						"#fff",
						"#e3ded6",
						"#6e6d71",
						"#f8f7ef",
						"#77777a",
					].map((color, i) => (
						<stop key={i} offset={i / 7} stopColor={color} />
					))}
				</linearGradient>
				<linearGradient id={id + "gem"} x1=".1" y1="0" x2=".9" y2=".8">
					{[
						"var(--dark)",
						"var(--gem)",
						"var(--shine)",
						"var(--gem)",
						"var(--dark)",
					].map((color, i) => (
						<stop key={i} offset={i / 4} stopColor={color} />
					))}
				</linearGradient>
				<linearGradient id={id + "enamel"} x2=".25" y2="1">
					<stop stopColor="#484749" />
					<stop offset=".6" stopColor="#161519" />
					<stop offset="1" stopColor="#282727" />
				</linearGradient>
			</defs>
			<path d={shape} fill="#373536" transform="translate(0 4)" />
			<path
				d={shape}
				fill={fill("silver")}
				stroke="#ddd"
				strokeWidth=".8"
			/>
			<path
				d={shape}
				transform={scale(0.9)}
				fill={fill("enamel")}
				stroke="#4a4646"
				strokeWidth="2"
			/>
			<path
				d={shape}
				transform={scale(0.84)}
				fill={fill("gem")}
				stroke="var(--shine)"
				strokeWidth=".9"
			/>
			<path
				d={shape}
				transform={scale(0.68)}
				fill={fill("enamel")}
				stroke="var(--dark)"
				strokeWidth="2"
			/>
			<g
				fill="none"
				stroke={fill("gem")}
				strokeWidth="8"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				{series === 0 && (
					<>
						<path d="m54 51-17 16 17 15m32-31 17 16-17 15" />
						<path
							d="m76 44-12 46"
							stroke={fill("silver")}
							strokeWidth="6"
						/>
					</>
				)}
				{series === 1 && (
					<>
						<path d="M95 54a28 28 0 1 1-47-5l11-8m-19 0 19-1-3 18" />
						<path
							d="m59 69 8 8 15-17"
							stroke={fill("silver")}
							strokeWidth="5"
						/>
					</>
				)}
				{series === 2 && (
					<>
						<path
							d="m32 83 22-29 14 19 14-24 24 34Z"
							fill={fill("gem")}
							strokeWidth="2"
						/>
						<path
							d="m52 83 24-32 24 32"
							stroke={fill("silver")}
							strokeWidth="6"
						/>
					</>
				)}
				{series === 3 &&
					(tier === 0 ? (
						<path d="M51 53h23a19 19 0 1 1 0 38H59M61 40 47 53l14 14" />
					) : tier === 1 ? (
						<path
							d="m70 42 27 14-27 14-27-14zM44 72l26 14 26-14M50 90l20 10 20-10"
							strokeWidth="6"
						/>
					) : (
						<>
							<path
								d="m70 37 9 23 23 9-23 8-9 24-9-24-23-8 23-9Z"
								fill={fill("gem")}
								strokeWidth="1"
							/>
							<path
								d="M70 37v64L61 77 38 69l32 1"
								fill="#fff"
								opacity=".53"
								stroke="none"
							/>
						</>
					))}
			</g>
			<path d="m32 39 27-14h35L38 88z" fill="white" opacity=".07" />
			<g fill="var(--shine)">
				{Array.from({ length: tier + 1 }, (_, i) => (
					<rect
						key={i}
						x={68.5 - tier * 3 + i * 6}
						y="100"
						width="3"
						height="6"
						rx="1"
					/>
				))}
			</g>
		</svg>
	);
}
export function PublicBadge({ title }: { title: string }) {
	const goal = badgeGoals.find((g) => g.title === title);
	return (
		<span className="public-badge">
			{goal && <BadgeArt code={goal.code} />}
			{goal?.label ?? title}
		</span>
	);
}
export function Badges({
	owner,
	entries,
	currentStreak,
	revision,
	history,
}: {
	owner: string;
	entries: LibraryEntry[];
	currentStreak: number | null;
	revision: number;
	history: Attempt[];
}) {
	const { data, state, refresh, setData } = useRemote(
		() => awards(owner),
		owner + ":" + revision,
	);
	const { busy, msg, run } = useAction();
	const progress = badgeProgress(entries, currentStreak, history);
	const [params, change] = useSearchParams();
	const selected = badgeGoals.find((g) => g.code === params.get("badge"));
	const prize = data?.find((b) => b.code === selected?.code);
	const [published, setPublished] = useState(false);
	const swipe = useRef<number | null>(null);
	const step = (delta: number) => {
		if (selected && !busy) {
			change(
				{
					badge: order[
						(order.indexOf(selected.code) + order.length + delta) %
							order.length
					],
				},
				{ replace: true },
			);
			setPublished(false);
		}
	};
	return (
		<div className="stack badge-page">
			<div className="row spread">
				<p>Tap a badge to see its story and progress.</p>
				{data && (
					<strong>
						{data.length} of {order.length} earned
					</strong>
				)}
			</div>
			{state}
			{data &&
				collections.map((group) => (
					<section key={group.title} className="collection">
						<h2>{group.title}</h2>
						<small>
							{
								group.codes.filter((code) =>
									data.some((b) => b.code === code),
								).length
							}{" "}
							/ 3
						</small>
						<div className="badge-grid">
							{group.codes.map((code) => {
								const goal = badgeGoals.find(
									(g) => g.code === code,
								)!;
								const award = data.find((b) => b.code === code);
								return (
									<article key={code}>
										<button
											className="badge-choice"
											onClick={() => {
												change({ badge: code });
												setPublished(false);
											}}
										>
											<span className="medallion">
												<BadgeArt
													code={code}
													locked={!award}
												/>
												{!award && <LockKeyhole />}
											</span>
											<b>{goal.label}</b>
											<small>
												{award
													? formatDay(award.earned_on)
													: "Locked"}
											</small>
										</button>
										{!award && (
											<progress
												aria-label={
													goal.title + " progress"
												}
												value={
													progress[goal.metric] ??
													undefined
												}
												max={goal.goal}
											/>
										)}
									</article>
								);
							})}
						</div>
					</section>
				))}
			<p>
				Badges start private. Open an earned badge to show it on your
				public profile. <Link to="/settings">Profile settings →</Link>
			</p>
			{selected && data && (
				<Modal
					label="Badge details"
					close={() => change({}, { replace: true })}
				>
					<section
						className="badge-focus"
						style={tone(selected.code)}
						onTouchStart={(e) =>
							(swipe.current = e.touches[0].clientX)
						}
						onTouchEnd={(e) => {
							const dx =
								e.changedTouches[0].clientX -
								(swipe.current ?? e.changedTouches[0].clientX);
							if (Math.abs(dx) > 65) step(dx < 0 ? 1 : -1);
						}}
					>
						<small>
							{
								collections[
									Math.floor(order.indexOf(selected.code) / 3)
								].title
							}
						</small>
						<h2>{selected.label}</h2>
						<p>{selected.detail}</p>
						<div className="badge-stage">
							<button
								className="icon"
								aria-label="Previous badge"
								disabled={busy}
								onClick={() => step(-1)}
							>
								<ChevronLeft />
							</button>
							<BadgeArt
								key={selected.code}
								code={selected.code}
							/>
							<button
								className="icon"
								aria-label="Next badge"
								disabled={busy}
								onClick={() => step(1)}
							>
								<ChevronRight />
							</button>
						</div>
						{prize ? (
							<>
								<strong>
									Earned {formatDay(prize.earned_on)}
								</strong>
								<label className="switch-row">
									<span>Show on public profile</span>
									<input
										type="checkbox"
										aria-label={
											"Show " +
											selected.title +
											" on public profile"
										}
										checked={prize.visible}
										disabled={busy}
										onChange={() => {
											const previous = data;
											setPublished(true);
											setData(
												data.map((a) =>
													a.code === prize.code
														? {
																...a,
																visible:
																	!a.visible,
															}
														: a,
												),
											);
											void run(async () => {
												try {
													await displayAward(
														owner,
														prize,
													);
												} catch (error) {
													setData(previous);
													throw error;
												} finally {
													refresh();
												}
											}, "Badge visibility saved.");
										}}
									/>
								</label>
								{published && msg}
							</>
						) : (
							<>
								<strong>
									Locked ·{" "}
									{Math.min(
										selected.goal,
										progress[selected.metric] ?? 0,
									)}{" "}
									/ {selected.goal}
								</strong>
								<progress
									aria-label="Progress"
									value={
										progress[selected.metric] ?? undefined
									}
									max={selected.goal}
								/>
							</>
						)}
					</section>
				</Modal>
			)}
		</div>
	);
}
