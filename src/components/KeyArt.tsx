import { useState } from "react";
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
		<div className="print-strip" aria-hidden="true">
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

export function KeyBank({ side }: { side: keyof typeof banks }) {
	const [offset, cycle] = useState(0);
	return (
		<button
			className={"key-bank " + side}
			type="button"
			aria-label={"Shuffle " + side + " key pattern"}
			onClick={() => cycle((n) => (n + 1) % shapes.length)}
		>
			{banks[side].map((mark, i) => (
				<span key={i} className={"cap tone-" + ((mark + offset) % 5)}>
					<PrintMark index={mark + offset} />
				</span>
			))}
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
