import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, Link, useLocation } from "react-router";
import {
	LayoutDashboard,
	LibraryBig,
	CalendarDays,
	ChartNoAxesColumn,
	Medal,
	ListOrdered,
	Compass,
	Trophy,
	Settings2,
	Plus,
	Menu,
	X,
} from "lucide-react";

export function Logo() {
	return (
		<Link className="brand" to="/">
			<svg viewBox="0 0 42 40" width="40" height="40" aria-hidden="true">
				<path
					fill="currentColor"
					d="M0 21 10 11l3 3-7 7 7 7-3 3zM42 21 32 11l-3 3 7 7-7 7 3 3z"
				/>
				<path
					d="M11 22a10 10 0 0 1 20 0zM20 2h3v6h-3zM9 7l2-2 4 5-2 2zM34 7l-2-2-4 5 2 2z"
					fill="#ef9b32"
				/>
				<path d="M13 25h16v3H13zM17 31h8v3h-8z" fill="currentColor" />
			</svg>
			SolveSideUp
		</Link>
	);
}
const pages = [
	["/", "Today", LayoutDashboard, "Practice"],
	["/library", "Library", LibraryBig],
	["/calendar", "Calendar", CalendarDays],
	["/insights", "Insights", ChartNoAxesColumn],
	["/badges", "Badges", Medal],
	["/lists", "My lists", ListOrdered, "Share & explore"],
	["/community", "Community", Compass],
	["/leaderboard", "Leaderboard", Trophy],
	["/settings", "Settings", Settings2, "Account"],
] as const;
export function Shell({
	children,
	log,
	account,
	due,
}: {
	children: ReactNode;
	log: () => void;
	account?: ReactNode;
	due: number;
}) {
	const [open, setOpen] = useState(false);
	const location = useLocation();
	return (
		<div className="app-frame">
			<aside className={open ? "side open" : "side"}>
				<div className="row spread">
					<Logo />
					<button
						className="mobile icon"
						aria-label="Toggle menu"
						aria-expanded={open}
						onClick={() => setOpen(!open)}
					>
						{open ? <X /> : <Menu />}
					</button>
				</div>
				<nav aria-label="Main">
					{pages.map(([to, label, Icon, group]) => (
						<div key={to}>
							{group && (
								<small className="eyebrow">{group}</small>
							)}
							<NavLink
								to={to}
								end
								className={({ isActive }) =>
									isActive ? "nav-link active" : "nav-link"
								}
								onClick={() => setOpen(false)}
							>
								<Icon />
								{label}
								{to === "/" && due > 0 && <b>{due}</b>}
							</NavLink>
						</div>
					))}
				</nav>
				<div className="account">{account}</div>
			</aside>
			<main className="workspace">
				<div className="page-title row spread">
					<h1>
						{pages.find(
							([path]) =>
								path ===
								(location.pathname.replace(/\/+$/, "") || "/"),
						)?.[1] ?? "Practice"}
					</h1>
					<button onClick={log}>
						<Plus />
						Log problem
					</button>
				</div>
				{children}
			</main>
		</div>
	);
}
export function Modal({
	children,
	close,
	label,
}: {
	children: ReactNode;
	close: () => void;
	label: string;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	// Close while the dialog is still mounted so the browser can return keyboard focus.
	useLayoutEffect(() => {
		const el = ref.current!;
		if (el.showModal) el.showModal();
		else el.setAttribute("open", "");
		return () => el.close?.();
	}, []);
	return (
		<dialog
			aria-label={label}
			ref={ref}
			onCancel={(e) => {
				e.preventDefault();
				close();
			}}
			onClick={(e) => {
				if (e.target === ref.current) close();
			}}
		>
			<div className="dialog-body">
				<button
					className="icon close"
					aria-label="Close"
					onClick={close}
				>
					<X />
				</button>
				{children}
			</div>
		</dialog>
	);
}
