import { useLayoutEffect, useRef, type RefObject } from "react";
import "./practice-dialog.css";

type Dismiss = (finish: () => void) => void;
const immediate: Dismiss = (finish) => finish();

function available(node: HTMLElement | null) {
	if (!node?.isConnected) return false;
	const box = node.getBoundingClientRect();
	return (
		box.width > 0 &&
		box.height > 0 &&
		box.bottom > 0 &&
		box.top < window.innerHeight
	);
}

// Measure both ends each time. The user may have rotated their phone,
// scrolled inside the form or saved a review that removed the entire row.
function destination(trigger: HTMLButtonElement) {
	if (available(trigger)) return trigger;
	return document.querySelector<HTMLElement>(
		trigger.hasAttribute("data-log-problem") || trigger.closest(".first-day")
			? "[data-log-problem]"
			: ".queue h2, .library h2",
	);
}

function animatePanel(
	dialog: HTMLDialogElement,
	target: HTMLElement | null,
	opening: boolean,
) {
	const box = dialog.getBoundingClientRect();
	const origin = available(target) ? target : null;
	const source = origin?.getBoundingClientRect();
	const body = dialog.querySelector<HTMLElement>(".dialog-body")!;
	const phone = window.innerWidth <= 740;
	const duration = opening ? (phone ? 280 : 320) : phone ? 200 : 220;
	const settle =
		getComputedStyle(dialog).getPropertyValue("--settle").trim() || "ease-out";
	const timing: KeyframeAnimationOptions = {
		duration,
		fill: "both",
		direction: opening ? "normal" : "reverse",
		easing: opening ? settle : "cubic-bezier(.4,0,.6,1)",
	};

	// Reveal the real dialog through a moving crop. Nothing scales the type.
	const dx = source
		? source.left + source.width / 2 - (box.left + box.width / 2)
		: 0;
	const dy = source
		? source.top + source.height / 2 - (box.top + box.height / 2)
		: 12;
	const vertical = source ? Math.max(0, (box.height - source.height) / 2) : 0;
	const horizontal = source ? Math.max(0, (box.width - source.width) / 2) : 0;
	const close = body.querySelector<SVGElement>(".close svg")!;
	const end = close.getBoundingClientRect();
	const panel = dialog.animate(
		[
			{
				transform: `translate(${dx}px,${dy}px)`,
				clipPath: `inset(${vertical}px ${horizontal}px)`,
				opacity: 0,
			},
			{ opacity: 1, offset: source ? 0.18 : 1 },
			{
				transform: "translate(0,0)",
				clipPath: "inset(0px 0px)",
			},
		],
		timing,
	);

	// Keep the first quarter of real time clear for the button. Applying
	// the panel easing to the entire timeline would skip that pause.
	const content = body.animate(
		[
			{ opacity: 0, transform: "translateY(6px)" },
			{
				opacity: 0,
				transform: "translateY(6px)",
				offset: opening ? 0.25 : 0.12,
				easing: opening ? settle : "linear",
			},
			{ opacity: 1, transform: "none" },
		],
		opening ? { ...timing, easing: "linear" } : timing,
	);
	const animations = [panel, content];
	// Let the button and the shrinking crop trade places without a blank
	// frame. The underlying button stays hidden while the panel is open.
	if (origin instanceof HTMLButtonElement) {
		animations.push(
			origin.animate(
				[{ opacity: 1 }, { opacity: 0, offset: 0.18 }, { opacity: 0 }],
				timing,
			),
		);
	}
	const plus = origin?.querySelector("svg");
	const mark = dialog.querySelector<HTMLElement>(".dialog-plus");
	if (mark && origin?.hasAttribute("data-log-problem") && plus) {
		const start = plus.getBoundingClientRect();
		const x = start.left + start.width / 2 - (box.left + box.width / 2) - dx;
		const y = start.top + start.height / 2 - (box.top + box.height / 2) - dy;
		const right = end.left + end.width / 2 - (box.left + box.width / 2);
		const top = end.top + end.height / 2 - (box.top + box.height / 2);
		// Complete the rotation before transferring opacity to the real X.
		// Otherwise two partially visible icons drift past each other.
		const aligned = `translate(${right}px,${top}px) rotate(45deg)`;
		animations.push(
			mark.animate(
				[
					{
						opacity: 1,
						transform: `translate(${x}px,${y}px) rotate(0deg)`,
					},
					{ opacity: 1, offset: 0.96, transform: aligned },
					{ opacity: 0, transform: aligned },
				],
				timing,
			),
			close.animate(
				[{ opacity: 0 }, { opacity: 0, offset: 0.96 }, { opacity: 1 }],
				timing,
			),
		);
	}
	return animations;
}

export function useDialogMotion(
	ref: RefObject<HTMLDialogElement | null>,
	trigger?: HTMLButtonElement,
) {
	const dismiss = useRef<Dismiss>(immediate);
	useLayoutEffect(() => {
		const dialog = ref.current!;
		if (!trigger || !dialog.animate) return;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
		let animations: Animation[] = [];
		let closing = false;
		let pending = 0;

		const clear = () => {
			for (const animation of animations) animation.cancel();
			animations = [];
		};
		if (!reduce.matches) {
			animations = animatePanel(dialog, trigger, true);
			animations[0].onfinish = clear;
			trigger.setAttribute("data-dialog-origin", "");
		}
		dismiss.current = (finish) => {
			if (closing) return;
			closing = true;
			dialog.querySelector<HTMLElement>(".dialog-body")!.inert = true;
			const done = () => finish();
			if (reduce.matches) {
				done();
				return;
			}
			dialog.dataset.closing = "";
			if (animations[0]?.playState === "running") {
				// An immediate second tap or Escape should retrace just the distance travelled.
				for (const animation of animations) animation.reverse();
				animations[0].onfinish = done;
				return;
			}
			// Allow a successful save to update the queue before measuring it.
			pending = requestAnimationFrame(() => {
				clear();
				animations = animatePanel(dialog, destination(trigger), false);
				animations[0].onfinish = done;
			});
		};
		return () => {
			cancelAnimationFrame(pending);
			trigger.removeAttribute("data-dialog-origin");
			// A completed review can remove its own button from the queue.
			const focus = destination(trigger);
			if (closing && available(focus)) focus?.focus({ preventScroll: true });
			dismiss.current = immediate;
			clear();
		};
	}, [ref, trigger]);
	return (finish: () => void) => dismiss.current(finish);
}
