import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { lessMotion } from "./Heat";
import { useAction, useRemote, usePagedRemote } from "./remote";
import { SelectionMarker, TabPanel, TabRows } from "./SelectionMarker";
import { PublicBadge } from "./Badges";
import { Link, useLocation, useSearchParams } from "react-router";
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
	deleteList,
	edit,
	type Profile,
	type Collection,
	myNetwork,
	type NetworkTab,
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
	const { data, state, refresh } = useRemote(
		() => getProfile(owner),
		"profile:" + owner,
	);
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
				Lists, first solves and rankings have separate controls. Making your
				profile private leaves those choices in place.{" "}
				<Link to="/consent" target="_blank" rel="noopener">
					Review sharing options ↗
				</Link>
			</p>
			<Identity
				name={p.display_name}
				handle={p.handle}
				onHandle={(handle) => setDraft({ ...p, handle })}
				onName={(display_name) => setDraft({ ...p, display_name })}
				validation={validation}
			/>
			<details className="links-settings">
				<summary>Profile links · {p.links.filter(Boolean).length} of 3</summary>
				<p>Shown on your public profile.</p>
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
			</details>
			{(
				[
					[
						"Profile visibility",
						[
							[
								"discoverable",
								"Make profile public",
								"List your profile in Discover. Visitors see your name, links and selected badges.",
							],
							[
								"share_stats",
								"Show solves and streak",
								"On your public profile.",
							],
							[
								"share_calendar",
								"Show activity calendar",
								"Daily attempt counts only.",
							],
							[
								"share_network",
								"Show follower counts",
								"Totals only. Your lists of connections stay private.",
							],
						],
					],
					[
						"Community",
						[
							[
								"activity",
								"Share first solves",
								"Followers can see past and future first solves for unarchived problems.",
							],
							[
								"ranked",
								"Join the leaderboard",
								"Show your username, solves and points for current and past weeks.",
							],
						],
					],
				] as const
			).map(([title, items]) => (
				<fieldset key={title} className="visibility">
					<legend>{title}</legend>
					{items.map(([key, label, help]) => (
						<label key={key} className="switch-row">
							<span>
								{label}
								<small>{help}</small>
							</span>
							<input
								aria-label={label}
								type="checkbox"
								checked={!!p[key]}
								onChange={(e) => setDraft({ ...p, [key]: e.target.checked })}
							/>
						</label>
					))}
				</fieldset>
			))}
			{msg}
			<button disabled={busy || !validation.ready}>
				{busy ? "Saving…" : "Save profile"}
			</button>
		</form>
	);
}
export function PageButtons({
	start,
	update,
	count,
	hasNext = count === 20,
}: {
	start: number;
	update: (n: number) => void;
	count: number;
	hasNext?: boolean;
}) {
	return start || hasNext ? (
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
				disabled={!hasNext}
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
	refresh: (message: string) => void;
}) {
	const { busy, msg, run } = useAction();
	const [pending, setPending] = useState<boolean>();
	const following = pending ?? person.following;
	if (!following && person.discoverable === false) return null;
	return (
		<div>
			{msg}
			<button
				className={following ? "subtle" : ""}
				disabled={busy}
				onClick={() =>
					run(async () => {
						await edit(owner, following ? "unfollow" : "follow", {
							handle: person.handle,
						});
						setPending(!following);
						refresh(
							(following ? "Unfollowed @" : "Following @") + person.handle,
						);
					})
				}
			>
				{busy ? "Saving…" : following ? "Unfollow" : "Follow"}
			</button>
		</div>
	);
}
// Only carry geometry across a direct profile click. Never persist it in
// history or reuse it on reload, a modified click or a slow response.
let origin: { handle: string; x: number; y: number; time: number } | undefined;
function ProfileLink({ handle, children }: { handle: string; children: ReactNode }) {
	return (
		<Link to={"/u/" + handle} onClick={(event) => {
			if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || lessMotion()) return;
			const link = event.currentTarget;
			const source = link.querySelector("small:not(:empty)") ?? link.querySelector("b") ?? link;
			const { x, y } = source.getBoundingClientRect();
			origin = { handle, x, y, time: performance.now() };
		}}>
			{children}
		</Link>
	);
}

