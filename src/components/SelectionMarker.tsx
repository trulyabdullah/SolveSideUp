import { useLayoutEffect, useRef } from "react";

// A single decoration follows the actual accessible selection. Measure layout
// offsets, not transformed bounds, so a press or entrance can't throw it off.
export function SelectionMarker({
	selection,
}: {
	selection: string | boolean;
}) {
	const marker = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const el = marker.current!;
		const group = el.parentElement!;
		const active = group.querySelector<HTMLElement>(
			'[aria-current="page"], [aria-pressed="true"]',
		);
		el.hidden = !active;
		if (!active) return;
		function measure() {
			if (!active) return;
			el.style.setProperty("--x", active.offsetLeft + "px");
			el.style.setProperty("--y", active.offsetTop + "px");
			el.style.setProperty("--w", active.offsetWidth + "px");
			el.style.setProperty("--h", active.offsetHeight + "px");
		}
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(group);
		observer.observe(active);
		// A count arriving on an adjacent tab can shift the selected one.
		if (group.classList.contains("segmented")) {
			group.querySelectorAll("button").forEach((tab) => observer.observe(tab));
		}
		return () => observer.disconnect();
	}, [selection]);
	return <span className="selection-marker" ref={marker} aria-hidden="true" />;
}
