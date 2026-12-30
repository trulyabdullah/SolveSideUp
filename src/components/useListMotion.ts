import { useLayoutEffect, useRef, useState } from "react";
import { lessMotion } from "./Heat";
import { delayMotion } from "./transition";
import type { LibraryEntry } from "../domain/library";

const moving = "[data-entry-id], .retry-line, .upcoming, .day-side";

// Wait for history before remembering the baseline. The first fetch and
// returning to Today should never look like a new personal best.
export function useDashboardNumber(value: number, ready: boolean, roll: boolean) {
	const previous = useRef<number | null>(null);
	const number = useRef<HTMLSpanElement>(null);
	const [reading, setReading] = useState(value);
	useLayoutEffect(() => {
		if (!ready) return;
		const from = previous.current;
		previous.current = value;
		if (from === null || from === value || lessMotion()) {
			setReading(value);
			return;
		}
		if (roll) {
			setReading(value);
			const node = number.current!;
			const motion = node.animate?.(
				[{ transform: "translateY(45%)", opacity: 0 }, { transform: "none", opacity: 1 }],
				{ duration: 280, easing: getComputedStyle(node).getPropertyValue("--settle").trim() || "ease-out" },
			);
			return () => motion?.cancel();
		}
		const start = performance.now();
		const difference = from - value;
		let frame = 0;
		function tick(now: number) {
			const t = lessMotion() ? 1 : Math.min(1, Math.max(0, now - start) / 280);
			setReading(Math.round(value + difference * (1 - t) ** 3));
			if (t < 1) frame = requestAnimationFrame(tick);
		}
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [ready, value, roll]);
	return { number, reading };
}

// Record only the old geometry. React owns the new positions, including
// wrapped rows on narrow screens and any changes to the schedule.
function snapshot(row: HTMLElement, graded: boolean) {
	const page = row.closest<HTMLElement>(".desk-page")!;
	const tops = new Map<HTMLElement, number>();
	for (const node of page.querySelectorAll<HTMLElement>(moving)) {
		const box = node.getBoundingClientRect();
		if (box.bottom >= 0 && box.top <= innerHeight + row.offsetHeight)
			tops.set(node, box.top + scrollY);
	}
	const queue = row.closest<HTMLElement>(".queue");
	const copy = graded && queue ? row.cloneNode(true) as HTMLElement : null;
	if (copy && queue) {
		const box = row.getBoundingClientRect();
		const parent = queue.getBoundingClientRect();
		copy.inert = true;
		copy.setAttribute("aria-hidden", "true");
		copy.removeAttribute("data-entry-id");
		copy.style.viewTransitionName = "none";
		copy.classList.add("departing");
		copy.style.width = box.width + "px";
		copy.style.top = box.top - parent.top - queue.clientTop + "px";
	}
	return { page, queue, copy, tops };
}

export function useListMotion(entries: LibraryEntry[] | null, path: string) {
	const pending = useRef<ReturnType<typeof snapshot> | null>(null);
	useLayoutEffect(() => {
		const saved = pending.current;
		pending.current = null;
		if (!saved?.page.isConnected || lessMotion()) return;
		const { page, queue, copy, tops } = saved;
		const settle = getComputedStyle(page).getPropertyValue("--settle").trim() || "ease-out";
		const animations: Animation[] = [];
		for (const [node, top] of tops) {
			if (!node.isConnected) continue;
			const delta = top - node.getBoundingClientRect().top - scrollY;
			if (Math.abs(delta) < 1) continue;
			animations.push(node.animate(
				[{ transform: "translateY(" + delta + "px)" }, { transform: "none" }],
				{ duration: 280, easing: settle },
			));
		}
		if (copy && queue) {
			// Keep only the finished image of the row while its neighbors settle.
			queue.append(copy);
			const exit = copy.animate(
				[{ opacity: 1 }, { opacity: 0, transform: "translateX(40px)" }],
				{ duration: 220, easing: "cubic-bezier(.4,0,.6,1)" },
			);
			exit.onfinish = () => copy.remove();
			animations.push(exit);
			const empty = queue.querySelector(".resting");
			if (empty) {
				animations.push(empty.animate([{ opacity: 0 }, { opacity: 1 }],
					{ duration: 240, delay: 160, fill: "backwards", easing: settle }));
				const cell = page.querySelector<HTMLElement>("[data-today]");
				if (cell) {
					const box = cell.getBoundingClientRect();
					if (box.top < innerHeight && box.bottom > 0 && box.left < innerWidth && box.right > 0) {
						animations.push(cell.animate(
							[{}, { backgroundColor: "#ffe45c", offset: 0.45 }, {}],
							{ duration: 520 },
						));
					}
				}
			}
		}
		return () => {
			copy?.remove();
			for (const animation of animations) animation.cancel();
		};
	}, [entries, path]);

	return async (row: HTMLElement | null, confirm?: () => void) => {
		if (!row?.isConnected || !row.animate || lessMotion()) return;
		if (confirm) {
			confirm();
			await delayMotion(360);
		}
		if (row.isConnected && !lessMotion()) pending.current = snapshot(row, !!confirm);
	};
}
