import { useState } from "react";
import { portion, smooth, useScrollMotion } from "./scrollMotion";
import { defaultGaps } from "../domain/review";

// Same small set of printing marks for the keyboard, the profile and the journal.
const shapes = [
	"M44 5h12v90H44zM5 44h90v12H5zM14 22l8-8 64 64-8 8zM78 14l8 8-64 64-8-8z",
	"M8 78l27-56h13L21 78zm22 0 27-56h13L43 78zm22 0 27-56h13L65 78z",
	"M12 15h76v18H12zm0 26h50v18H12zm0 26h27v18H12z",
	"M13 85V61h24V37h24V13h24v72Z",
	"M8 50 45 13v24h47v26H45v24Z",
	"M5 50 34 21l10 10-19 19 19 19-10 10zm90 0L66 21 56 31l19 19-19 19 10 10z",
	"M7 47A40 40 0 0 1 47 7v40ZM53 7a40 40 0 0 1 40 40H53ZM7 53h40v40A40 40 0 0 1 7 53Zm46 0h40a40 40 0 0 1-40 40Z",
	"M9 39h8v22H9zm15-16h8v54h-8zm15-12h8v78h-8zm15 17h8v44h-8zm15 11h8v22h-8zm15-8h8v38h-8z",
	"M50 5 95 50 50 95 5 50zm0 23L28 50l22 22 22-22Z",
	"M12 11h76L12 87zm76 76H32l56-56z",
	"M12 21h46v16H12zm0 42h76v16H12zm60-42h16v16H72z",
	"M6 50 43 13v74zm44-37h40v74H50z",
];
export function PrintMark({ index }: { index: number }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 100 100">
			<path
				fill="currentColor"
				fillRule={index % shapes.length === 8 ? "evenodd" : "nonzero"}
				d={shapes[index % shapes.length]}
			/>
		</svg>
	);
}

export function ProfileStrip({ handle }: { handle: string }) {
	return (
		<div
			className="print-strip"
			aria-hidden="true"
			onPointerDown={(event) => {
				if (
					!event.isPrimary ||
					event.button !== 0 ||
					window.matchMedia("(prefers-reduced-motion: reduce)").matches
				)
					return;
				const { left, width } = event.currentTarget.getBoundingClientRect();
				const marks = Array.from(
					event.currentTarget.querySelectorAll("svg"),
				).filter((svg) => svg.clientWidth);
				const from = Math.floor(
					((event.clientX - left) * marks.length) / width,
				);
				marks.forEach((mark, i) => {
					mark.animate(
						[
							{ transform: "none" },
							{
								transform:
									"translateY(-12%) rotate(" +
									(i < from ? -12 : 12) +
									"deg) scale(.88)",
							},
							{ transform: "none" },
						],
						{
							duration: 300,
							delay: Math.abs(i - from) * 18,
							easing: "ease-in-out",
						},
					);
				});
			}}
		>
			{Array.from(handle.padEnd(18, handle).slice(0, 18), (letter, i) => (
				<PrintMark key={i} index={letter.charCodeAt(0) + i * 7} />
			))}
		</div>
	);
}

const banks = {
	left: [2, 0, 5, 1, 7, 8, 9, 3, 11, 6, 10, 4],
	right: [3, 9, 8, 10, 6, 4, 0, 2, 7, 1, 5, 11],
};

// These four keys remain available at every grid breakpoint.
const gapIndexes: Record<keyof typeof banks, Record<number, number>> = {
	left: { 4: 0, 1: 1 },
	right: { 2: 2, 4: 3 },
};
export function KeyBank({ side }: { side: keyof typeof banks }) {
	const [offset, cycle] = useState(0);
	return (
		<button
			className={"key-bank " + side}
			type="button"
			aria-label={"Shuffle " + side + " key pattern"}
			onClick={() => cycle((n) => (n + 1) % shapes.length)}
		>
			{banks[side].map((mark, i) => {
				const slot = gapIndexes[side][i];
				const days = defaultGaps[slot];
				return (
					<span
						key={i}
						className={"cap tone-" + ((mark + offset) % 5)}
						data-gap={slot}
					>
						<span className="key-face">
							<PrintMark key={offset} index={mark + offset} />
							{days && (
								<span className="key-date" aria-hidden="true">
									<b>{days}</b>
									{days === 1 ? "day" : "days"}
								</span>
							)}
						</span>
					</span>
				);
			})}
		</button>
	);
}