function PublicHandle({ handle }: { handle: string }) {
	const ref = useRef<HTMLParagraphElement>(null);
	useLayoutEffect(() => {
		const start = origin;
		origin = undefined;
		const node = ref.current!;
		if (!start || start.handle !== handle || lessMotion() ||
			performance.now() - start.time > 1500 || !node.animate) return;
		const end = node.getBoundingClientRect();
		const move = node.animate(
			[
				{ transform: "translate(" + (start.x - end.x) + "px," + (start.y - end.y) + "px)", opacity: 0.45 },
				{ transform: "none", opacity: 1 },
			],
			{ duration: 280, easing: getComputedStyle(node).getPropertyValue("--settle").trim() || "ease-out" },
		);
		return () => move.cancel();
	}, [handle]);
	return <p ref={ref}>@{handle}</p>;
}

function PersonRow({
	owner,
	person,
	refresh,
}: {
	owner: string;
	person: Person;
	refresh: (message: string) => void;
}) {
	const label = (
		<>
			<SymbolMark handle={person.handle} />
			<span>
				<b>{person.name || "@" + person.handle}</b>
				<small>
					{person.name
						? "@" + person.handle
						: person.discoverable === false
							? "Private profile"
							: ""}
				</small>
			</span>
		</>
	);
	return (
		<div className="person-row">
			{person.discoverable === false ? (
				<div>{label}</div>
			) : (
				<ProfileLink handle={person.handle}>{label}</ProfileLink>
			)}
			<Follow
				key={String(person.following)}
				owner={owner}
				person={person}
				refresh={refresh}
			/>
		</div>
	);
}
export function Connections({
	owner,
	personal = false,
}: {
	owner: string;
	personal?: boolean;
}) {
	const [tab, select] = useState<NetworkTab>("following");
	const [offset, setOffset] = useState(0);
	const { state, data, refresh, lastData, paging, shownStart } = usePagedRemote(
		() => myNetwork(tab, offset),
		["network", owner, tab],
		offset,
	);
	const [notice, setNotice] = useState("");
	return (
		<section aria-label="Connections" className="stack connections">
			{personal && (
				<div className="segmented">
					<SelectionMarker selection={tab} />
					{(["following", "followers"] as const).map((t) => (
						<button
							key={t}
							aria-pressed={t === tab}
							onClick={() => {
								select(t);
								setOffset(0);
								setNotice("");
							}}
						>
							{t === "following" ? "Following" : "Followers"} {lastData?.[t]}
						</button>
					))}
				</div>
			)}
			<TabPanel index={tab === "following" ? 0 : 1}>
				{state ?? (
					<TabRows key={tab + shownStart} paging={paging}>
						{notice && (
							<small className="success" role="status">
								{notice}
							</small>
						)}
						{data && (
							<div>
								{data.people.map((p) => (
									<PersonRow
										key={p.handle}
										owner={owner}
										person={p}
										refresh={(msg) => {
											setNotice(msg);
											if (
												data.people.length === 1 &&
												offset > 0 &&
												tab === "following"
											)
												setOffset(offset - 20);
											else refresh();
										}}
									/>
								))}
								{!data.people.length && !shownStart && (
									<div className="network-empty">
										<p>
											{tab === "following"
												? "You’re not following anyone yet."
												: "No followers yet."}
										</p>
										<Link to="/community?discover">Discover profiles →</Link>
									</div>
								)}
								<PageButtons
									start={shownStart}
									update={setOffset}
									count={data.people.length}
									hasNext={data[tab] > shownStart + 20}
								/>
							</div>
						)}
					</TabRows>
				)}
			</TabPanel>
			<small>People you follow can see your username.</small>
		</section>
	);
}
const communityTabs = ["Following", "Activity", "Discover"];
export function Community({ owner }: { owner: string }) {
	const [searchParams, setParams] = useSearchParams();
	const tab = searchParams.has("discover")
		? "Discover"
		: searchParams.has("activity")
			? "Activity"
			: "Following";
	const setTab = (label: string) =>
		setParams(label === "Following" ? {} : { [label.toLowerCase()]: "" }, {
			replace: true,
		});
	return (
		<section className="panel stack">
			<div className="segmented community-tabs">
				<SelectionMarker selection={tab} />
				{communityTabs.map((label) => (
					<button
						key={label}
						aria-pressed={tab === label}
						onClick={() => setTab(label)}
					>
						{label}
					</button>
				))}
			</div>
			<TabPanel index={communityTabs.indexOf(tab)}>
				{tab === "Following" ? (
					<Connections owner={owner} />
				) : (
					<CommunityResults key={tab} owner={owner} feed={tab === "Activity"} />
				)}
			</TabPanel>
		</section>
	);
}
function CommunityResults({ owner, feed }: { owner: string; feed: boolean }) {
	const [query, search] = useState("");
	const [term, setTerm] = useState("");
	useEffect(() => {
		const next = query.trim().replace(/^@/, "");
		if (next === term) return;
		const timer = window.setTimeout(() => {
			setTerm(next);
			update(0);
		}, 220);
		return () => clearTimeout(timer);
	}, [query, term]);
	const [start, update] = useState(0);
	const [notice, setNotice] = useState("");
	const { state, data, refresh, paging, shownStart } = usePagedRemote(
		() =>
			community<(Person | Activity)[]>(
				feed ? "feed" : "discover",
				feed ? "" : term,
				start,
			),
		["community", owner, feed, term],
		start,
	);
	return (
		<div className="stack">
			<div className="row spread">
				{feed ? <h2>Shared activity</h2> : <h2>Find a public profile</h2>}
				<button className="icon" aria-label="Refresh" onClick={refresh}>
					<RefreshCw />
				</button>
			</div>
			{!feed && (
				<>
					<input
						type="search"
						aria-label="Find a public profile"
						value={query}
						placeholder="Search usernames"
						onChange={(e) => {
							search(e.target.value);
							setNotice("");
						}}
					/>
					<small>People you follow can see your username.</small>
				</>
			)}
			{state ?? (
				<TabRows key={shownStart} paging={paging}>
					{notice && (
						<small role="status" className="success">
							{notice}
						</small>
					)}
					{data?.length === 0 && (
						<p className="empty">
							{feed
								? "No shared activity yet. Solves and published lists appear here."
								: "No profiles found."}
							{feed && (
								<Link className="flat" to="/community?discover">
									Discover profiles →
								</Link>
							)}
						</p>
					)}
					<div>
						{data?.map((r, i) =>
							"following" in r ? (
								<PersonRow
									key={r.handle}
									owner={owner}
									person={r}
									refresh={(msg) => {
										setNotice(msg);
										refresh();
									}}
								/>
							) : (
								<div className="stat" key={i}>
									<b>@{r.handle}</b>{" "}
									{r.list_id ? (
										<>
											published <Link to={"/list/" + r.list_id}>{r.title}</Link>
										</>
									) : (
										<>solved {r.title}</>
									)}
									<p>{formatInstant(r.happened)}</p>
								</div>
							),
						)}
					</div>
					<PageButtons start={shownStart} update={update} count={data?.length ?? 0} />
				</TabRows>
			)}
		</div>
	);
}
export function Board() {
	const current = monday(new Date().toISOString().slice(0, 10));
	const [selected, setWeek] = useState<string | null>(null);
	const week = selected ?? current;
	const [following, show] = useState(false);
	const [start, update] = useState(0);
	const { data, state, paging, shownStart } = usePagedRemote(
		() => community<Score[]>(following ? "comparison" : "weekly", week, start),
		["scores", week, following],
		start,
	);
	const move = (offset: number) => {
		const day = shiftDay(week, offset);
		setWeek(day >= current ? null : day);
		update(0);
	};
	return (
		<section aria-label="Weekly leaderboard" className="panel stack weekly">
			<h2>Weekly leaderboard</h2>
			<div className="row spread">
				<div className="segmented">
					<SelectionMarker selection={following} />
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
			<TabPanel index={following ? 1 : 0}>
				{state ?? (
					<TabRows key={[week, following, shownStart].join(":")} paging={paging}>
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
											data-rank={row.rank}
											style={{ viewTransitionName: "rank-" + row.handle }}
											className={row.mine ? "mine" : ""}
										>
											<td>#{row.rank}</td>
											<td>
												{row.discoverable ? (
													<ProfileLink handle={row.handle}>@{row.handle}</ProfileLink>
												) : (
													"@" + row.handle
												)}{" "}
												{row.mine && <em>You</em>}
											</td>
											<td>{row.solved}</td>
											<td>
												<b>{row.points}</b>
												<span
													className="race"
													aria-hidden="true"
													style={{
														transform:
															"scaleX(" +
															row.points / Math.max(1, data[0].points) +
															")",
													}}
												/>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
						{data &&
							!shownStart &&
							(!data.length || (following && !data.some((row) => !row.mine))) && (
								<div className="empty">
									<h3>
										{following
											? "No shared scores from people you follow."
											: "No shared scores yet."}
									</h3>
									<Link to={following ? "/community?discover" : "/settings"}>
										{following ? "Discover developers" : "Join in Settings"} →
									</Link>
								</div>
							)}
						<PageButtons start={shownStart} update={update} count={data?.length ?? 0} />
					</TabRows>
				)}
			</TabPanel>
			<details>
				<summary>How scoring works</summary>
				<p>
					First solves only, self-reported. Easy 1 · Medium 2 · Hard 3 · Other
					1.
				</p>
				<p>
					We count local practice days from Monday to Sunday. The new week opens
					Monday at midnight UTC.
				</p>
				<p>
					Following compares you with people you follow who share scores.{" "}
					<Link to="/settings">Manage participation</Link>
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
	const { state, data, setData, refresh } = useRemote(
		() => community<Collection[]>("own_lists"),
		"lists:" + owner,
	);
	const [draft, setDraft] = useState<Collection | null>(null);
	const [opened, setOpened] = useState<Collection | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [selected, select] = useState("");
	const { busy, msg, run } = useAction();
	const included = new Set(draft?.items.map((item) => item.id));
	const remaining = draft
		? entries.filter((e) => !e.archived && !included.has(e.id))
		: [];
	const byId = new Map(
		(draft || opened ? entries : []).map((entry) => [entry.id, entry]),
	);
	function move(i: number, j: number) {
		if (!draft) return;
		const items = draft.items.slice();
		[items[i], items[j]] = [items[j], items[i]];
		setDraft({ ...draft, items });
	}
	function open(list: Collection) {
		setOpened(null);
		select("");
		setDraft(list);
	}
	return (
		<section className="panel stack problem-lists">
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
				Organize problems without duplicating review schedules. Lists start
				private.
			</p>
			{state}
			{data?.map((l) => (
				<div className="row spread stat list-row" key={l.id}>
					<span
						className={l.published ? "list-folder published" : "list-folder"}
						aria-hidden="true"
					/>
					<div>
						<h3>
							<button
								className="list-title"
								aria-label={"Open " + l.title}
								onClick={() => {
									setOpened(l);
									setDeleting(false);
								}}
							>
								{l.title}
								<ChevronRight />
							</button>
						</h3>
						<p>
							{l.items.length} {l.items.length === 1 ? "problem" : "problems"} ·{" "}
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
						<button
							className="flat"
							onClick={() => {
								setOpened(l);
								setDeleting(true);
							}}
						>
							Delete
						</button>
					</div>
				</div>
			))}
			{opened && (
				<Modal
					label={deleting ? "Delete list" : "My list"}
					busy={busy}
					close={() => setOpened(null)}
				>
					<div className="stack">
						<h2>{opened.title}</h2>
						{deleting ? (
							<>
								<p>
									Delete this list permanently? Its links will stop working.
									Your library and solve history stay intact.
								</p>
								<div className="row">
									<button
										disabled={busy}
										className="subtle"
										onClick={() => setOpened(null)}
									>
										Cancel
									</button>
									<button
										disabled={busy}
										onClick={() =>
											void run(async () => {
												await deleteList(owner, opened.id!);
												setData((data ?? []).filter((l) => l.id !== opened.id));
												setOpened(null);
											})
										}
									>
										Delete list
									</button>
								</div>
							</>
						) : (
							<>
								<small>
									{opened.published ? "Published" : "Private"} ·{" "}
									{opened.items.length} problems
								</small>
								{opened.description && <p>{opened.description}</p>}
								{opened.items.map((item, index) => {
									const entry = byId.get(item.id);
									return (
										<div className="row spread stat" key={item.id}>
											<a
												href={entry?.url}
												target="_blank"
												rel="noopener noreferrer"
											>
												{index + 1}. {item.title} ↗
											</a>
											<small>
												{entry?.status === "solved" ? "Solved" : "To solve"}
											</small>
										</div>
									);
								})}
								{!opened.items.length && (
									<p>Edit this list to add problems from your library.</p>
								)}
								<div className="row">
									<button onClick={() => open(opened)}>Edit list</button>
									<button className="subtle" onClick={() => setDeleting(true)}>
										Delete
									</button>
								</div>
							</>
						)}
						{msg}
					</div>
				</Modal>
			)}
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
								const id = await edit(owner, "save_list", draft);
								setDraft(null);
								if (id)
									setData([
										{ ...draft, title: draft.title.trim(), id },
										...(data ?? []).filter((l) => l.id !== id),
									]);
								else refresh();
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
							<select value={selected} onChange={(e) => select(e.target.value)}>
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
								const entry = remaining.find((e) => e.id === selected)!;
								setDraft({
									...draft,
									items: [...draft.items, { id: entry.id, title: entry.title }],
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
											disabled={i === draft.items.length - 1}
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
													items: draft.items.filter((x) => x.id !== item.id),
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
																title: e.target.value,
															}
														: x,
												),
											})
										}
									/>
								</label>
								<small>{byId.get(item.id)?.url}</small>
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
								This also appears in followers’ feeds and on your profile if
								public. Visitors can see your username, list details, public
								titles and complete problem URLs. Check links for private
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
	const [notice, setNotice] = useState("");
	return (
		<main className="public-page stack">
			<div className="row spread">
				<Logo />
				<Link className="subtle button" to={owner ? "/" : "/#sign-in"}>
					{owner ? "Back to Today" : "Sign in"}
				</Link>
			</div>
			{state ??
				(!data ? (
					<h1>Page unavailable</h1>
				) : "items" in data ? (
					<section className="panel stack">
						<span className="eyebrow">Problem list · @{data.handle}</span>
						<h1>{data.title}</h1>
						<p>{data.description}</p>
						{data.items?.map((entry, i) => (
							<div key={i} className="row spread stat">
								<a href={entry.url} rel="noopener noreferrer" target="_blank">
									{i + 1}. {entry.title} <ArrowUpRight size={16} />
								</a>
								<small>{getProblemMetadata(entry.url).platform}</small>
							</div>
						))}
					</section>
				) : (
					<section className="panel stack">
						<div className="profile-hero">
							<div className="row spread">
								<div className="row id-line">
									<SymbolMark handle={data.handle} />
									<div>
										<h1>{data.name || data.handle}</h1>
										<PublicHandle handle={data.handle} />
									</div>
								</div>
								<div className="row">
									<button
										className="subtle"
										onClick={async () => {
											try {
												await navigator.clipboard.writeText(location.href);
												setCopy("Link copied");
											} catch {
												setCopy("Copy the address above");
											}
										}}
									>
										<Copy />
										{copy}
									</button>
									{owner && !data.mine && (
										<Follow
											owner={owner}
											key={String(data.following)}
											person={data}
											refresh={(msg) => {
												setNotice(msg);
												refresh();
											}}
										/>
									)}
								</div>
							</div>
						</div>
						{owner && !data.mine && (
							<>
								<small>People you follow can see your username.</small>
								{notice && (
									<small role="status" className="success">
										{notice}
									</small>
								)}
							</>
						)}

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
							<ActivityMap days={data.activity_days} today={data.today} />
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
							<a key={i} href={link} target="_blank" rel="noopener noreferrer">
								{link}
							</a>
						))}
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
