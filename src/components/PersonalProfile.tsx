import { ProfileStrip } from "./KeyArt";
import { Link } from "react-router";
import { Connections } from "./Community";
import { SymbolMark } from "./Identity";
import { useRemote } from "./remote";
import { awards, getProfile } from "../lib/community";
import { badgeGoals } from "../domain/badges";
import { BadgeArt } from "./BadgeArt";
import { streaks, type Attempt } from "../domain/review";
import { formatDay } from "../domain/dates";
import type { LibraryEntry } from "../domain/library";
export function PersonalProfile({
	owner,
	entries,
	history,
	revision,
	today,
}: {
	owner: string;
	entries: LibraryEntry[];
	history: Attempt[];
	revision: number;
	today: string;
}) {
	const { data: profile, state: loadingProfile } = useRemote(
		() => getProfile(owner),
		"profile:" + owner,
	);
	const { data: earned, state: loadingAwards } = useRemote(
		() => awards(owner),
		"awards:" + owner + ":" + revision,
	);
	const state = loadingProfile ?? loadingAwards;
	// Reserve the cover while the private profile loads so navigation can
	// settle without waiting for either request.
	if (state || !earned)
		return (
			<div className="stack personal">
				<section className="panel profile-hero stack">
					<div className="profile-landscape" aria-hidden="true" />
					<div className="row">{state}</div>
				</section>
			</div>
		);
	if (!profile)
		return (
			<p>
				Choose a username in <Link to="/settings">Settings</Link>.
			</p>
		);
	const recent = [...earned]
		.sort((a, b) => b.earned_on.localeCompare(a.earned_on))
		.slice(0, 5);
	const streak = streaks(
		history.map((a) => a.practice_day),
		today,
	).current;
	return (
		<div className="stack personal">
			<section className="panel profile-hero stack">
				<div className="profile-landscape">
					<ProfileStrip handle={profile.handle} />
				</div>
				<div className="row spread">
					<div className="row id-line">
						<SymbolMark handle={profile.handle} />
						<div>
							<h2>{profile.display_name || profile.handle}</h2>
							<p>
								@{profile.handle} ·{" "}
								{profile.discoverable ? "Public" : "Private"}
							</p>
						</div>
					</div>
					<div className="row">
						{profile.discoverable && (
							<Link to={"/u/" + profile.handle}>View public page ↗</Link>
						)}
						<Link className="button subtle" to="/settings">
							Edit profile
						</Link>
					</div>
				</div>
				<div className="profile-facts">
					<div className="row profile-numbers">
						<span>
							<strong>
								{history.filter((a) => a.kind === "first_solve").length}
							</strong>{" "}
							Solved
						</span>
						<span>
							<strong>{streak}</strong> Day streak
						</span>
						<span>
							<strong>{earned.length}</strong> Badges
						</span>
					</div>
					<div className="row preview-line">
						<div className="row mini-awards">
							{recent.length ? (
								recent.map((a) => {
									const goal = badgeGoals.find((g) => g.code === a.code);
									return goal ? (
										<Link
											key={a.code}
											title={goal.label + " · " + formatDay(a.earned_on)}
											aria-label={goal.label}
											to={"/badges?badge=" + goal.code}
										>
											<BadgeArt code={goal.code} />
										</Link>
									) : null;
								})
							) : (
								<p>Log a solve to earn First Commit.</p>
							)}
						</div>
						<Link to="/badges">All badges →</Link>
					</div>
				</div>
			</section>
			<div className="profile-columns">
				<section className="panel stack">
					<h2>Connections</h2>
					<Connections owner={owner} personal />
				</section>
				<section className="panel stack logbook">
					<h2>Recent activity</h2>
					{!history.length && <p>Solves and reviews will appear here.</p>}
					{history.slice(0, 5).map((a) => (
						<div className="activity-line" key={a.id}>
							<strong>
								{entries.find((e) => e.id === a.entry_id)?.title ??
									"Deleted problem"}
							</strong>
							<small>
								{a.kind === "first_solve"
									? "Solved"
									: a.outcome === "solved"
										? "Reviewed"
										: "Needed help"}{" "}
								· {formatDay(a.practice_day)}
							</small>
						</div>
					))}
					<Link to="/calendar">Open calendar →</Link>
				</section>
			</div>
		</div>
	);
}
