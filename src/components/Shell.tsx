import { SymbolMark } from "./Identity";
import {
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
	type KeyboardEventHandler,
	type MouseEventHandler,
} from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
	Plus,
	X,
	Command,
	LibraryBig,
	ChartNoAxesColumn,
	CalendarCheck,
	Network,
	ChevronUp,
} from "lucide-react";
import { useDialogMotion } from "./useDialogMotion";
import { SelectionMarker } from "./SelectionMarker";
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
	["/", "Today", CalendarCheck],
	["/library", "Library", LibraryBig],
	["/insights", "Stats", ChartNoAxesColumn],
	["/community", "Friends", Network],
] as const;
const extras = [
	["/profile", "Profile"],
	["/settings", "Settings"],
	["/calendar", "Calendar"],
	["/lists", "My lists"],
	["/badges", "Badges"],
	["/leaderboard", "Leaderboard"],
	["/settings/delete", "Delete account"],
] as const;
const destinations = [...pages, ...extras];
export function Shell({
	accountSeed,
	children,
	log,
	account,
	due,
	date,
}: {
	children: ReactNode;
	log: MouseEventHandler<HTMLButtonElement>;
	accountSeed: string;
	account?: ReactNode;
	due: number;
	date: string;
}) {
	const location = useLocation(),
		navigate = useNavigate();
	const path = location.pathname.replace(/\/+$/, "") || "/";
	const [menu, setMenu] = useState<"Commands" | "Account">(),
		[search, find] = useState("");
	const [intro] = useState(() => {
		try {
			return !!sessionStorage.getItem("ssu-return");
		} catch {
			return false;
		}
	});
	useLayoutEffect(() => {
		try {
			sessionStorage.removeItem("ssu-return");
		} catch {
			/* optional */
		}
	}, []);
	const logButton = useRef<HTMLButtonElement>(null);
	const title = destinations.find(([to]) => to === path)?.[1] ?? "Today";
	useEffect(() => {
		// AuthGate sets the route's base title in its effect. Apply the count
		// after that effect and remove it when leaving the signed-in shell.
		let active = true;
		const update = () => {
			if (!active || !due) return;
			document.title = "(" + due + ") " + document.title;
		};
		queueMicrotask(update);
		return () => {
			active = false;
			document.title = document.title.replace(/^\(\d+\) /, "");
		};
	}, [path, due]);
	useLayoutEffect(() => {
		setMenu(undefined);
		find("");
		if (scrollY || scrollX) window.scrollTo(0, 0);
	}, [path]);
	useLayoutEffect(() => {
		function commands(e: KeyboardEvent) {
			if (
				(e.ctrlKey || e.metaKey) &&
				e.key.toLowerCase() === "k" &&
				!e.repeat
			) {
				if (!menu && document.querySelector("dialog[open]")) return;
				e.preventDefault();
				find("");
				setMenu(menu ? undefined : "Commands");
			}
		}
		window.addEventListener("keydown", commands);
		return () => window.removeEventListener("keydown", commands);
	}, [menu]);
	const options = (menu === "Account" ? extras : destinations).filter(
		([, name]) => name.toLowerCase().includes(search.trim().toLowerCase()),
	);
	return (
		<div className="console-layout" data-page={path}>
			<aside className="rail">
				<div className={"rail-brand" + (intro ? " arriving" : "")}>
					<Logo />
					{intro && (
						<svg aria-hidden="true" viewBox="0 0 40 40">
							<path
								d="M1 23L9 23L16 7L23 33L30 17L39 17"
								fill="none"
								strokeWidth="3"
								stroke="currentColor"
							/>
						</svg>
					)}
				</div>
				<nav aria-label="Main">
					<SelectionMarker selection={path} />
					<button
						ref={logButton}
						className="cut"
						data-log-problem
						onClick={log}
						aria-label="Log a solve"
					>
						<Plus />
						<span>
							Log <span>a solve</span>
						</span>
						<kbd>L</kbd>
					</button>
					{pages.map(([to, name, Icon]) => (
						<Link
							key={to}
							to={to}
							aria-label={name}
							aria-current={path === to ? "page" : undefined}
							onClick={(e) => {
								if (
									e.button ||
									e.metaKey ||
									e.ctrlKey ||
									e.altKey ||
									e.shiftKey
								)
									return;
								e.preventDefault();
								if (to !== path)
									navigate(to === "/community" ? "/community?activity" : to);
							}}
						>
							<Icon />
							{name}
							{to === "/" && due > 0 && <small>{due}</small>}
						</Link>
					))}
				</nav>
				<div className="rail-bottom">
					<button
						className="flat"
						aria-label="Commands"
						onClick={() => {
							find("");
							setMenu("Commands");
						}}
					>
						<Command />
						Commands <kbd>⌘ K</kbd>
					</button>
					<button
						className="flat"
						aria-label="Account"
						onClick={() => {
							find("");
							setMenu("Account");
						}}
					>
						<SymbolMark handle={accountSeed} />
						Account <ChevronUp />
					</button>
				</div>
			</aside>
			<main className="workspace">
				<header className="desk-head">
					<h1>{title}</h1>
					<time>{date}</time>
				</header>
				<div className="desk-page" key={path}>
					{children}
				</div>
			</main>
			{menu && (
				<Modal label={menu} close={() => setMenu(undefined)}>
					<div className="commands">
						<h2>{menu}</h2>
						{menu === "Commands" && (
							<>
								<input
									type="search"
									placeholder="Find a command"
									aria-label="Find a command"
									value={search}
									autoFocus
									onKeyDown={(e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											e.currentTarget.parentElement
												?.querySelector<HTMLElement>("button,a")
												?.click();
										}
									}}
									onChange={(e) => find(e.target.value)}
								/>
								{"log a solve".includes(search.trim().toLowerCase()) && (
									<button
										className="flat"
										onClick={() => {
											setMenu(undefined);
											requestAnimationFrame(() => logButton.current?.click());
										}}
									>
										Log a solve <kbd>L</kbd>
									</button>
								)}
							</>
						)}
						{options.map(([to, name]) => (
							<Link key={to} to={to} onClick={() => setMenu(undefined)}>
								{name}
								{to === "/settings" && <small>Privacy & time zone</small>}
							</Link>
						))}
						{menu === "Account" && <div className="row spread">{account}</div>}
					</div>
				</Modal>
			)}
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
		if (label === "Log problem" && window.matchMedia?.("(pointer: fine)").matches) {
			el.querySelector<HTMLInputElement>("#problem-url")?.focus({ preventScroll: true });
		}
		return () => el.close?.();
	}, [label]);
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
