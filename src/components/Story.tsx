import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Chapter, Decode } from "./Decode";
import { Signal } from "./KeyMotion";
import type { StoryDriver } from "./storyMotion";
import "./story.css";

export type Scene = { name: string; description: string; panel: ReactNode };
const canMove = () =>
	globalThis.matchMedia?.("(prefers-reduced-motion: no-preference)").matches ??
	false;

export function Story({
	id,
	scenes,
	revision,
	onPreview,
}: {
	id: "journal" | "community";
	scenes: Scene[];
	revision: string;
	onPreview?: (step: number) => void;
}) {
	const social = id === "community";
	const section = useRef<HTMLElement>(null);
	const driver = useRef<StoryDriver | null>(null);
	const preview = useRef(onPreview);
	const [current, show] = useState(0);
	const [motion, enable] = useState(canMove);
	useLayoutEffect(() => {
		preview.current = onPreview;
	}, [onPreview]);
	useLayoutEffect(() => {
		const pref = window.matchMedia?.("(prefers-reduced-motion: no-preference)");
		if (!pref) return;
		function update() {
			enable(canMove());
		}
		pref.addEventListener("change", update);
		return () => pref.removeEventListener("change", update);
	}, []);
	useLayoutEffect(() => {
		const root = section.current;
		if (!root || !motion) return;
		let disposed = false;
		const count = scenes.length;
		const folio = root.querySelector<HTMLElement>(".folio")!;
		const space = root.querySelector<HTMLElement>(".story-space")!;
		let size = "";
		let loading = false;
		let installed: typeof import("./storyMotion") | undefined;
		const layout = () => {
			const height = space.offsetHeight;
			const fits = folio.offsetHeight + 24 <= height;
			const next = [
				height,
				root.offsetWidth,
				folio.offsetHeight,
				!!installed,
			].join("/");
			if (size === next) return;
			size = next;
			driver.current?.dispose();
			driver.current = null;
			const oldHeight = root.offsetHeight;
			const wasAbove = root.getBoundingClientRect().bottom <= 0;
			if (fits) {
				if (!loading) {
					loading = true;
					import("./storyMotion")
						.then((module) => {
							if (disposed) return;
							installed = module;
							layout();
						})
						.catch(() => {
							if (!disposed) enable(false);
						});
				}
				const distance = Math.round(
					Math.min(height * 0.77, root.offsetWidth <= 800 ? 485 : 620) * count,
				);
				root.style.setProperty("--travel", distance + "px");
				root.setAttribute("data-sticky", "");
				if (installed)
					driver.current = installed.connectStory(
						root,
						count,
						distance,
						show,
						(step) => preview.current?.(step),
					);
			} else {
				root.removeAttribute("data-sticky");
				root.style.removeProperty("--travel");
			}
			if (wasAbove && oldHeight !== root.offsetHeight)
				window.scrollBy({
					top: root.offsetHeight - oldHeight,
					behavior: "instant",
				});
			installed?.refreshStories();
		};
		if (!window.ResizeObserver) {
			enable(false);
			return;
		}
		let frame = 0;
		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(layout);
		});
		observer.observe(folio);
		observer.observe(space);
		layout();

		return () => {
			disposed = true;
			observer.disconnect();
			cancelAnimationFrame(frame);
			driver.current?.dispose();
			driver.current = null;
			root.removeAttribute("data-sticky");
			root.style.removeProperty("--travel");
			installed?.refreshStories();
		};
	}, [motion, scenes.length]);
	// Changes to the real sample can move a date, a row, or the selected award.
	useLayoutEffect(() => {
		driver.current?.measure();
	}, [revision]);

	const tabs = (
		<div
			role="group"
			className="section-tabs story-tabs"
			aria-label={social ? "Community demo" : "Journal demo"}
		>
			{scenes.map(({ name }, index) => (
				<button
					type="button"
					key={name}
					aria-pressed={current === index}
					onClick={() => {
						if (driver.current) driver.current.go(index);
						else show(index);
					}}
				>
					{name}
					<span className="story-track" aria-hidden="true" />
				</button>
			))}
		</div>
	);
	const deck = (
		<div className="story-deck">
			{scenes.map(
				({ name, panel }, index) =>
					(motion || index === current) && (
						<div
							className={"sample-view" + (social ? " people" : "")}
							key={name}
							data-scene={name}
							inert={current !== index}
							aria-hidden={current !== index}
						>
							{panel}
						</div>
					),
			)}
		</div>
	);
	const heading = (
		<>
			<h2>
				<Decode>Practice</Decode>{" "}
				<em>
					<Decode>{social ? "together." : "history."}</Decode>
				</em>
			</h2>
			<p className="story-copy" key={current}>
				{scenes[current].description}
			</p>
		</>
	);
	return (
		<section
			ref={section}
			id={id}
			className={
				"spread-section story " + (social ? "focus-rose" : "practice-story")
			}
		>
			<div className="story-space" aria-hidden="true" />
			<div className="story-stage">
				{social && (
					<>
						<div className="rose-surface" aria-hidden="true" />
						<div className="handoff-key" aria-hidden="true" />
					</>
				)}
				<div className={"folio" + (social ? " duo" : "")}>
					{social ? (
						<>
							<div className="duo-copy">
								<Chapter number="03" label="Community" />
								{heading}
								<Signal variant={motion ? 0 : current} />
							</div>
							<div className="network-example">
								{tabs}
								{deck}
							</div>
						</>
					) : (
						<>
							<Chapter number="02" label="Your journal" />
							<div className="lead-pair">{heading}</div>
							<div className="journal-workbench">
								{tabs}
								{deck}
							</div>
						</>
					)}
				</div>
				{social && (
					<div className="closing-bars" aria-hidden="true">
						<i />
						<i />
						<i />
					</div>
				)}
			</div>
		</section>
	);
}
