import { useId, useState } from "react";
import { defaultGaps } from "../domain/review";

const stops = [5, 21, 41, 65, 95];
const chapters = [
	"Initial solve",
	"First review",
	"Second review",
	"Third review",
	"Fourth review",
];
const intervals = [0, ...defaultGaps];

// Each arch connects two reviews. Labels give the exact gaps.
export function ReviewPath({
	current = 0,
	retry = false,
}: {
	current?: number;
	retry?: boolean;
}) {
	const id = useId();
	const [inspect, select] = useState<number | null>(null);
	const active = inspect ?? current;
	const gap = (i: number) => (retry && i === current ? 1 : intervals[i]);
	return (
		<div
			className="review-path"
			role="group"
			aria-label="Default review intervals"
		>
			<div className="path-plot">
				<svg
					viewBox="0 0 1000 150"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<defs>
						<pattern
							id={id + "-grid"}
							width="10"
							height="10"
							patternUnits="userSpaceOnUse"
						>
							<circle cx="5" cy="5" r=".95" fill="#a6b1b0" opacity=".28" />
						</pattern>
						<linearGradient id={id + "-fade"} x1="0" x2="0" y1="0" y2="1">
							<stop stopColor="white" stopOpacity="0" />
							<stop offset="1" stopColor="white" />
						</linearGradient>
						<mask id={id + "-mask"}>
							<rect width="1000" height="150" fill={"url(#" + id + "-fade)"} />
						</mask>
					</defs>
					<rect
						width="1000"
						height="150"
						fill={"url(#" + id + "-grid)"}
						mask={"url(#" + id + "-mask)"}
					/>
					{stops.slice(1).map((end, index) => {
						const from = stops[index] * 10;
						const width = end * 10 - from;
						const height = 56 + index * 27;
						return (
							<g
								key={end}
								className={
									index === Math.max(0, active - 1)
										? "is-current"
										: index < active
											? "is-past"
											: undefined
								}
							>
								{Array.from({ length: 17 }, (_, i) => {
									const y = 149 - (1 - i / 18) * height * 1.32;
									return (
										<path
											key={i}
											d={`M${from} 149 C ${from + width * (0.14 + i * 0.014)} ${y}, ${end * 10 - width * 0.15} ${y}, ${end * 10} 149`}
											fill="none"
											stroke="currentColor"
											strokeWidth={i === 0 ? 1.35 : 0.75}
											opacity={i === 0 ? 1 : 0.43 - i * 0.02}
											vectorEffect="non-scaling-stroke"
										/>
									);
								})}
							</g>
						);
					})}
				</svg>
				{stops.map((pos, i) => (
					<button
						type="button"
						key={pos}
						style={{ left: pos + "%" }}
						aria-pressed={active === i}
						onClick={() => select(i === inspect ? null : i)}
						aria-label={
							chapters[i] +
							(i
								? " after " + gap(i) + (gap(i) === 1 ? " day" : " days")
								: " today")
						}
					>
						<span aria-hidden="true" />
						{i === 0
							? "Today"
							: "+" + gap(i) + (gap(i) === 1 ? " day" : " days")}
					</button>
				))}
			</div>
			<p aria-live="polite">
				{active === 0
					? "Each successful review increases the gap."
					: retry && active === current
						? "Need help? Try again tomorrow at the same stage."
						: chapters[active] +
							" · " +
							gap(active) +
							(gap(active) === 1 ? " day" : " days") +
							" after the " +
							(active === 1 ? "solve." : "previous review.")}
			</p>
		</div>
	);
}
