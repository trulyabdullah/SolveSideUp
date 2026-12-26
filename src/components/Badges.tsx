import { useId } from "react";
import { Link } from "react-router";
import { LockKeyhole, CircleCheck } from "lucide-react";
import type { LibraryEntry } from "../domain/library";
import { badgeGoals, badgeProgress, type BadgeCode } from "../domain/badges";
import { awards, displayAward } from "../lib/community";
import { useAction, useRemote } from "./remote";
import "./badges.css";

// Flat enamel pins. Each mark has a distinct silhouette and palette.
function BadgeArt({ code }: { code: BadgeCode }) {
	const id = useId();
	return (
		<svg
			className={"badge-art " + code}
			viewBox="0 0 120 128"
			aria-hidden="true"
		>
			<defs>
				<linearGradient id={id} x1="0" y1="0" x2="0.8" y2="1">
					<stop stopColor="var(--enamel-light)" />
					<stop offset="1" stopColor="var(--enamel)" />
				</linearGradient>
			</defs>
			<path
				fill="var(--rim)"
				d="M60 6 105 27 110 76 89 105 60 123 31 105 10 76 15 27Z"
			/>
			<path
				fill={`url(#${id})`}
				stroke="var(--rim)"
				strokeWidth="3"
				strokeLinejoin="round"
				d="M60 4 105 25 110 72 89 101 60 119 31 101 10 72 15 25Z"
			/>
			<path
				fill="none"
				stroke="#fff"
				strokeOpacity=".72"
				strokeWidth="1.7"
				d="m60 11 39 18 5 41-20 27-24 15-24-15-20-27 5-41z"
			/>
			<path
				fill="var(--core)"
				d="m60 16 34 16 5 37-18 24-21 13-21-13-18-24 5-37z"
			/>
			{code === "streak10" && (
				<>
					<circle cx="60" cy="56" r="20" fill="#ffb33d" />
					<path
						d="M60 25v6M36 33l5 5m-13 13 6 1m50-19-5 5m13 13-6 1"
						stroke="#ffe3a6"
						strokeWidth="3.5"
						strokeLinecap="round"
					/>
					<path
						d="M24 69 40 55l13 6 24-13 20 16-20 27-17 11-20-12z"
						fill="#207268"
					/>
					<path
						d="M27 72 43 63l31 7 23-6-18 26-19 14-20-13z"
						fill="#103e40"
					/>
					<path
						d="m36 73 51-1-29 7 12 3-21 12 9-10-13-4 20-5z"
						fill="#ffdc8e"
					/>
				</>
			)}
			{code === "streak100" && (
				<>
					<path
						d="m61 23 2.7 7 7.3 2.6-7.3 2.6L61 43l-2.8-7.8-7.2-2.6 7.2-2.6zM34 43h5v5h-5zm46-5h4v4h-4z"
						fill="#fee09e"
					/>
					<path
						d="m23 67 18-15 13 10 11-18 9 15 8-6 15 15-18 24-19 13-21-13z"
						fill="#8b86d3"
					/>
					<path
						d="m26 71 14-11 7 9 18-25 19 28 10-4-15 24-19 13-20-13z"
						fill="#d5ceff"
					/>
					<path d="m65 44-8 26 13-5-9 18 23-11z" fill="#6962ad" />
					<path
						d="m31 78 15-9 12 13 20-7 11 4-9 13-20 13-20-13z"
						fill="#423d79"
					/>
					<path
						d="m37 57 4-5 6 5-5-1-2 2zm17 2 11-15 11 16-9-6-4 6-4-4z"
						fill="white"
					/>
				</>
			)}
			{code === "solves50" && (
				<>
					<rect
						x="30"
						y="34"
						width="60"
						height="44"
						rx="5"
						fill="#0c4240"
						stroke="#d2ffe8"
						strokeWidth="3"
					/>
					<path d="M31 46h58" stroke="#d2ffe8" strokeWidth="2" />
					<path
						d="m48 54-9 8 9 8m24 0 9-8-9-8m-8-3-8 22"
						stroke="#a4f6c8"
						strokeWidth="3.5"
						strokeLinecap="round"
						strokeLinejoin="round"
						fill="none"
					/>
					<path
						d="m48 85 12 7 12-7"
						stroke="#ffce71"
						strokeLinecap="round"
						strokeWidth="4"
						fill="none"
					/>
				</>
			)}
			{code === "topics20" && (
				<>
					<path d="m60 27 27 15v30L60 88 33 72V42Z" fill="#b8eafa" />
					<path d="m60 58 27-16v30L60 88Z" fill="#5197d6" />
					<path d="m60 58-27-16v30l27 16z" fill="#76cbdf" />
					<path
						d="m33 42 27 16 27-16M60 58v30M46 34l28 16v30M74 34 46 50v30M33 57l27 16 27-16"
						fill="none"
						stroke="var(--core)"
						strokeWidth="3"
					/>
					<path d="m60 28 11 6-11 6-11-6z" fill="#ffcc68" />
				</>
			)}
		</svg>
	);
}

