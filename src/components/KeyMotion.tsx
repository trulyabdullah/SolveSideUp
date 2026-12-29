import { useRef, useEffect, type RefObject } from "react";
import { Decode } from "./Decode";

export function KeyCluster({
	pressed,
	onCode,
}: {
	pressed: boolean;
	onCode: () => void;
}) {
	const root = useRef<HTMLDivElement>(null);
	const codeLabel = pressed ? "Return to your example" : "Enter a problem URL";
	return (
		<div
			className={"key-cluster" + (pressed ? " played" : "")}
			ref={root}
			onPointerMove={(event) => {
				if (
					event.pointerType !== "mouse" ||
					window.matchMedia("(prefers-reduced-motion: reduce)").matches
				)
					return;
				const rect = event.currentTarget.getBoundingClientRect();
				event.currentTarget.style.setProperty(
					"--dx",
					((event.clientX - rect.left) / rect.width - 0.5) * 24 + "px",
				);
				event.currentTarget.style.setProperty(
					"--dy",
					((event.clientY - rect.top) / rect.height - 0.5) * 24 + "px",
				);
			}}
			onPointerLeave={() => {
				root.current?.style.removeProperty("--dx");
				root.current?.style.removeProperty("--dy");
			}}
		>
			<button
				className="code-key"
				type="button"
				title={codeLabel}
				aria-label={codeLabel}
				onClick={onCode}
			>
				<i />
			</button>
			<a
				className="brace-key"
				href="#journal"
				title="Explore the journal"
				aria-label="Explore the journal"
			>
				<i />
			</a>
			<button
				className="enter-key"
				type={pressed ? "button" : "submit"}
				form={pressed ? undefined : "practice-example"}
				title={pressed ? "Show review schedule" : "Run demo"}
				aria-label={pressed ? "Show review schedule" : "Run demo"}
				onClick={
					pressed
						? () => document.getElementById("schedule")?.scrollIntoView()
						: undefined
				}
			>
				<i />
			</button>
		</div>
	);
}

/** Adjacent strands share start/end coordinates to keep the drawing connected. */
export function Signal({ variant = 0 }: { variant?: number }) {
	return (
		<svg
			className="signal"
			aria-hidden="true"
			viewBox="0 0 420 240"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.2"
		>
			{Array.from({ length: 36 }, (_, i) => {
				const angle = (i / 35 - 0.5) * (variant % 2 ? 112 : 78);
				return (
					<rect
						key={i}
						x={88 + i * 2.8}
						y={58 + i * 0.52}
						width={146 - i * 0.52}
						height={132 - i * 0.64}
						rx={22 + variant * 2}
						transform={`rotate(${angle + variant * 8} ${161 + i * 2.6} 124)`}
					/>
				);
			})}
		</svg>
	);
}
const sources = ["LeetCode", "Codeforces", "HackerRank", "CodeChef", "AtCoder"];
export function Platforms() {
	return (
		<div className="platform-line">
			<span className="platform-intro">
				<Decode>Log from</Decode>
			</span>
			{sources.map((name, i) => (
				<span key={name} className={"platform p" + i}>
					{name}
				</span>
			))}
			<span className="platform-more">+ any URL</span>
		</div>
	);
}

// Only the progress rule and the active chapter need to follow scrolling.
export function useChapterScroll(root: RefObject<HTMLDivElement | null>) {
	useEffect(() => {
		const el = root.current;
		if (!el) return;
		const chapters = Array.from(
			el.querySelectorAll<HTMLElement>("section[id]"),
		);
		const anchors = Array.from(
			el.querySelectorAll<HTMLAnchorElement>(".site-head nav a"),
		);
		let frame = 0,
			prev = "";
		const paint = () => {
			frame = 0;
			const edge = el.getBoundingClientRect();
			const progress = Math.min(
				1,
				Math.max(0, -edge.top / Math.max(1, edge.height - window.innerHeight)),
			);
			el.style.setProperty("--read", String(progress));
			let id = "";
			for (const chapter of chapters)
				if (chapter.getBoundingClientRect().top <= 100) id = chapter.id;
			if (id !== prev) {
				prev = id;
				el.dataset.chapter = id;
				for (const a of anchors)
					if (a.hash === "#" + id) a.setAttribute("aria-current", "location");
					else a.removeAttribute("aria-current");
			}
		};
		const update = () => {
			if (!frame) frame = requestAnimationFrame(paint);
		};
		window.addEventListener("scroll", update, { passive: true });
		window.addEventListener("resize", update);
		paint();
		return () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
			cancelAnimationFrame(frame);
		};
	}, [root]);
}
