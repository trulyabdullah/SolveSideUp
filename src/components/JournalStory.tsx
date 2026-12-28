import { useCallback, useState, useRef, type CSSProperties } from "react";
import {
	ArrowLeft,
	ArrowRight,
	Check,
	LockKeyhole,
	Globe2,
} from "lucide-react";
import { badgeGoals } from "../domain/badges";
import { BadgeArt, order } from "./BadgeArt";
import { PrintMark } from "./KeyArt";
import { portion, useScrollMotion } from "./scrollMotion";

const chapters = [
	[
		"Library",
		"Six problems. One place.",
		"Keep links from different sites together. Find a problem by topic, difficulty or a private tag when you need it.",
	],
	[
		"Calendar",
		"A month takes shape.",
		"Every solve and review adds to a day on your calendar. Open a date in your journal to see what you worked on.",
	],
	[
		"Insights",
		"See your week in detail.",
		"Six attempts on Friday, one on Sunday. Compare the last seven days and plan your next session.",
	],
];
const problems = [
	"Two Sum",
	"Binary Search",
	"Valid Parentheses",
	"Merge Intervals",
	"Coin Change",
	"Course Schedule",
];
const activity = [
	2, 0, 1, 3, 4, 1, 2, 0, 0, 4, 3, 1, 2, 5, 0, 2, 4, 1, 2, 5, 0, 3, 2, 4, 1, 3,
	6, 4, 1, 0, 0,
];
const week = activity.slice(22, 29);
const labels = ["Saved problems", "March 2026", "23 – 29 Mar 2026"];

// Each row starts as one problem slip. Its seven pieces split into days,
// then rearrange vertically into a week's activity. No replacement images.
function PracticeTiles({ stage }: { stage: number }) {
	return (
		<div className="practice-print" aria-hidden="true">
			<div className="print-label">
				<span key={stage}>{labels[stage]}</span>
				<PrintMark index={stage === 2 ? 7 : stage ? 6 : 2} />
			</div>
			<div className="tile-field">
				<div className="tile-axis">
					{Array.from("MTWTFSS", (letter, i) => (
						<span key={i}>{letter}</span>
					))}
				</div>
				{Array.from({ length: 42 }, (_, i) => {
					const column = i % 7,
						row = Math.floor(i / 7),
						day = i - 5;
					const attempts = activity[day - 1];
					const count = week[column];
					const style = {
						"--col": column,
						"--row": row,
						"--delay": ((column * 3 + row * 5) % 11) / 55,
						"--activity":
							attempts === undefined
								? "transparent"
								: attempts === 0
									? "#dfe3de"
									: attempts < 2
										? "#b5ecd0"
										: attempts < 4
											? "#7dcaab"
											: "#2a6554",
						"--bar":
							row < count ? (column === 4 ? "#453476" : "#b7a8e6") : "#dfdedf",
					} as CSSProperties;
					return (
						<div key={i} className="practice-tile" style={style}>
							<div className="tile-block">
								{column === 0 && <PrintMark index={[0, 8, 5, 9, 3, 1][row]} />}
								{column === 6 && <Check />}
								<span
									className="month-day"
									style={{ color: attempts >= 4 ? "white" : undefined }}
								>
									{attempts === undefined ? "" : day}
								</span>
								{row === count - 1 && (
									<span
										className="bar-count"
										style={{ color: column === 4 ? "white" : undefined }}
									>
										{count}
									</span>
								)}
							</div>
						</div>
					);
				})}
				<div className="tile-titles">
					{problems.map((name) => (
						<span key={name}>{name}</span>
					))}
				</div>
			</div>
		</div>
	);
}
function track(root: HTMLElement) {
	const scene = root.querySelector<HTMLElement>(".journal-scene")!;
	const height =
		getComputedStyle(scene).position === "sticky"
			? root.clientHeight - scene.offsetHeight
			: 0;
	const start =
		root.getBoundingClientRect().top - parseFloat(getComputedStyle(scene).top);
	return { start, height };
}
export function useThreeChapters() {
	const [stage, setStage] = useState(0);
	const ref = useScrollMotion(
		useCallback((root: HTMLElement) => {
			let last = -1;
			return {
				paint() {
					const { start, height } = track(root);
					if (height <= 0) {
						root.style.removeProperty("--page");
						last = -1;
						return;
					}
					const page = portion(-start / height) * 2;
					if (page === last) return;
					last = page;
					root.style.setProperty("--page", String(page));
					setStage(Math.round(page));
				},
				reset() {
					root.style.removeProperty("--page");
				},
			};
		}, []),
	);
	function jump(i: number, behavior: ScrollBehavior = "smooth") {
		const { start, height } = track(ref.current!);
		if (height > 0) {
			window.scrollBy({ top: start + (height * i) / 2, behavior });
		} else setStage(i);
	}
	return { ref, stage, jump };
}

