import { useState } from "react";
import { RotateCcw } from "lucide-react";

const puzzles = [
	{ numbers: [2, 7, 11, 15], target: 9 },
	{ numbers: [3, 12, 6, 8], target: 18 },
	{ numbers: [7, 5, 8, 4], target: 11 },
	{ numbers: [13, 6, 3, 4], target: 10 },
];
// Every key acts on local demo state only. Never submit a practice event here.
export function Workbench() {
	const [round, setRound] = useState(0);
	const [chosen, pick] = useState<number[]>([]);
	const { numbers, target } = puzzles[round];
	const answer = chosen.reduce((sum, x) => sum + x, 0);
	const complete = chosen.length === 2;
	const solved = complete && answer === target;
	function select(n: number) {
		if (complete) pick([n]);
		else pick(chosen.includes(n) ? [] : [...chosen, n]);
	}
	return (
		<div className="workbench" aria-label="Try Two Sum" role="group">
			<div className="chassis">
				<div className="upper-deck">
					<span>
						<i /> SSU–01
					</span>
					<div className="vents" />
					<span>●</span>
				</div>
				<div className="bezel">
					<div className="phosphor" data-solved={solved}>
						<div className="readout">
							<span>Two Sum</span>
							<span>0{round + 1} / 04</span>
						</div>
						<div key={round} className="sum-target">
							Make <b>{target}</b>
						</div>
						<div className="number-pad">
							{numbers.map((n) => (
								<button
									key={round + "-" + n}
									aria-pressed={chosen.includes(n)}
									onClick={() => select(n)}
								>
									{n}
								</button>
							))}
						</div>
						<div className="crt-status" aria-live="polite">
							{complete
								? chosen.join(" + ") +
									" = " +
									answer +
									(solved ? "  ✓" : " · Retry")
								: chosen.length
									? chosen[0] + " + ? = " + target
									: "Pick two numbers"}
						</div>
					</div>
				</div>
				<div className="control-strip">
					<div className="slots" />
					<button aria-label="Reset puzzle" onClick={() => pick([])}>
						<RotateCcw />
					</button>
					<button
						className="key-next"
						onClick={() => {
							pick([]);
							setRound((round + 1) % puzzles.length);
						}}
					>
						Next ↗
					</button>
				</div>
			</div>
			<div className="base-pc" />
			<div data-solved={solved} className="keyboard" aria-hidden="true">
				{[12, 12, 11, 8].map((count, row) => (
					<div key={row}>
						{Array.from({ length: count }, (_, i) => (
							<i
								key={i}
								className={
									row === 3 && i === 3
										? "spacebar"
										: row === 2 && i === 10
											? "return-key"
											: ""
								}
							/>
						))}
					</div>
				))}
			</div>
			<div className="bench-caption">
				{solved
					? "Solved. Would you remember it tomorrow?"
					: "Try it here · No sign-in needed"}
			</div>
		</div>
	);
}
