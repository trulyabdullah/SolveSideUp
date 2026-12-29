import { Decode } from "./Decode";
import {
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
	type KeyboardEventHandler,
	type MouseEventHandler,
} from "react";
import { NavLink, Link, useLocation } from "react-router";
import { Plus, X, PanelLeftClose, PanelLeftOpen, Hash } from "lucide-react";
import { NavigationIcon } from "./NavigationIcon";
import { SelectionMarker } from "./SelectionMarker";
import { RouteMotion } from "./RouteMotion";
import { useDialogMotion } from "./useDialogMotion";
import "./journal.css";

export function Logo() {
	return (
		<Link className="brand" to="/" aria-label="SolveSideUp">
			<img src="/favicon.svg" alt="" width="37" height="37" />
			<span>SolveSideUp</span>
		</Link>
	);
}
const pages = [
	["/", "Today", "Practice"],
	["/library", "Library"],
	["/calendar", "Calendar"],
	["/insights", "Insights"],
	["/badges", "Badges"],
	["/lists", "My lists", "Sharing"],
	["/community", "Community"],
	["/leaderboard", "Leaderboard"],
	["/profile", "Profile", "Account"],
	["/settings", "Settings"],
] as const;
const shortcuts = ["/", "/library", "log", "/insights", "/profile"] as const;

