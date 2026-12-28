import { Component, createRef } from "react";
import "./route-motion.css";

type Route = { path: string };
type Frame = { box: DOMRect; background: string };
type Layout = {
	stop: DOMRect;
	scene?: Frame;
	streak?: DOMRect;
	day?: DOMRect;
	entries: Map<string, DOMRect>;
};

// Only measure the visible edge of a library, even if it contains thousands of entries.
function visibleEntries(main: HTMLElement) {
	const entries = new Map<string, HTMLElement>();
	const list = main.querySelector(".entries");
	if (list) {
		for (const row of list.children) {
			if (
				entries.size === 4 ||
				row.getBoundingClientRect().top > window.innerHeight
			)
				break;
			const title = row.querySelector<HTMLElement>(".entry-main");
			const id = row.getAttribute("data-entry-id");
			if (id && title) entries.set(id, title);
		}
	}
	return entries;
}

function landscape(main: HTMLElement): Frame | undefined {
	const panel =
		main.querySelector(
			".profile-landscape, .gallery-intro, .insights-layout .summary",
		) ?? main.querySelector(".page-title");
	if (!panel) return;
	const pseudo = panel.matches(".profile-landscape, .page-title")
		? "::before"
		: null;
	const style = getComputedStyle(panel, pseudo);
	if (style.backgroundImage === "none") return;
	return { box: panel.getBoundingClientRect(), background: style.background };
}

const streakSelector =
	".today-stack .metric:first-child b, .streak-dial strong";
const daySelector = ".today-marker, .calendar.large .month button.today";
const ease = "cubic-bezier(.3,.72,.23,1)";
const hidden = [{ opacity: 0 }, { opacity: 0 }];

// getSnapshotBeforeUpdate runs while the previous route still exists.
// Keep geometry and decorative paint only. The router, focus and network
// requests do not wait for the animation or for another page to load.
export class RouteMotion extends Component<Route, {}, Layout | null> {
	private layer = createRef<HTMLDivElement>();
	private playing = new Set<Animation>();

	getSnapshotBeforeUpdate(previous: Route): Layout | null {
		const main = this.layer.current?.parentElement;
		if (
			previous.path === this.props.path ||
			!main ||
			!main.animate ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
			window.scrollY > 32 ||
			main.inert
		)
			return null;
		const stop = main.querySelector(".title-stop");
		if (!stop) return null;
		const entries = new Map<string, DOMRect>();
		if (this.props.path === "/" || this.props.path === "/library") {
			for (const [id, title] of visibleEntries(main))
				entries.set(id, title.getBoundingClientRect());
		}
		return {
			stop: (
				this.layer.current?.querySelector(".travel-stop") ?? stop
			).getBoundingClientRect(),
			day: main.querySelector(daySelector)?.getBoundingClientRect(),
			scene: landscape(main),
			streak: main.querySelector(streakSelector)?.getBoundingClientRect(),
			entries,
		};
	}

	private clear() {
		for (const animation of this.playing) animation.cancel();
		this.playing.clear();
		this.layer.current?.replaceChildren();
	}

	componentWillUnmount() {
		this.clear();
	}

