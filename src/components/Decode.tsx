import { useLayoutEffect, useRef } from "react";
const alphabet = "01{}<>#X+*0123/=_$%";

/** The label stays intact for selection, layout and screen readers.
 * Only the overlaid, aria-hidden glyphs change. */
export function Decode({
	children,
	quiet = false,
}: {
	children: string;
	quiet?: boolean;
}) {
	const base = useRef<HTMLSpanElement>(null);
	const ink = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		if (typeof IntersectionObserver === "undefined") return;
		const label = base.current,
			overlay = ink.current;
		if (
			!label ||
			!overlay ||
			!window.matchMedia ||
			!window.IntersectionObserver
		)
			return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		if (reduce.matches) return;
		let timer = 0;
		function clear() {
			clearTimeout(timer);
			label?.removeAttribute("data-decoding");
			overlay?.replaceChildren();
		}
		const observer = new IntersectionObserver(
			([item]) => {
				if (!item.isIntersecting) return;
				observer.disconnect();
				const node = label.firstChild;
				if (!node || reduce.matches || !label.offsetWidth) return;
				const origin = label.getBoundingClientRect();
				const range = document.createRange();
				const glyphs = Array.from(children, (_, i) => {
					range.setStart(node, i);
					range.setEnd(node, i + 1);
					const box = range.getBoundingClientRect();
					const cell = document.createElement("i");
					cell.style.left = box.left - origin.left + "px";
					cell.style.top = box.top - origin.top + "px";
					cell.style.width = box.width + "px";
					cell.style.lineHeight = box.height + "px";
					// Fit the random symbol inside even a narrow letter such as "i".
					cell.style.setProperty(
						"--fit",
						String(Math.min(1, (1.95 * box.width) / Math.max(1, box.height))),
					);
					return cell;
				});
				overlay.replaceChildren(...glyphs);
				label.setAttribute("data-decoding", "");
				const start = performance.now(),
					duration = quiet ? 350 : 570;
				function resolve() {
					const fraction = (performance.now() - start) / duration;
					if (fraction >= 1 || reduce.matches) {
						clear();
						return;
					}
					const count = Math.floor(children.length * fraction);
					glyphs.forEach((cell, i) => {
						const char = children[i];
						const done = i < count || char === " ";
						cell.dataset.letter = done
							? char
							: alphabet[Math.floor(Math.random() * alphabet.length)];
						cell.classList.toggle("pending", !done);
					});
					timer = window.setTimeout(resolve, quiet ? 40 : 45);
				}
				resolve();
			},
			{ threshold: 0.15 },
		);
		observer.observe(label);
		reduce.addEventListener("change", clear);
		return () => {
			observer.disconnect();
			reduce.removeEventListener("change", clear);
			clear();
		};
	}, [children, quiet]);
	return (
		<span className="decode">
			<span ref={base}>{children}</span>
			<span className="decoding" ref={ink} aria-hidden="true" />
		</span>
	);
}

export function Chapter({ number, label }: { number: string; label: string }) {
	return (
		<span className="chapter">
			<span>{number}</span>
			<Decode>{label}</Decode>
		</span>
	);
}
