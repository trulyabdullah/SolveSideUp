import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, Link, useLocation } from "react-router";
import { Plus, Menu, X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NavigationIcon } from "./NavigationIcon";

export function Logo() {
	return (
		<Link className="brand" to="/" aria-label="SolveSideUp">
			<img src="/favicon.svg" alt="" width="37" height="37" />
			<span>SolveSideUp</span>
		</Link>
	);
}
const pages = [
	["/", "Today"],
	["/library", "Library"],
	["/calendar", "Calendar"],
	["/insights", "Insights"],
	["/badges", "Badges"],
	["/lists", "My lists", true],
	["/community", "Community"],
	["/leaderboard", "Leaderboard"],
	["/profile", "Profile", true],
	["/settings", "Settings"],
] as const;
export function Shell({
	children,
	log,
	account,
	due,
	date,
}: {
	children: ReactNode;
	log: () => void;
	account?: ReactNode;
	due: number;
	date: string;
}) {
	const [collapsed, setCollapsed] = useState(false);
	const [open, setOpen] = useState(false);
	const location = useLocation();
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
			className={"app-frame" + (collapsed ? " collapsed" : "")}
			onKeyDown={(e) => {
				if (e.key === "Escape") setOpen(false);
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
						aria-label="Toggle menu"
						aria-expanded={open}
						onClick={() => setOpen(!open)}
					>
						{open ? <X /> : <Menu />}
					</button>
				</div>
				<nav aria-label="Main">
					{pages.map(([to, label, group]) => (
						<div key={to} className={group ? "nav-start" : undefined}>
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
								{to === "/" && due > 0 && <b>{due}</b>}
							</NavLink>
						</div>
					))}
				</nav>
				<div className="account">{account}</div>
			</aside>
			<main className="workspace">
				<div className="page-title row spread">
					<div className="row page-heading">
						<h1>
							{pages.find(
								([path]) =>
									path === (location.pathname.replace(/\/+$/, "") || "/"),
							)?.[1] ?? "Practice"}
						</h1>
						{location.pathname === "/" && (
							<span className="date-caption">{date}</span>
						)}
					</div>
					<button onClick={log}>
						<Plus />
						Log problem<kbd aria-hidden="true">N</kbd>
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
				<button className="icon close" aria-label="Close" onClick={close}>
					<X />
				</button>
				{children}
			</div>
		</dialog>
	);
}