export function JournalStory() {
	const { ref, stage, jump } = useThreeChapters();
	return (
		<section
			id="journal"
			ref={ref}
			aria-label="Inside the journal"
			className="journal-scroll"
			style={{ "--manual": stage } as CSSProperties}
		>
			<div className="journal-scene">
				<div className="journal-type" key={stage} aria-hidden="true">
					{chapters[stage][0]}
				</div>
				<div className="journal-info">
					<div className="kicker">02 &nbsp; / &nbsp; Inside the journal</div>
					<div className="chapter-picker">
						{chapters.map(([tab], index) => (
							<button
								key={tab}
								aria-pressed={stage === index}
								onClick={() => jump(index)}
							>
								{tab}
							</button>
						))}
					</div>
					<div className="chapter-copy" key={stage}>
						<h2>{chapters[stage][1]}</h2>
						<p>{chapters[stage][2]}</p>
					</div>
				</div>
				<figure>
					<PracticeTiles stage={stage} />
					<figcaption>
						02 &nbsp; / &nbsp; Example journal <span>0{stage + 1} / 03</span>
					</figcaption>
				</figure>
			</div>
		</section>
	);
}

export function SharingDemo() {
	const [shared, setShared] = useState(false);
	return (
		<section
			className="share-story"
			aria-label="List sharing example"
			data-public={shared}
		>
			<div className="share-copy">
				<span className="kicker">03 &nbsp; / &nbsp; Lists & sharing</span>
				<h2>
					Send the list.
					<br />
					Keep tags private.
				</h2>
				<p>
					Group problems into a study list. Share the links with a friend while
					your tags, confidence and review history stay private.
				</p>
				<button onClick={() => setShared(!shared)}>
					{shared ? <LockKeyhole /> : <Globe2 />}
					{shared ? "See private view" : "Preview shared list"}
				</button>
			</div>
			<div className="file-stage" aria-live="polite">
				<div className="paper file-back" aria-hidden="true">
					<PrintMark index={9} />
				</div>
				<div className="paper file-middle" aria-hidden="true">
					<PrintMark index={8} />
				</div>
				<div className="paper file-front">
					<div className="file-label">
						<PrintMark index={5} />
						<span>{shared ? "Shared preview" : "Private example"}</span>
					</div>
					<h3>Interview warm-up</h3>
					{["Two Sum", "Binary Search", "Merge Intervals"].map((name, i) => (
						<div className="file-line" key={name}>
							<span>0{i + 1}</span>
							{name}
							<ArrowRight />
						</div>
					))}
				</div>
				<div aria-hidden={shared} className="file-tab">
					<LockKeyhole /> Private tags
				</div>
			</div>
		</section>
	);
}

const medals = order.map((code) =>
	badgeGoals.find((goal) => goal.code === code)!,
);
export function BadgeWheel() {
	const [active, select] = useState(0);
	const origin = useRef<number | null>(null);
	const current = medals[active];
	function move(steps: number) {
		select((i) => (i + steps + medals.length) % medals.length);
	}
	return (
		<section
			className="milestones"
			aria-label="Badge preview"
			onKeyDown={(e) => {
				if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
					e.preventDefault();
					move(e.key === "ArrowLeft" ? -1 : 1);
				}
			}}
		>
			<div className="kicker">05 &nbsp; / &nbsp; Milestones</div>
			<h2>
				Small wins
				<br />
				add up.
			</h2>
			<p>
				From your first solve to a hundred-day streak. Explore all twelve
				badges.
			</p>
			<div
				className="medal-dial"
				aria-hidden="true"
				onTouchStart={(e) => {
					origin.current = e.touches[0].clientX;
				}}
				onTouchCancel={() => {
					origin.current = null;
				}}
				onTouchEnd={(e) => {
					if (origin.current === null) return;
					const distance = e.changedTouches[0].clientX - origin.current;
					origin.current = null;
					if (Math.abs(distance) > 35) move(distance > 0 ? -1 : 1);
				}}
			>
				<div className="dial-ticks" />
				{medals.map((item, i) => {
					const offset =
						((i - active + medals.length * 1.5) % medals.length) -
						medals.length / 2;
					return Math.abs(offset) > 3 ? null : (
						<div
							key={item.code}
							className="medal-holder"
							data-side={offset !== 0}
							onClick={() => select(i)}
							style={
								{
									"--offset": offset,
									"--depth": Math.abs(offset),
								} as CSSProperties
							}
						>
							<div className="medal">
								<BadgeArt code={item.code} />
							</div>
						</div>
					);
				})}
			</div>
			<div className="dial-picker">
				<button aria-label="Previous badge" onClick={() => move(-1)}>
					<ArrowLeft />
				</button>
				<span>
					{String(active + 1).padStart(2, "0")} / {medals.length}
				</span>
				<button aria-label="Advance one badge" onClick={() => move(1)}>
					<ArrowRight />
				</button>
			</div>
			<div aria-live="polite" aria-atomic="true">
				<div className="medal-label" key={current.code}>
					<h3>{current.label}</h3>
					<p>{current.detail}</p>
				</div>
			</div>
		</section>
	);
}