export function ReviewIntervals() {
	return (
		<div
			className="intervals"
			role="group"
			aria-label="Default review intervals"
		>
			{defaultGaps.map((days, i) => (
				<div key={days}>
					<PrintMark index={[2, 9, 7, 0][i]} />
					<strong>{days}</strong> {days === 1 ? "day" : "days"}
				</div>
			))}
		</div>
	);
}

// Measure two stationary slots. Moving only their contents keeps the endpoints
// stable as the page scrolls in either direction or the layout changes.
function keyFlight(root: HTMLDivElement) {
	const board = root.querySelector<HTMLElement>(".playground")!;
	const fan = root.querySelector<HTMLElement>(".intervals")!;
	const keys = Array.from(fan.children, (target, i) => {
		const source = root.querySelector<HTMLElement>('[data-gap="' + i + '"]')!;
		return {
			target: target as HTMLElement,
			source,
			face: source.firstElementChild as HTMLElement,
		};
	});
	root.classList.add("flying");
	let previous = -1;
	function paint() {
		const rect = board.getBoundingClientRect();
		const end = fan.getBoundingClientRect();
		const startY = Math.min(innerHeight * 0.86, rect.bottom + scrollY - 40);
		const distance = end.top + end.height / 2 - rect.bottom;
		const progress = portion(
			startY - rect.bottom,
			0,
			Math.max(200, distance + startY - innerHeight * 0.59),
		);
		// A jump to the top or #tour can skip the whole animation in one frame.
		if ((rect.top > innerHeight || end.bottom < 0) && progress === previous)
			return;
		previous = progress;
		const frames = keys.map(({ target, source, face }, i) => {
			const a = source.getBoundingClientRect(),
				b = target.getBoundingClientRect();
			const t = portion(progress, i * 0.043, 0.87 + i * 0.043);
			const drop = smooth(portion(t, 0, 0.94));
			const slide = smooth(portion(t, 0.27, 1));
			const open = smooth(portion(t, 0.42, 1));
			const dx = (b.left + b.width / 2 - a.left - a.width / 2) * slide;
			const dy = (b.top + b.height / 2 - a.top - a.height / 2) * drop;
			const tilt =
				[-10, -4, 4, 10][i] * open + Math.sin(t * Math.PI) * (i % 2 ? 20 : -22);
			return {
				face,
				dx,
				dy,
				tilt,
				open,
				width: a.width + (target.offsetWidth - a.width) * open,
				height: a.height + (target.offsetHeight - a.height) * open,
			};
		});
		root.style.setProperty(
			"--arrive",
			String(smooth(portion(progress, 0.62, 0.96))),
		);
		root.style.setProperty(
			"--depart",
			String(smooth(portion(progress, 0.19, 0.45))),
		);
		for (const { face, dx, dy, tilt, open, width, height } of frames) {
			face.style.transform =
				"translate(-50%,-50%) translate(" +
				dx +
				"px," +
				dy +
				"px) rotate(" +
				tilt +
				"deg)";
			face.style.width = width + "px";
			face.style.height = height + "px";
			face.style.setProperty("--open", String(open));
		}
	}
	return {
		paint,
		reset() {
			root.classList.remove("flying");
			root.style.removeProperty("--arrive");
			root.style.removeProperty("--depart");
			for (const { face } of keys) face.removeAttribute("style");
		},
	};
}
export function useKeyFlight() {
	return useScrollMotion(keyFlight);
}
