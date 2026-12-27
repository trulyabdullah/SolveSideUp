import { formatDay } from "../domain/dates";
import type { Attempt } from "../domain/review";
import { useId } from "react";
import { Link } from "react-router";
import { LockKeyhole, CircleCheck } from "lucide-react";
import type { LibraryEntry } from "../domain/library";
import { badgeGoals, badgeProgress, type BadgeCode } from "../domain/badges";
import { awards, displayAward } from "../lib/community";
import { useAction, useRemote } from "./remote";
import "./badges.css";

const motifs: Record<BadgeCode, React.ReactNode> = {
	first: (
		<>
			<path d="M43 46v28m0-8q0-11 14-11h10q10 0 10-10" />
			<rect x="37" y="34" width="12" height="12" rx="3" />
			<rect x="37" y="74" width="12" height="12" rx="3" />
			<rect x="71" y="33" width="12" height="12" rx="3" />
		</>
	),
	recall: (
		<>
			<path d="M34 56a26 26 0 1 1 5 20M33 40l1 17 17-4" />
			<path d="m49 62 8 8 14-18" />
		</>
	),
	comeback: (
		<>
			<path d="m31 65 15-17 17 21 23-28m-16 0h16v16" />
			<path d="M32 82h55" opacity=".55" />
		</>
	),
	platforms3: (
		<>
			<path d="m60 34 27 15-27 15-27-15zM34 61l26 15 26-15M34 73l26 15 26-15" />
		</>
	),
	streak10: (
		<>
			<path d="M31 68h58M39 68a21 21 0 0 1 42 0M60 32v7M35 42l5 5M85 42l-5 5M43 77h34M53 85h14" />
		</>
	),
	streak100: (
		<>
			<path d="m27 79 21-35 10 18 13-26 23 43zM50 78l12-24 7 7 7-9 12 18" />
			<path d="M45 29v9m-5-4h10" />
		</>
	),
	solves50: (
		<>
			<path d="M33 42h22M33 42v17h11a11 11 0 1 1-10 16" />
			<rect x="66" y="41" width="20" height="39" rx="10" />
		</>
	),
	topics20: (
		<>
			<circle cx="60" cy="60" r="27" />
			<path
				d="m77 43-12 22-22 12 12-22z"
				fill="var(--light)"
				strokeWidth="2"
			/>
		</>
	),
};
function BadgeArt({ code }: { code: BadgeCode }) {
	const id = useId();
	return (
		<svg
			className={"badge-art " + code}
			viewBox="0 0 120 120"
			aria-hidden="true"
		>
			<defs>
				<linearGradient id={id} x1=".2" y1="0" x2=".7" y2="1">
					<stop stopColor="#fff" />
					<stop offset=".21" stopColor="var(--light)" />
					<stop offset=".43" stopColor="var(--tone)" />
					<stop offset=".55" stopColor="var(--core)" />
					<stop offset=".89" stopColor="var(--tone)" />
					<stop offset="1" stopColor="var(--light)" />
				</linearGradient>
			</defs>
			<path
				fill={`url(#${id})`}
				d="M60 2 109 29 111 88 60 118 9 88 11 29Z"
			/>
			<path
				d="M60 2v12L23 36l-12-7zM60 118v-13l38-22 13 5z"
				fill="white"
				opacity=".37"
			/>
			<path
				d="M9 88l14-6-1-45-11-8zM109 29l-12 8 1 46 13 5z"
				fill="#000"
				opacity=".25"
			/>
			<path
				d="M60 13 100 36v47l-40 23-40-23V36z"
				stroke="var(--light)"
				strokeWidth="1.4"
				fill="var(--core)"
			/>
			<path
				d="M21 37 60 14l39 23-78 45z"
				fill="var(--tone)"
				opacity=".23"
			/>
			<path
				d="m21 82 39 24 39-24-40 4z"
				fill="var(--tone)"
				opacity=".24"
			/>
			<g
				fill="none"
				stroke="var(--light)"
				strokeWidth="4.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				{motifs[code]}
			</g>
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
	history: Attempt[];
};
export function Badges({
	owner,
	entries,
	currentStreak,
	revision,
	history,
}: BadgeProps) {
	const { data, state, refresh, setData } = useRemote(
		() => awards(owner),
		owner + ":" + revision,
	);
	const { busy, msg, run } = useAction();
	const progress = badgeProgress(entries, currentStreak, history);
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
							className={
								"panel badge-card " +
								goal.code +
								(award ? " unlocked" : "")
							}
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
								<h2>{goal.label}</h2>
								<p>{goal.detail}</p>
								{award ? (
									<div className="badge-earned">
										<small>
											Earned {formatDay(award.earned_on)}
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
												{
													{
														streak: "Current streak",
														solves: "Distinct solves",
														topics: "Catalog topics",
														platforms: "Platforms",
														recall: "Reviews",
														comeback: "Comebacks",
													}[goal.metric]
												}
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
