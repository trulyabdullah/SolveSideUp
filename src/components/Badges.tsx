import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import { badgeGoals, collections, badgeProgress } from "../domain/badges";
import type { LibraryEntry } from "../domain/library";
import type { Attempt } from "../domain/review";
import { formatDay } from "../domain/dates";
import { awards, displayAward } from "../lib/community";
import { useAction, useRemote } from "./remote";
import { Modal } from "./Shell";
import { BadgeArt, order, tone } from "./BadgeArt";
import "./badges.css";

export { BadgeArt };
export function PublicBadge({ title }: { title: string }) {
	const goal = badgeGoals.find((g) => g.title === title);
	return (
		<span className="public-badge">
			{goal && (
				<span className="plate">
					#{String(badgeGoals.indexOf(goal) + 1).padStart(2, "0")}
				</span>
			)}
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
		"awards:" + owner + ":" + revision,
		true,
	);
	const { busy, msg, run } = useAction();
	const progress = badgeProgress(entries, currentStreak, history);
	const [params, change] = useSearchParams();
	const selected = badgeGoals.find((g) => g.code === params.get("badge"));
	const prize = data?.find((b) => b.code === selected?.code);
	const [published, setPublished] = useState(false);
	const swipe = useRef<number | null>(null);
	const [direction, setDirection] = useState(0);
	const step = (delta: number) => {
		if (selected && !busy) {
			setDirection(delta);
			change(
				{
					badge:
						order[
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
			<div className="gallery-intro">
				{data ? (
					<>
						<strong>
							{data.length} of {order.length} earned
						</strong>
						<div className="gallery-meter" aria-hidden="true">
							{order.map((code, i) => (
								<i
									key={code}
									className={i < data.length ? "earned" : undefined}
								/>
							))}
						</div>
					</>
				) : (
					<div className="gallery-placeholder" aria-hidden="true" />
				)}
				<p>Tap a badge to see its story and progress.</p>
			</div>
			{state}
			{data &&
				collections.map((group) => (
					<section key={group.title} className="collection">
						<h2>{group.title}</h2>
						<small>
							{
								group.codes.filter((code) => data.some((b) => b.code === code))
									.length
							}{" "}
							/ 3
						</small>
						<div className="badge-grid">
							{group.codes.map((code) => {
								const goal = badgeGoals.find((g) => g.code === code)!;
								const award = data.find((b) => b.code === code);
								return (
									<article key={code}>
										<button
											className="badge-choice"
											onClick={() => {
												setDirection(0);
												change({ badge: code });
												setPublished(false);
											}}
										>
											<span className="medallion">
												<BadgeArt code={code} locked={!award} />
												{!award && <LockKeyhole />}
											</span>
											<b>{goal.label}</b>
											<small>
												{award ? formatDay(award.earned_on) : "Locked"}
											</small>
										</button>
										{!award && (
											<progress
												aria-label={goal.title + " progress"}
												value={progress[goal.metric] ?? undefined}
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
				Badges start private. Open an earned badge to show it on your public
				profile. <Link to="/settings">Profile settings →</Link>
			</p>
			{selected && data && (
				<Modal
					label="Badge details"
					onKeyDown={(event) => {
						if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
							event.preventDefault();
							step(event.key === "ArrowLeft" ? -1 : 1);
						}
					}}
					close={() => change({}, { replace: true })}
				>
					<section
						className="badge-focus"
						data-direction={direction}
						style={tone(selected.code)}
						onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
						onTouchEnd={(e) => {
							const dx =
								e.changedTouches[0].clientX -
								(swipe.current ?? e.changedTouches[0].clientX);
							if (Math.abs(dx) > 65) step(dx < 0 ? 1 : -1);
						}}
					>
						<small>
							{collections[Math.floor(order.indexOf(selected.code) / 3)].title}
						</small>
						<h2 key={selected.code} aria-live="polite">
							{selected.label}
						</h2>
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
							<BadgeArt key={selected.code} code={selected.code} />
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
								<strong>Earned {formatDay(prize.earned_on)}</strong>
								<label className="switch-row">
									<span>Show on public profile</span>
									<input
										type="checkbox"
										aria-label={"Show " + selected.title + " on public profile"}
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
																visible: !a.visible,
															}
														: a,
												),
											);
											void run(async () => {
												try {
													await displayAward(owner, prize);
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
									{Math.min(selected.goal, progress[selected.metric] ?? 0)} /{" "}
									{selected.goal}
								</strong>
								<progress
									aria-label="Progress"
									value={progress[selected.metric] ?? undefined}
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
