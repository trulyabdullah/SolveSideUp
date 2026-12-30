import { useLayoutEffect, useRef, type ReactNode } from "react";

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
		// A count or label changing next to the selection can shift it.
		observer.observe(active);
		if (group.matches(".segmented, .section-tabs, nav")) {
			for (const item of group.children) {
				if (item !== el && item !== active) observer.observe(item);
			}
		}
		return () => observer.disconnect();
	}, [selection]);
	return <span className="selection-marker" ref={marker} aria-hidden="true" />;
}

// Keep the footprint of the last loaded tab while its successor is pending.
// ResizeObserver measures the settled content, not the loading placeholder.
export function TabPanel({
	index,
	children,
}: {
	index: number;
	children: ReactNode;
}) {
	const panel = useRef<HTMLDivElement>(null);
	const previous = useRef(index);
	useLayoutEffect(() => {
		const el = panel.current!;
		if (previous.current !== index) {
			el.style.setProperty(
				"--tab-from",
				index < previous.current ? "-8px" : "8px",
			);
			previous.current = index;
		}
	}, [index]);
	useLayoutEffect(() => {
		const el = panel.current!;
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(([entry]) => {
			if (!el.querySelector(".boot.inline") && entry.contentRect.height > 0)
				el.style.setProperty("--tab-height", entry.contentRect.height + "px");
		});
		observer.observe(el);
		return () => observer.disconnect();
	}, []);
	return (
		<div className="tab-panel" ref={panel}>
			{children}
		</div>
	);
}

export function TabRows({
	paging,
	children,
}: {
	paging: boolean;
	children: ReactNode;
}) {
	return (
		<div
			className="tab-rows stack"
			data-paging={paging}
			aria-busy={paging}
			inert={paging}
		>
			{children}
		</div>
	);
}
