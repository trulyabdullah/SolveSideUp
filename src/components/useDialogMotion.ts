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
	const duration = opening ? (phone ? 265 : 330) : phone ? 195 : 230;
	const timing: KeyframeAnimationOptions = {
		duration,
		fill: "both",
		direction: opening ? "normal" : "reverse",
		easing: opening ? "cubic-bezier(.2,.78,.22,1)" : "cubic-bezier(.4,0,.6,1)",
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
	const sheet = getComputedStyle(dialog).backgroundColor;
	const color = origin && getComputedStyle(origin).backgroundColor;
	const tint = color && color !== "rgba(0, 0, 0, 0)" ? color : sheet;
	const end = body.querySelector(".close svg")!.getBoundingClientRect();
	const panel = dialog.animate(
		[
			{
				transform: `translate(${dx}px,${dy}px)`,
				clipPath: `inset(${vertical}px ${horizontal}px round 6px)`,
				backgroundColor: tint,
				opacity: source ? 1 : 0,
			},
			{ backgroundColor: sheet, offset: 0.58 },
			{
				transform: "translate(0,0)",
				clipPath: "inset(0px 0px round 14px)",
				backgroundColor: sheet,
				opacity: 1,
			},
		],
		timing,
	);

	const content = body.animate(
		[
			{ opacity: 0, transform: "translateY(6px)" },
			{ opacity: 0, offset: source?.width ? 0.7 : 0 },
			{ opacity: 1, transform: "none" },
		],
		timing,
	);
	const animations = [panel, content];
	const plus = origin?.querySelector("svg");
	const mark = dialog.querySelector<HTMLElement>(".dialog-plus");
	if (mark && origin?.hasAttribute("data-log-problem") && plus) {
		const start = plus.getBoundingClientRect();
		const x = start.left + start.width / 2 - (box.left + box.width / 2) - dx;
		const y = start.top + start.height / 2 - (box.top + box.height / 2) - dy;
		const right = end.left + end.width / 2 - (box.left + box.width / 2);
		const top = end.top + end.height / 2 - (box.top + box.height / 2);
		animations.push(
			mark.animate(
				[
					{
						opacity: 1,
						transform: `translate(${x}px,${y}px) rotate(0deg)`,
						color: "#101713",
					},
					{ opacity: 0.92, color: "#eff8f4", offset: 0.48 },
					{
						opacity: 0,
						transform: `translate(${right}px,${top}px) rotate(45deg)`,
						offset: 0.94,
					},
					{ opacity: 0 },
				],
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
