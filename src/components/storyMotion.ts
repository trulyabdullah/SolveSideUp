import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
let frame = 0;
export function refreshStories() {
	cancelAnimationFrame(frame);
	frame = requestAnimationFrame(() => ScrollTrigger.refresh());
}
export type StoryDriver = {
	go: (step: number) => void;
	measure: () => void;
	dispose: () => void;
};

const one = (parent: Element, selector: string) =>
	parent.querySelector<HTMLElement>(selector)!;
const all = (parent: Element, selector: string) =>
	Array.from(parent.querySelectorAll<HTMLElement>(selector));
const clamp = gsap.utils.clamp(0, 1);
type Track = gsap.core.Timeline;

// Measure before changing any transforms. These positions stay local to the
// card, so scrolling never needs to measure a calendar day or chart bar.
function geometry(deck: HTMLElement) {
	const rect = deck.getBoundingClientRect();
	const map = new Map<
		Element,
		{ x: number; y: number; width: number; height: number }
	>();
	for (const el of all(
		deck,
		"li, .month button, .bar-track, .bar-track i, .streak-dial, .badge-art, .profile-mark, .person strong, .board-row strong, .person button, .board-row span",
	)) {
		const box = el.getBoundingClientRect();
		map.set(el, {
			x: box.left - rect.left,
			y: box.top - rect.top,
			width: box.width,
			height: box.height,
		});
	}
	return (el: Element) => map.get(el)!;
}