function QuickAccess({ log }: { log: MouseEventHandler<HTMLButtonElement> }) {
	return (
		<nav aria-label="Shortcuts" className="quick-access">
			{shortcuts.map((to) => {
				if (to === "log")
					return (
						<button
							data-log-problem
							key={to}
							onClick={log}
							aria-label="Log problem"
						>
							<Plus aria-hidden="true" />
							Log
						</button>
					);
				const label = pages.find(([path]) => path === to)![1];
				return (
					<NavLink key={to} to={to} end>
						<NavigationIcon path={to} />
						{label}
					</NavLink>
				);
			})}
		</nav>
	);
}
export function Shell({
	tags,
	onTag,
	children,
	log,
	account,
	due,
	date,
}: {
	children: ReactNode;
	tags: string[];
	onTag: (tag: string) => void;
	log: MouseEventHandler<HTMLButtonElement>;
	account?: ReactNode;
	due: number;
	date: string;
}) {
	const [collapsed, setCollapsed] = useState(false);
	const [tagQuery, searchTags] = useState<string | null>(null);
	const matches =
		tagQuery === null
			? []
			: tags.filter((tag) => tag.includes(tagQuery.trim().toLowerCase()));
	const [open, setOpen] = useState(false);
	const [phone, setPhone] = useState(false);
	const toggle = useRef<HTMLButtonElement>(null);
	const location = useLocation();
	const path = location.pathname.replace(/\/+$/, "") || "/";
	const index = pages.findIndex(([to]) => to === path);
	const title = pages[index]?.[1] ?? "Practice";
	const section = pages
		.slice(0, index + 1)
		.reverse()
		.find((page) => page.length === 3)?.[2];
	useLayoutEffect(() => {
		const query = window.matchMedia?.("(max-width: 740px)");
		if (!query) return;
		const moveControls = () => setPhone(query.matches);
		moveControls();
		query.addEventListener("change", moveControls);
		return () => query.removeEventListener("change", moveControls);
	}, []);
	useLayoutEffect(() => {
		setOpen(false);
	}, [location.key]);
	useLayoutEffect(() => {
		if (!open) return;
		const desktop = window.matchMedia("(min-width: 941px)");
		const closeMenu = () => setOpen(false);
		desktop.addEventListener("change", closeMenu);
		return () => desktop.removeEventListener("change", closeMenu);
	}, [open]);
	return (
		<div
			data-page={path}
			className={"app-frame" + (collapsed ? " collapsed" : "")}
			onKeyDown={(e) => {
				if (e.key === "Escape" && open && tagQuery === null) {
					setOpen(false);
					toggle.current?.focus();
				}
			}}
		>
			<aside className={open ? "side open" : "side"}>
				<div className="row spread mast">
					<Logo />
					<button
						className="icon fold"
						aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
						aria-expanded={!collapsed}
						onClick={() => setCollapsed(!collapsed)}
					>
						{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
					</button>
					<button
						className="mobile icon"
						ref={toggle}
						aria-controls="navigation-panel"
						aria-label="Toggle menu"
						aria-expanded={open}
						onClick={() => setOpen(!open)}
					>
						<span className="menu-symbol" aria-hidden="true" />
					</button>
				</div>
				<div className="side-content" id="navigation-panel">
					<nav aria-label="Main">
						{pages.map(([to, label, group]) => (
							<div key={to} className={group ? "nav-start" : undefined}>
								{group && (
									<span aria-hidden="true" className="nav-caption">
										{group}
									</span>
								)}
								<NavLink
									title={label}
									aria-label={label}
									to={to}
									end
									className={({ isActive }) =>
										isActive ? "nav-link active" : "nav-link"
									}
									onClick={() => setOpen(false)}
								>
									<NavigationIcon path={to} />
									<span>{label}</span>
									{to === "/" && due > 0 && <b key={due}>{due}</b>}
								</NavLink>
								{to === "/library" && (
									<button
										className="nav-link tag-shortcut"
										title="Search by tag"
										aria-label="Search by tag"
										onClick={() => searchTags("")}
									>
										<Hash />
										<span>Search by tag</span>
									</button>
								)}
							</div>
						))}
						<SelectionMarker selection={location.pathname} />
					</nav>
					<div className="account">{account}</div>
				</div>
			</aside>
			{tagQuery !== null && (
				<Modal label="Search by tag" close={() => searchTags(null)}>
					<div className="stack">
						<h2>Search by tag</h2>
						<input
							type="search"
							aria-label="Find a private tag"
							placeholder="Type a tag"
							autoFocus
							value={tagQuery}
							onChange={(event) => searchTags(event.target.value)}
						/>
						<div className="tag-results">
							{matches.length ? (
								matches.map((tag) => (
									<button
										className="subtle"
										key={tag}
										onClick={() => {
											searchTags(null);
											setOpen(false);
											onTag(tag);
										}}
									>
										#{tag}
									</button>
								))
							) : (
								<p>
									{tags.length
										? "No matching tags."
										: "Add private tags when logging or managing a problem."}
								</p>
							)}
						</div>
					</div>
				</Modal>
			)}
			<main className="workspace" inert={open}>
				<div className="page-title row spread" key={path}>
					<div className="page-heading">
						{path === "/" ? (
							<span className="date-caption">
								<span className="today-marker" aria-hidden="true" />
								{date}
							</span>
						) : (
							<span className="date-caption" aria-hidden="true">
								<span className="index-tick" />
								{section} / {String(index + 1).padStart(2, "0")}
							</span>
						)}
						<h1>
							<Decode quiet>{title}</Decode>
							<span className="title-stop" aria-hidden="true" />
						</h1>
					</div>
					{!phone && (
						<button data-log-problem onClick={log}>
							<Plus />
							Log problem<kbd aria-hidden="true">N</kbd>
						</button>
					)}
				</div>
				{children}
				<RouteMotion path={path} />
			</main>
			{phone && !open && <QuickAccess log={log} />}
		</div>
	);
}
export function Modal({
	children,
	close,
	trigger,
	busy,
	label,
	onKeyDown,
}: {
	children: ReactNode | ((dismiss: (finish: () => void) => void) => ReactNode);
	close: () => void;
	trigger?: HTMLButtonElement;
	busy?: boolean;
	label: string;
	onKeyDown?: KeyboardEventHandler<HTMLDialogElement>;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	// Close while the dialog is still mounted so the browser can return keyboard focus.
	useLayoutEffect(() => {
		const el = ref.current!;
		if (el.showModal) el.showModal();
		else el.setAttribute("open", "");
		return () => el.close?.();
	}, []);
	const dismiss = useDialogMotion(ref, trigger);
	const requestClose = () => {
		if (!busy) dismiss(close);
	};
	return (
		<dialog
			className={trigger ? "practice-dialog" : undefined}
			aria-label={label}
			onKeyDown={onKeyDown}
			ref={ref}
			onCancel={(e) => {
				e.preventDefault();
				requestClose();
			}}
			onClick={(e) => {
				if (e.target === ref.current) requestClose();
			}}
		>
			{trigger?.hasAttribute("data-log-problem") && (
				<Plus className="dialog-plus" aria-hidden="true" />
			)}
			<div className="dialog-body">
				<button
					className="icon close"
					aria-label="Close"
					disabled={busy}
					onClick={requestClose}
				>
					<X />
				</button>
				{typeof children === "function" ? children(dismiss) : children}
			</div>
		</dialog>
	);
}
