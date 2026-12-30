import { flushSync } from "react-dom";
export function transition(update: () => void) {
	if (
		document.startViewTransition &&
		!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
		document.visibilityState === "visible"
	) {
		const view = document.startViewTransition(() => flushSync(update));
		void view.ready.catch(() => {});
		return view.updateCallbackDone;
	}
	update();
	return Promise.resolve();
}
export const delayMotion = (ms: number) =>
	window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
		? Promise.resolve()
		: new Promise<void>((resolve) => setTimeout(resolve, ms));
