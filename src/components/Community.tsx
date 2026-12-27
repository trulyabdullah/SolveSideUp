import { useState } from "react";
import { useAction, useRemote } from "./remote";
import { PublicBadge } from "./Badges";
import { Link, useLocation } from "react-router";
import {
	ArrowUp,
	ArrowDown,
	Plus,
	X,
	ArrowUpRight,
	RefreshCw,
} from "lucide-react";
import { type LibraryEntry, getProblemMetadata } from "../domain/library";
import { monday } from "../domain/review";
import { Identity, SymbolMark, useHandle } from "./Identity";
import { ActivityMap } from "./ActivityMap";
import { formatDay, formatInstant } from "../domain/dates";
import { Footer } from "./Policies";
import { ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { shiftDay } from "../domain/practiceDay";

import { Logo, Modal } from "./Shell";
import {
	community,
	getProfile,
	saveProfile,
	edit,
	type Profile,
	type Collection,
	type Activity,
	type Person,
	type PublicProfile,
	type PublicList,
	type Score,
} from "../lib/community";

const initial: Profile = {
	handle: "",
	display_name: "",
	links: [],
	discoverable: false,
	ranked: false,
	share_network: false,
	share_stats: false,
	share_calendar: false,
	activity: false,
};
export function ProfileSettings({ owner }: { owner: string }) {
	const { data, state, refresh } = useRemote(() => getProfile(owner), owner);
	const [draft, setDraft] = useState<Profile>();
	const p = draft ?? data ?? initial;
	const validation = useHandle(p.handle, data?.handle);
	const { msg, busy, run } = useAction();
	if (state) return state;
	return (
		<form
			className="panel stack"
			onSubmit={(e) => {
				e.preventDefault();
				if (!validation.ready) return;
				void run(async () => {
					const next = {
						...p,
						display_name: p.display_name.trim(),
						links: p.links.map((x) => x?.trim()).filter(Boolean),
					};
					await saveProfile(owner, next);
					setDraft(next);
					refresh();
				}, "Profile saved.");
			}}
		>
			<div className="row spread">
				<h2>Profile & sharing</h2>
				{data?.discoverable && (
					<Link to={"/u/" + data.handle}>View profile ↗</Link>
				)}
			</div>
			<p>
				Sharing is optional. A public list can be shared even if your
				profile is private.
			</p>
			<Identity
				name={p.display_name}
				handle={p.handle}
				onHandle={(handle) => setDraft({ ...p, handle })}
				onName={(display_name) => setDraft({ ...p, display_name })}
				validation={validation}
			/>
			<fieldset className="stack">
				<legend>Profile links · up to three</legend>
				{[0, 1, 2].map((i) => (
					<input
						key={i}
						aria-label={"Link " + (i + 1)}
						type="url"
						maxLength={2048}
						placeholder="https://"
						value={p.links[i] ?? ""}
						onChange={(e) => {
							const links = [...p.links];
							links[i] = e.target.value;
							setDraft({ ...p, links });
						}}
					/>
				))}
			</fieldset>
			{(
				[
					[
						"discoverable",
						"Publish my profile, selected badges and links",
					],
					[
						"share_stats",
						"Show solves and streak on my public profile",
					],
					[
						"share_calendar",
						"Show daily activity on my public profile",
					],
					[
						"share_network",
						"Show follower and following counts on my public profile",
					],
					["activity", "Share first solves with followers"],
					[
						"ranked",
						"Show my username, solve count and weekly points on the leaderboard",
					],
				] as const
			).map(([key, label]) => (
				<label className="row" key={key}>
					<input
						type="checkbox"
						checked={!!p[key]}
						onChange={() => setDraft({ ...p, [key]: !p[key] })}
					/>
					{label}
				</label>
			))}
			{msg}
			<button disabled={busy || !validation.ready}>
				{busy ? "Saving…" : "Save profile"}
			</button>
		</form>
	);
}
function PageButtons({
	start,
	update,
	count,
}: {
	start: number;
	update: (n: number) => void;
	count: number;
}) {
	return start || count === 20 ? (
		<div className="row spread">
			<button
				className="subtle"
				disabled={!start}
				onClick={() => update(start - 20)}
			>
				Previous
			</button>
			<small>Page {start / 20 + 1}</small>
			<button
				className="subtle"
				disabled={count < 20}
				onClick={() => update(start + 20)}
			>
				Next
			</button>
		</div>
	) : null;
}
function Follow({
	owner,
	person,
	refresh,
}: {
	owner: string;
	person: Person;
	refresh: () => void;
}) {
	const { busy, msg, run } = useAction();
	return (
		<div>
			{msg}
			<button
				className={person.following ? "subtle" : ""}
				disabled={busy}
				onClick={() =>
					run(async () => {
						await edit(
							owner,
							person.following ? "unfollow" : "follow",
							{ handle: person.handle },
						);
						refresh();
					})
				}
			>
				{person.following ? "Unfollow" : "Follow"}
			</button>
		</div>
	);
}
export function Community({ owner }: { owner: string }) {
	const searchParams = useLocation().search;
	const [feed, setFeed] = useState(searchParams !== "?discover");
	const [query, search] = useState("");
	const [start, update] = useState(0);
	const { state, data, refresh } = useRemote(
		() =>
			community<(Person | Activity)[]>(
				feed ? "feed" : "discover",
				feed ? "" : query,
				start,
			),
		[owner, start, query, feed].join("/"),
	);
	return (
		<section className="panel stack">
			<div className="row spread">
				<div className="row">
					{["Following", "Discover"].map((name, i) => (
						<button
							className={(i === 0) === feed ? "" : "subtle"}
							key={name}
							onClick={() => {
								setFeed(i === 0);
								update(0);
							}}
						>
							{name}
						</button>
					))}
				</div>
				<button aria-label="Refresh" className="icon" onClick={refresh}>
					<RefreshCw />
				</button>
			</div>
			{!feed && (
				<label>
					Find a public profile
					<input
						type="search"
						value={query}
						placeholder="Search usernames"
						onChange={(e) => {
							search(e.target.value);
							update(0);
						}}
					/>
				</label>
			)}
			{state}
			{data?.length === 0 && (
				<p className="empty">
					{feed
						? "Follow a public profile in Discover to see shared solves and lists."
						: "No profiles found."}
				</p>
			)}
			{data?.map((r, i) =>
				"following" in r ? (
					<div className="row spread stat" key={r.handle}>
						<Link to={"/u/" + r.handle}>
							{r.name} @{r.handle}
						</Link>
						<Follow owner={owner} person={r} refresh={refresh} />
					</div>
				) : (
					<div className="stat" key={i}>
						<b>@{r.handle}</b>{" "}
						{r.list_id ? (
							<>
								published{" "}
								<Link to={"/list/" + r.list_id}>{r.title}</Link>
							</>
						) : (
							<>solved {r.title}</>
						)}
						<p>{formatInstant(r.happened)}</p>
					</div>
				),
			)}
			<PageButtons
				start={start}
				update={update}
				count={data?.length ?? 0}
			/>
		</section>
	);
}
export function Board() {
	const current = monday(new Date().toISOString().slice(0, 10));
	const [selected, setWeek] = useState<string | null>(null);
	const week = selected ?? current;
	const [following, show] = useState(false);
	const [start, update] = useState(0);
	const { data, state } = useRemote(
		() =>
			community<Score[]>(
				following ? "comparison" : "weekly",
				week,
				start,
			),
		[week, start, following].join(":"),
	);
	const move = (offset: number) => {
		const day = shiftDay(week, offset);
		setWeek(day >= current ? null : day);
		update(0);
	};
	return (
		<section className="panel stack weekly">
			<div className="row spread">
				<div className="segmented">
					{["Global", "Following"].map((label, i) => (
						<button
							key={label}
							aria-pressed={following === !!i}
							onClick={() => {
								show(!!i);
								update(0);
							}}
						>
							{label}
						</button>
					))}
				</div>
				<div className="week-controls row">
					<button
						className="icon"
						aria-label="Previous week"
						onClick={() => move(-7)}
					>
						<ChevronLeft />
					</button>
					<strong>
						{formatDay(week)} – {formatDay(shiftDay(week, 6))}
					</strong>
					<button
						className="icon"
						aria-label="Next week"
						disabled={week >= current}
						onClick={() => move(7)}
					>
						<ChevronRight />
					</button>
				</div>
			</div>
			{state}
			{!!data?.length && (
				<table>
					<thead>
						<tr>
							<th>Rank</th>
							<th>Username</th>
							<th>Solved</th>
							<th>Points</th>
						</tr>
					</thead>
					<tbody>
						{data.map((row) => (
							<tr
								key={row.handle}
								className={row.mine ? "mine" : ""}
							>
								<td>#{row.rank}</td>
								<td>
									{row.discoverable ? (
										<Link to={"/u/" + row.handle}>
											@{row.handle}
										</Link>
									) : (
										"@" + row.handle
									)}{" "}
									{row.mine && <em>You</em>}
								</td>
								<td>{row.solved}</td>
								<td>
									<b>{row.points}</b>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			{data &&
				!start &&
				(!data.length ||
					(following && !data.some((row) => !row.mine))) && (
					<div className="empty">
						<h3>
							{following
								? "No shared scores from people you follow."
								: "No shared scores yet."}
						</h3>
						<Link
							to={following ? "/community?discover" : "/settings"}
						>
							{following
								? "Discover developers"
								: "Join in Settings"}{" "}
							→
						</Link>
					</div>
				)}
			<PageButtons
				start={start}
				update={update}
				count={data?.length ?? 0}
			/>
			<details>
				<summary>How scoring works</summary>
				<p>
					First solves only, self-reported. Easy 1 · Medium 2 · Hard 3
					· Other 1.
				</p>
				<p>
					We count local practice days from Monday to Sunday. The new
					week opens Monday at midnight UTC.
				</p>
				<p>
					Following compares you with people you follow who share
					scores. <Link to="/settings">Manage participation</Link>
				</p>
			</details>
		</section>
	);
}
export function Lists({
	owner,
	entries,
}: {
	owner: string;
	entries: LibraryEntry[];
}) {
	const { state, data, refresh } = useRemote(
		() => community<Collection[]>("own_lists"),
		owner,
	);
	const [draft, setDraft] = useState<Collection | null>(null);
	const [selected, select] = useState("");
	const { busy, msg, run } = useAction();
	const remaining = entries.filter(
		(e) => !e.archived && !draft?.items.some((item) => item.id === e.id),
	);
	function move(i: number, j: number) {
		if (!draft) return;
		const items = draft.items.slice();
		[items[i], items[j]] = [items[j], items[i]];
		setDraft({ ...draft, items });
	}
	function open(list: Collection) {
		select("");
		setDraft(list);
	}
	return (
		<section className="panel stack">
			<div className="row spread">
				<h2>Problem lists</h2>
				<button
					onClick={() =>
						open({
							title: "",
							description: "",
							items: [],
							published: false,
						})
					}
				>
					<Plus />
					New list
				</button>
			</div>
			<p>
				Organize problems without duplicating review schedules. Lists
				start private.
			</p>
			{state}
			{data?.map((l) => (
				<div className="row spread stat" key={l.id}>
					<div>
						<h3>{l.title}</h3>
						<p>
							{l.items.length}{" "}
							{l.items.length === 1 ? "problem" : "problems"} ·{" "}
							{l.published ? "Published" : "Private"}
						</p>
					</div>
					<div className="row">
						{l.published && (
							<Link to={"/list/" + l.id}>Open public link ↗</Link>
						)}
						<button className="subtle" onClick={() => open(l)}>
							Edit
						</button>
					</div>
				</div>
			))}
			{draft && (
				<Modal
					label="List editor"
					close={() => {
						if (!busy) setDraft(null);
					}}
				>
					<form
						className="stack"
						onSubmit={(e) => {
							e.preventDefault();
							void run(async () => {
								await edit(owner, "save_list", draft);
								setDraft(null);
								refresh();
							});
						}}
					>
						<h2>{draft.id ? "Edit list" : "Create list"}</h2>
						<label>
							List title
							<input
								required
								maxLength={120}
								value={draft.title}
								onChange={(e) =>
									setDraft({
										...draft,
										title: e.target.value,
									})
								}
							/>
						</label>
						<label>
							Description
							<textarea
								maxLength={1000}
								value={draft.description}
								onChange={(e) =>
									setDraft({
										...draft,
										description: e.target.value,
									})
								}
							/>
						</label>
						<label>
							Add from library
							<select
								value={selected}
								onChange={(e) => select(e.target.value)}
							>
								<option value="">Choose a problem</option>
								{remaining.map((entry) => (
									<option key={entry.id} value={entry.id}>
										{entry.title}
									</option>
								))}
							</select>
						</label>
						<button
							type="button"
							disabled={!selected}
							className="subtle"
							onClick={() => {
								const entry = remaining.find(
									(e) => e.id === selected,
								)!;
								setDraft({
									...draft,
									items: [
										...draft.items,
										{ id: entry.id, title: entry.title },
									],
								});
								select("");
							}}
						>
							Add to list
						</button>
						{draft.items.map((item, i) => (
							<div className="stat" key={item.id}>
								<div className="row spread">
									<strong>Problem {i + 1}</strong>
									<div className="row">
										<button
											type="button"
											className="icon"
											aria-label="Move up"
											disabled={i === 0}
											onClick={() => move(i, i - 1)}
										>
											<ArrowUp />
										</button>
										<button
											type="button"
											className="icon"
											aria-label="Move down"
											disabled={
												i === draft.items.length - 1
											}
											onClick={() => move(i, i + 1)}
										>
											<ArrowDown />
										</button>
										<button
											type="button"
											className="icon"
											aria-label="Remove problem"
											onClick={() =>
												setDraft({
													...draft,
													items: draft.items.filter(
														(x) => x.id !== item.id,
													),
												})
											}
										>
											<X />
										</button>
									</div>
								</div>
								<label>
									Public title
									<input
										required
										maxLength={200}
										value={item.title}
										onChange={(e) =>
											setDraft({
												...draft,
												items: draft.items.map((x) =>
													x === item
														? {
																...x,
																title: e.target
																	.value,
															}
														: x,
												),
											})
										}
									/>
								</label>
								<small>
									{entries.find((e) => e.id === item.id)?.url}
								</small>
							</div>
						))}
						<label className="row">
							<input
								type="checkbox"
								checked={draft.published}
								onChange={(e) =>
									setDraft({
										...draft,
										published: e.target.checked,
									})
								}
							/>
							Publish to anyone with the link
						</label>
						{draft.published && (
							<p>
								This also appears in followers’ feeds and on
								your profile if public. Visitors can see your
								username, list details, public titles and
								complete problem URLs. Check links for private
								parameters before publishing.
							</p>
						)}
						{msg}
						<button disabled={busy}>
							{busy
								? "Saving…"
								: draft.published
									? "Save and publish"
									: "Save privately"}
						</button>
					</form>
				</Modal>
			)}
		</section>
	);
}

export function PublicPage({ owner }: { owner?: string }) {
	const [, kind, key] = useLocation().pathname.split("/");
	const isList = kind === "list";
	const { state, data, refresh } = useRemote(
		() =>
			community<PublicList | PublicProfile | null>(
				isList ? "list" : "profile",
				key,
			),
		[kind, key, owner].join("/"),
	);
	const [copy, setCopy] = useState("Copy link");
	return (
		<main className="public-page stack">
			<div className="row spread">
				<Logo />
				<Link className="subtle button" to="/">
					{owner ? "Back to Today" : "Sign in"}
				</Link>
			</div>
			{state ??
				(!data ? (
					<h1>Page unavailable</h1>
				) : "items" in data ? (
					<section className="panel stack">
						<span className="eyebrow">
							Problem list · @{data.handle}
						</span>
						<h1>{data.title}</h1>
						<p>{data.description}</p>
						{data.items?.map((entry, i) => (
							<div key={i} className="row spread stat">
								<a
									href={entry.url}
									rel="noopener noreferrer"
									target="_blank"
								>
									{i + 1}. {entry.title}{" "}
									<ArrowUpRight size={16} />
								</a>
								<small>
									{getProblemMetadata(entry.url).platform}
								</small>
							</div>
						))}
					</section>
				) : (
					<section className="panel stack">
						<div className="row spread">
							<div className="row">
								<SymbolMark handle={data.handle} />
								<h1>{data.name || data.handle}</h1>
							</div>
							<button
								className="subtle"
								onClick={async () => {
									try {
										await navigator.clipboard.writeText(
											location.href,
										);
										setCopy("Link copied");
									} catch {
										setCopy("Copy the address above");
									}
								}}
							>
								<Copy />
								{copy}
							</button>
						</div>
						<p>@{data.handle}</p>
						{[
							data.solved,
							data.streak,
							data.followers,
							data.following_count,
						].some((n) => n !== undefined) && (
							<div className="row profile-numbers">
								{[
									[data.solved, "Solved"],
									[data.streak, "Day streak"],
									[data.followers, "Followers"],
									[data.following_count, "Following"],
								].map(
									([n, label]) =>
										n !== undefined && (
											<span key={label}>
												<strong>{n}</strong> {label}
											</span>
										),
								)}
							</div>
						)}
						{data.activity_days && data.today && (
							<ActivityMap
								days={data.activity_days}
								today={data.today}
							/>
						)}
						{data.badges.length > 0 && <h2>Badges</h2>}
						{data.badges.length > 0 && (
							<div className="row">
								{data.badges.map((b) => (
									<PublicBadge key={b} title={b} />
								))}
							</div>
						)}
						{data.links.map((link, i) => (
							<a
								key={i}
								href={link}
								target="_blank"
								rel="noopener noreferrer"
							>
								{link}
							</a>
						))}
						{owner && !data.mine && (
							<Follow
								owner={owner}
								person={data}
								refresh={refresh}
							/>
						)}
						<h2>Published lists</h2>
						{!data.lists.length && <p>No published lists.</p>}
						{data.lists.map((l) => (
							<Link key={l.id} to={"/list/" + l.id}>
								{l.title} ↗
							</Link>
						))}
					</section>
				))}
			<Footer />
		</main>
	);
}
