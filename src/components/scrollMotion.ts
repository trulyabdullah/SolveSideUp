import { useLayoutEffect, useRef } from "react";

export function portion(value: number, start = 0, end = 1) {
	return Math.max(0, Math.min(1, (value - start) / (end - start)));
}
export function smooth(value: number) {
	return value * value * (3 - 2 * value);
}

// Use document scroll as the clock. Only read geometry once per frame, even
// when the browser sends several scroll, resize and font-load events together.
export function useScrollMotion<T extends HTMLElement>(
	setup: (root: T) => { paint: () => void; reset: () => void },
) {
	const ref = useRef<T>(null);
	useLayoutEffect(() => {
		const root = ref.current!;
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		let stop: (() => void) | undefined;
		function start() {
			stop?.();
			stop = undefined;
			if (motion.matches) return;
			const { paint, reset } = setup(root);
			let frame = 0;
			const queue = () => {
				if (!frame)
					frame = requestAnimationFrame(() => {
						frame = 0;
						paint();
					});
			};
			const observer = new ResizeObserver(queue);
			observer.observe(root);
			observer.observe(document.body);
			window.addEventListener("resize", queue);
			window.addEventListener("scroll", queue, { passive: true });
			paint();
			stop = () => {
				observer.disconnect();
				window.removeEventListener("resize", queue);
				window.removeEventListener("scroll", queue);
				cancelAnimationFrame(frame);
				reset();
			};
		}
		start();
		motion.addEventListener("change", start);
		return () => {
			stop?.();
			motion.removeEventListener("change", start);
		};
	}, [setup]);
	return ref;
}
