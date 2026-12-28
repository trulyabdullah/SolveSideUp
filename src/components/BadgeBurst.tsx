import { useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { badgeGoals } from "../domain/badges";
import { BadgeArt } from "./BadgeArt";

export function BadgeBurst({
	codes,
	done,
}: {
	codes: string[];
	done: () => void;
}) {
	const goals = badgeGoals.filter((goal) => codes.includes(goal.code));
	useEffect(() => {
		const timer = window.setTimeout(done, 4000);
		return () => window.clearTimeout(timer);
	}, [done, codes]);
	if (!goals.length) return null;
	// A native modal is in the browser's top layer. Put the burst inside it
	// while the log form stays open for a second problem.
	return createPortal(
		<div key={codes.join("-")} className="badge-burst" role="status">
			{Array.from({ length: 32 }, (_, i) => {
				const angle = (i / 32) * Math.PI * 2;
				const distance = 70 + ((i * 31) % 96);
				return (
					<i
						key={i}
						aria-hidden="true"
						style={
							{
								"--dx": Math.round(Math.sin(angle) * distance) + "px",
								"--dy": Math.round(Math.cos(angle) * distance * 0.72) + "px",
								"--turn": (i % 2 ? -1 : 1) * (200 + i * 8) + "deg",
								animationDelay: (i % 5) * 25 + "ms",
							} as CSSProperties
						}
					/>
				);
			})}
			<BadgeArt code={goals[0].code} />
			<div>
				<small>
					{goals.length === 1
						? "Badge unlocked"
						: goals.length + " badges unlocked"}
				</small>
				<strong>{goals.map((goal) => goal.label).join(" · ")}</strong>
			</div>
		</div>,
		document.querySelector("dialog.practice-dialog[open]") ?? document.body,
	);
}