export function PublicBadge({ title }: { title: string }) {
	const goal = badgeGoals.find((g) => g.title === title);
	return (
		<span className="public-badge row">
			{goal && <BadgeArt code={goal.code} />}
			{title}
		</span>
	);
}

type BadgeProps = {
	owner: string;
	entries: LibraryEntry[];
	currentStreak: number | null;
	revision: number;
};
export function Badges({
	owner,
	entries,
	currentStreak,
	revision,
}: BadgeProps) {
	const { data, state, refresh, setData } = useRemote(
		() => awards(owner),
		owner + ":" + revision,
	);
	const { busy, msg, run } = useAction();
	const progress = badgeProgress(entries, currentStreak);
	const total = badgeGoals.filter((goal) =>
		data?.some((b) => b.code === goal.code),
	).length;
	return (
		<div className="stack badge-page">
			<div className="row spread badge-overview">
				<div>
					<h2>Your collection</h2>
					<p>
						Earned badges are yours to keep, even if a streak ends.
					</p>
				</div>
				{data && (
					<span className="badge-count">
						{total} of {badgeGoals.length} earned
					</span>
				)}
			</div>
			{state}
			{msg}
			<div className="badge-grid">
				{badgeGoals.map((goal) => {
					const award = data?.find((b) => b.code === goal.code);
					const value = award ? goal.goal : progress[goal.metric];
					return (
						<article
							key={goal.code}
							className={"panel badge-card " + goal.code}
							aria-label={goal.title}
						>
							<div className="badge-backdrop">
								<BadgeArt code={goal.code} />
								{data && (
									<span
										className={
											"badge-status row" +
											(award ? " earned" : "")
										}
									>
										{award ? (
											<CircleCheck size={14} />
										) : (
											<LockKeyhole size={13} />
										)}{" "}
										{award ? "Earned" : "Locked"}
									</span>
								)}
							</div>
							<div className="badge-details">
								<h2>{goal.title}</h2>
								<p>{goal.detail}</p>
								{award ? (
									<div className="badge-earned">
										<small>
											Earned{" "}
											{new Date(
												award.earned_on + "T00:00Z",
											).toLocaleDateString("en-US", {
												month: "short",
												day: "numeric",
												year: "numeric",
												timeZone: "UTC",
											})}
										</small>
										<label className="row">
											<input
												type="checkbox"
												checked={award.visible}
												disabled={busy}
												aria-label={
													"Show " +
													goal.title +
													" on public profile"
												}
												onChange={() => {
													if (!data || busy) return;
													const previous = data;
													setData(
														data.map((item) =>
															item.code ===
															award.code
																? {
																		...item,
																		visible:
																			!award.visible,
																	}
																: item,
														),
													);
													void run(async () => {
														try {
															await displayAward(
																owner,
																award,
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
											Show on public profile
										</label>
									</div>
								) : (
									<div className="badge-progress">
										<span className="row spread">
											<small>
												{goal.metric === "streak"
													? "Current streak"
													: goal.metric === "solves"
														? "Distinct solves"
														: "Catalog topics"}
											</small>
											<b>
												{value === null
													? "—"
													: Math.min(
															value,
															goal.goal,
														)}{" "}
												/ {goal.goal}
											</b>
										</span>
										<progress
											aria-label={
												goal.title + " progress"
											}
											value={value ?? undefined}
											max={goal.goal}
										/>
									</div>
								)}
							</div>
						</article>
					);
				})}
			</div>
			<p className="badge-note">
				Badges start private. Choose which earned badges to display here
				and publish your profile in <Link to="/settings">Settings</Link>
				.
			</p>
		</div>
	);
}