	componentDidUpdate(previous: Route, _state: {}, before?: Layout | null) {
		if (previous.path === this.props.path) return;
		this.clear();
		const layer = this.layer.current!;
		const main = layer.parentElement!;
		if (!before || main.inert) return;
		const base = layer.getBoundingClientRect();
		const stop = main.querySelector<HTMLElement>(".title-stop")!;
		const next = stop.getBoundingClientRect();
		const scene = landscape(main);
		const streak = main.querySelector<HTMLElement>(streakSelector);
		const digit = streak?.getBoundingClientRect();
		const day = main.querySelector(daySelector)?.getBoundingClientRect();
		const style = streak && getComputedStyle(streak);
		const titles = before.entries.size
			? visibleEntries(main)
			: new Map<string, HTMLElement>();
		const shifts = Array.from(titles, ([id, node]) => ({
			node,
			box: node.getBoundingClientRect(),
			old: before.entries.get(id),
		}));
		const short = window.innerWidth <= 740;
		const duration = short ? 285 : 370;
		const play = (node: HTMLElement, frames: Keyframe[], time = duration) => {
			const animation = node.animate(frames, { duration: time, easing: ease });
			this.playing.add(animation);
			animation.onfinish = () => {
				this.playing.delete(animation);
				if (node.parentElement === layer) node.remove();
			};
		};
		const standIn = (name: string, box: DOMRect) => {
			const el = document.createElement("span");
			el.className = name;
			Object.assign(el.style, {
				left: box.left - base.left + "px",
				top: box.top - base.top + "px",
				width: box.width + "px",
				height: box.height + "px",
			});
			layer.append(el);
			return el;
		};

		// Crop the old scene down to the incoming frame. The underlying
		// illustration can expand without changing layout or stretching.
		if (before.scene && scene) {
			const { box, background } = before.scene;
			const plane = standIn("travel-cover", box);
			plane.style.background = background;
			const width = Math.min(box.width, scene.box.width);
			const height = Math.min(box.height, scene.box.height);
			play(
				plane,
				[
					{
						opacity: 1,
						transform: "translate(0,0)",
						clipPath: crop(box.width, box.height),
					},
					{
						opacity: 0,
						transform: delta(scene.box, box),
						clipPath: crop(width, height),
					},
				],
				duration * 0.9,
			);
		}

		// Split the period into the two slanted plates in the brand mark.
		const mark = standIn("travel-stop", next);
		const ratio = before.stop.width / next.width;
		const x = (before.stop.left - next.left) * 0.48;
		const y = (before.stop.top - next.top) * 0.48 - 6;
		play(stop, hidden);
		play(mark, [
			{
				transform: `${delta(before.stop, next)} scale(${ratio})`,
				boxShadow: "0 0 0 var(--lavender)",
			},
			{
				transform: `translate(${x}px,${y}px) skew(-28deg) scale(1.35,.72)`,
				boxShadow: "0 .8em 0 var(--lavender)",
				offset: 0.48,
			},
			{ transform: "translate(0,0)", boxShadow: "0 0 0 var(--lavender)" },
		]);

		if (
			before.day &&
			day &&
			day.bottom < window.innerHeight &&
			before.day.bottom < window.innerHeight
		) {
			const tile = standIn("travel-day", day);
			const sx = before.day.width / day.width;
			const sy = before.day.height / day.height;
			const leavingToday = previous.path === "/";
			play(tile, [
				{
					transform: `${delta(before.day, day)} scale(${sx},${sy}) rotate(${leavingToday ? 45 : 0}deg)`,
					opacity: 0.72,
				},
				{
					transform: `translate(0,0) scale(1) rotate(${leavingToday ? 0 : 45}deg)`,
					opacity: 0,
				},
			]);
		}

		// Only the day count travels. The dial and its labels stay in place.
		if (
			before.streak &&
			before.streak.bottom < window.innerHeight &&
			streak &&
			digit &&
			style &&
			digit.bottom < window.innerHeight
		) {
			const number = standIn("travel-count", digit);
			// The font shorthand can be empty for variable typefaces.
			for (const prop of [
				"fontSize",
				"fontWeight",
				"fontFamily",
				"letterSpacing",
				"lineHeight",
			] as const)
				number.style[prop] = style[prop];
			number.textContent = streak.textContent;
			const scale = before.streak.height / digit.height;
			const label = main.querySelector<HTMLElement>(
				".metric:first-child small",
			);
			if (label)
				play(label, [
					{ opacity: 0 },
					{ opacity: 0, offset: 0.87 },
					{ opacity: 1 },
				]);
			play(streak, hidden);
			play(number, [
				{
					transform: `${delta(before.streak, digit)} scale(${scale})`,
					color: "var(--accent)",
				},
				{ transform: "translate(0,0)", color: style.color },
			]);
		}
		// Keep each title together with its arrow and metadata. A reordered
		// or long list shouldn't send links across other rows.
		for (const { node, old, box } of shifts) {
			if (!old) continue;
			const x = Math.max(-34, Math.min(34, old.left - box.left));
			const y = Math.max(-22, Math.min(22, old.top - box.top));
			play(
				node,
				[{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }],
				duration * 0.86,
			);
		}
	}

	render() {
		return (
			<div ref={this.layer} className="route-effects" aria-hidden="true" />
		);
	}
}

function delta(from: DOMRect, to: DOMRect) {
	return `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
}
function crop(width: number, height: number) {
	return `polygon(0 0,${width - 26}px 0,${width}px 26px,${width}px ${height}px,26px ${height}px,0 ${height - 26}px)`;
}