function journal(t: Track, deck: HTMLElement, fx: HTMLElement) {
	const box = geometry(deck);
	const tiles = all(deck, ".month button");
	const bars = all(deck, ".bar-track");
	const entries = all(deck, ".entries li");
	const awards = all(deck, ".demo-awards button");
	const dial = one(deck, ".streak-dial");
	const shape = (name: string) => {
		const node = document.createElement("i");
		node.className = name;
		fx.append(node);
		return node;
	};
	const today =
		one(deck, ".month .today") ?? one(deck, '.month [aria-pressed="true"]');
	const dot = shape("date-transfer");
	const row = box(entries[0]);
	const day = box(today);
	t.from(entries, { opacity: 0, y: 10, duration: 0.22, stagger: 0.055 }, 0)
		.from(
			entries[0].querySelectorAll(".meta > *"),
			{ opacity: 0, y: 4, stagger: 0.025, duration: 0.14 },
			0.12,
		)
		.fromTo(dot, { ...row, opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.58)
		.to(
			entries.slice(1),
			{ opacity: 0, y: 10, stagger: 0.04, duration: 0.18 },
			0.7,
		)
		.to(
			dot,
			{
				width: day.width,
				height: day.height,
				x: row.x,
				y: row.y + (row.height - day.height) / 2,
				backgroundColor: "#e8a4bd",
				duration: 0.21,
			},
			0.77,
		)
		.to(dot, { x: day.x, y: day.y, duration: 0.24 }, 0.98)
		.to(dot, { opacity: 0, duration: 0.1 }, 1.22)
		.from(
			tiles,
			{
				scale: 0.76,
				opacity: 0,
				duration: 0.14,
				stagger: { amount: 0.18, from: tiles.indexOf(today) },
			},
			0.96,
		);
	const due = all(deck, ".month .amber");
	if (due.length)
		t.from(due, { scale: 0, stagger: { amount: 0.09 }, duration: 0.13 }, 1.24);

	// Carry an entire week into the chart. If it straddles two months,
	// the off-screen dates enter from their weekday columns.
	bars.forEach((bar, i) => {
		const matching = tiles.find((day) => day.dataset.day === bar.dataset.day);
		const weekday = (new Date(bar.dataset.day + "T00:00Z").getUTCDay() + 6) % 7;
		const start = box(matching ?? tiles[weekday]);
		const end = box(one(bar, "i"));
		const cell = shape("week-transfer");
		const at = 1.69 + i * 0.025;
		t.fromTo(cell, { ...start, opacity: 0 }, { opacity: 1, duration: 0.09 }, at)
			.to(
				cell,
				{
					x: end.x,
					y: end.y + end.height - 10,
					width: end.width,
					height: 10,
					duration: 0.24,
				},
				at + 0.09,
			)
			.to(
				cell,
				{
					y: end.y + end.height - Math.max(4, end.height),
					height: Math.max(4, end.height),
					duration: 0.16,
				},
				at + 0.33,
			)
			.to(cell, { opacity: 0, duration: 0.1 }, at + 0.49);
		const num = one(bar, "b");
		t.from(
			num,
			{ textContent: 0, snap: { textContent: 1 }, duration: 0.16 },
			at + 0.37,
		);
	});
	t.from(
		bars,
		{ scaleY: 0.03, transformOrigin: "bottom", duration: 0.24, stagger: 0.018 },
		2,
	)
		.from(dial, { scale: 0.65, opacity: 0, duration: 0.18 }, 2.12)
		.from(
			dial.querySelector("circle:last-child"),
			{ strokeDashoffset: 100, duration: 0.28 },
			2.13,
		)
		.to(
			bars,
			{
				scaleY: 0.03,
				transformOrigin: "bottom",
				opacity: 0.2,
				stagger: 0.014,
				duration: 0.23,
			},
			2.67,
		);
	const ring = shape("award-transfer");
	const target = box(
		one(deck, '.demo-awards [aria-pressed="true"] .badge-art'),
	);
	t.fromTo(
		ring,
		{ ...box(dial), opacity: 0 },
		{ opacity: 1, scale: 1.14, duration: 0.15 },
		2.67,
	)
		.to(
			ring,
			{
				...target,
				scale: 0.95,
				rotation: 45,
				borderRadius: "24%",
				duration: 0.34,
			},
			2.82,
		)
		.to(ring, { opacity: 0, scale: 1.22, duration: 0.13 }, 3.16)
		.from(
			awards,
			{ scale: 0.65, y: 10, opacity: 0, stagger: 0.028, duration: 0.19 },
			3,
		)
		.fromTo(
			one(deck, '.demo-awards [aria-pressed="true"]'),
			{ "--shine": "-120%" },
			{ "--shine": "120%", ease: "none", duration: 0.36 },
			3.28,
		);
}

function community(t: Track, deck: HTMLElement, fx: HTMLElement) {
	const box = geometry(deck);
	const profile = one(deck, '[data-scene="Profile"] .profile-mark');
	const origin = box(profile);
	const people = all(deck, ".person");
	const scores = all(deck, ".board-row");
	t.from(
		profile.querySelectorAll("path"),
		{
			scale: 0.1,
			opacity: 0,
			transformOrigin: "center",
			stagger: 0.012,
			duration: 0.16,
		},
		0,
	).from(
		all(deck, ".practice-numbers strong").slice(0, 2),
		{ textContent: 0, snap: { textContent: 1 }, duration: 0.29 },
		0.04,
	);
	// Travel on a separate, inert layer so the two panels never print over one another.
	people.forEach((person, i) => {
		const mark = one(person, ".profile-mark");
		const dest = box(mark);
		const copy = document.createElement("i");
		copy.append(mark.cloneNode(true));
		fx.append(copy);
		t.fromTo(
			copy,
			{ ...origin, opacity: 0, scale: 0.7 },
			{ opacity: 1, scale: 1, duration: 0.08 },
			0.76 + i * 0.01,
		)
			.to(
				copy,
				{
					x: dest.x,
					y: dest.y,
					width: dest.width,
					height: dest.height,
					rotation: 0,
					duration: 0.27,
				},
				0.825 + i * 0.01,
			)
			.to(copy, { opacity: 0, duration: 0.1 }, 1.13 + i * 0.024)
			.from(mark, { opacity: 0, duration: 0.1 }, 1.13 + i * 0.024)
			.from(
				person.querySelectorAll("strong,small,button"),
				{ opacity: 0, x: 12, duration: 0.17 },
				1 + i * 0.043,
			);
	});
	scores.forEach((score, i) => {
		const person = people.find(
			(node) => node.dataset.handle === score.dataset.handle,
		);
		const name = one(score, "strong");
		const bar = one(score, "span");
		if (person) {
			const src = box(one(person, "strong"));
			const button = box(one(person, "button"));
			const track = box(bar);
			const label = document.createElement("b");
			label.dataset.label = "@" + score.dataset.handle;
			const stripe = document.createElement("i");
			stripe.className = "rank-transfer";
			fx.append(label, stripe);
			const dest = box(name);
			t.fromTo(
				label,
				{ x: src.x, y: src.y, opacity: 0 },
				{ opacity: 1, duration: 0.12 },
				1.84,
			)
				.to(label, { x: dest.x, y: dest.y, duration: 0.23 }, 1.94)
				.to(label, { opacity: 0, duration: 0.1 }, 2.16)
				.from(name, { opacity: 0, duration: 0.1 }, 2.16)
				.fromTo(
					stripe,
					{ ...button, opacity: 0 },
					{ opacity: 0.85, duration: 0.12 },
					1.82,
				)
				.to(stripe, { ...track, duration: 0.27 }, 1.92)
				.to(stripe, { opacity: 0, duration: 0.14 }, 2.16);
		} else t.from(score, { opacity: 0, y: 14, duration: 0.27 }, 2);
		t.from(
			score.querySelectorAll("small"),
			{ opacity: 0, y: -5, duration: 0.14 },
			2.14 + i * 0.024,
		).from(
			one(score, "i"),
			{ scaleX: 0, transformOrigin: "left", duration: 0.26 },
			2.12 + i * 0.032,
		);
	});
} // The key and the closing stripe travel with the section edges.
// There are no wheel or touch handlers, and the page is never scroll-locked.
function edges(root: HTMLElement, stage: HTMLElement) {
	const top = () => one(root.closest(".landing")!, ".site-head").offsetHeight;
	const content = one(root, ".folio");
	const surface = one(root, ".rose-surface");
	const key = one(root, ".handoff-key");
	const lines = all(root, ".closing-bars i");
	const enter = gsap.timeline({
		scrollTrigger: {
			trigger: root,
			start: "top bottom",
			end: () => "top " + top(),
			scrub: true,
			invalidateOnRefresh: true,
		},
	});
	enter
		.fromTo(
			key,
			{
				y: () => -stage.offsetHeight * 0.38,
				rotation: -19,
				scale: 0.62,
				opacity: 0,
			},
			{
				y: () => -stage.offsetHeight * 0.26,
				rotation: 0,
				scale: 1.06,
				opacity: 1,
				duration: 0.35,
			},
		)
		.to(
			key,
			{ scale: 0.83, y: () => -stage.offsetHeight * 0.19, duration: 0.11 },
			0.35,
		)
		.fromTo(
			surface,
			{
				scaleX: 0,
				scaleY: 0,
				borderRadius: 100,
				y: () => -stage.offsetHeight * 0.19,
			},
			{
				scaleX: 1,
				scaleY: 1,
				borderRadius: 0,
				y: 0,
				duration: 0.35,
				ease: "power2.inOut",
			},
			0.4,
		)
		.to(key, { scale: 1.25, opacity: 0, duration: 0.16 }, 0.47)
		.from(content, { opacity: 0, y: 25, duration: 0.22 }, 0.64)
		.to({ hold: 0 }, { hold: 1, duration: 0.14 }, 0.86);

	const leave = gsap.timeline({
		scrollTrigger: {
			trigger: root,
			start: () => "bottom " + (top() + stage.offsetHeight),
			end: () => "bottom " + top(),
			scrub: true,
			invalidateOnRefresh: true,
		},
	});
	const bounds = stage.getBoundingClientRect();
	const ranks = all(stage, ".board-row span");
	lines.forEach((line, i) => {
		const rect = ranks[i]?.getBoundingClientRect();
		const y = rect ? rect.top - bounds.top - 0.5 * bounds.height : i * 32;
		leave.fromTo(
			line,
			{
				opacity: 0,
				x: rect?.x ?? 0,
				y,
				scaleX: (rect?.width ?? 60) / bounds.width,
			},
			{ opacity: 1, x: 0, scaleX: 1, duration: 0.17, ease: "power2.inOut" },
			0.024 * i,
		);
	});
	leave
		.to(
			all(root, ".duo-copy,.network-example"),
			{ opacity: 0, duration: 0.21 },
			0.09,
		)
		.to(lines, { y: 0, duration: 0.12 }, 0.18)
		.to(
			lines[1],
			{ scaleY: () => stage.offsetHeight / 4.9, duration: 0.29 },
			0.3,
		)
		.to({ hold: 0 }, { hold: 1, duration: 0.41 }, 0.59);
}
export function connectStory(
	root: HTMLElement,
	count: number,
	distance: number,
	select: (index: number) => void,
	preview: (step: number) => void,
): StoryDriver {
	const social = root.id === "community";
	const stage = one(root, ".story-stage");
	const deck = one(root, ".story-deck");
	const panels = all(deck, ".sample-view");
	const tabs = all(root, ".story-tabs button");
	const header = one(root.closest(".landing")!, ".site-head");
	const fx = document.createElement("div");
	fx.className = "story-fx";
	fx.setAttribute("aria-hidden", "true");
	deck.append(fx);
	let scenes: gsap.Context;
	let timeline: gsap.core.Timeline;
	let index = -1,
		phase = -1;
	let refreshing = 0;
	const lead = stage.offsetHeight * 0.46;
	const playhead = { time: 0 };
	const paint = () => {
		const { time } = playhead;
		const next = Math.min(count - 1, Math.floor(time));
		if (index !== next) {
			if (index >= 0 && panels[index].contains(document.activeElement))
				tabs[next].focus({ preventScroll: true });
			index = next;
			select(index);
		}
		const step = time < 0.61 ? 0 : time < 1.54 ? 1 : 2;
		if (social && phase !== step) {
			phase = step;
			preview(step);
		}
		timeline.time(time);
		panels.forEach((el, i) => {
			const opacity = clamp(
				Math.min(i === 0 ? 1 : (time - i) / 0.15, (i + 1 - time) / 0.16),
			);
			el.style.opacity = String(opacity);
			el.style.visibility = opacity ? "visible" : "hidden";
			tabs[i].style.setProperty("--fill", String(clamp((time - i) * 1.2)));
		});
	};
	// Don't let a stopped wheel or swipe strand a card between two panels.
	// Only ease the artwork through that interval. Native scrolling stays 1:1.
	const glide = gsap.quickTo(playhead, "time", {
		duration: 0.36,
		ease: "power1.out",
		onUpdate: paint,
	});
	const move = (progress: number, immediate = false) => {
		const pixels = progress * (distance + lead) - lead;
		const ratio = Math.max(0, pixels / distance);
		const time = 0.36 * clamp(1 + pixels / lead) + ratio * (count - 0.56);
		const scene = Math.floor(time);
		const target =
			scene +
			gsap.utils.clamp(
				scene === 0 ? 0 : 0.32,
				scene === count - 1 ? 1 : 0.73,
				time - scene,
			);
		if (immediate || Math.abs(playhead.time - target) > 1) {
			glide.tween.pause();
			playhead.time = target;
			paint();
		} else glide(target);
	};
	const build = () => {
		scenes?.revert();
		fx.replaceChildren();
		scenes = gsap.context(() => {
			timeline = gsap.timeline({
				paused: true,
				defaults: { ease: "power2.inOut" },
			});
			timeline.to({ value: 0 }, { value: 1, duration: count }, 0);
			if (social) {
				community(timeline, deck, fx);
				timeline.to(
					one(root, ".signal"),
					{ rotation: 35, scale: 0.92, duration: count, ease: "none" },
					0,
				);
			} else journal(timeline, deck, fx);
		}, root);
	};
	build();
	const trigger = ScrollTrigger.create({
		trigger: root,
		start: () => "top " + (header.offsetHeight + lead),
		end: "+=" + (distance + lead),
		onUpdate: (self) => move(self.progress),
		onRefresh: (self) => move(self.progress, true),
	});
	move(trigger.progress, true);
	const trim = gsap.context(() => {
		if (social) edges(root, stage);
	}, root);
	const measure = () => {
		cancelAnimationFrame(refreshing);
		refreshing = requestAnimationFrame(() => {
			build();
			paint();
		});
	};
	// Calendar navigation and selecting a badge can move a destination without
	// resizing the outer card. Re-read it once, never on every scroll frame.
	const mutations = new MutationObserver(measure);
	for (const node of all(deck, ".month,.demo-awards"))
		mutations.observe(node, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["aria-pressed"],
		});
	return {
		go(i) {
			const time = i + 0.4;
			window.scrollTo({
				top: trigger.start + lead + ((time - 0.36) / (count - 0.56)) * distance,
				behavior: "smooth",
			});
		},
		measure,
		dispose() {
			mutations.disconnect();
			cancelAnimationFrame(refreshing);
			glide.tween.kill();
			trigger.kill();
			trim.revert();
			scenes.revert();
			fx.remove();
			for (const panel of panels) {
				panel.style.removeProperty("opacity");
				panel.style.removeProperty("visibility");
			}
			for (const tab of tabs) tab.style.removeProperty("--fill");
		},
	};
}
