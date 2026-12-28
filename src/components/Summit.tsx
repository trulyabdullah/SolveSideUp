import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowDown, MoveHorizontal, Pause, Play } from "lucide-react";
import { portion, smooth, useScrollMotion } from "./scrollMotion";
import { orbitRenderer } from "./practiceOrbit";
import summit from "../summit.webp";

function foldScene(root: HTMLElement) {
	const stage = root.querySelector<HTMLElement>(".pitch")!;
	let previous = -1;
	return {
		paint() {
			const travel = root.offsetHeight - stage.offsetHeight;
			const progress =
				travel > 0 ? portion(-root.getBoundingClientRect().top / travel) : 0;
			if (progress === previous) return;
			previous = progress;
			stage.style.setProperty("--exit", smooth(progress).toFixed(4));
		},
		reset() {
			stage.style.removeProperty("--exit");
		},
	};
}

function PracticeOrbit() {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [playing, play] = useState(
		() => !matchMedia("(prefers-reduced-motion: reduce)").matches,
	);
	const [rotation, rotate] = useState(0);
	const running = useRef(playing);
	useLayoutEffect(() => {
		const el = canvas.current!;
		const ctx = el.getContext("2d");
		if (!ctx) return;
		const draw = orbitRenderer(ctx);
		const media = matchMedia("(prefers-reduced-motion: reduce)");
		let time = 0,
			last = 0,
			turn = 0,
			pitch = 0,
			velocity = 0,
			frame = 0,
			visible = false;
		let drag: { id: number; x: number; y: number } | undefined;
		const schedule = () => {
			if (!frame && visible && !document.hidden)
				frame = requestAnimationFrame(render);
		};
		function render(now: number) {
			frame = 0;
			const delta = Math.min(0.05, (now - last) / 1000);
			if (!drag && running.current) {
				time += delta;
				turn += (0.2 + velocity) * delta;
				velocity *= Math.exp(-4 * delta);
				pitch *= Math.exp(-3 * delta);
			}
			last = now;
			draw(turn, pitch + 0.085 * Math.sin(time), time);
			if (running.current) schedule();
		}
		function resize() {
			const size = Math.min(
				1400,
				Math.round(el.clientWidth * Math.min(2, devicePixelRatio)),
			);
			// Draw immediately after a resize clears the bitmap. A paused globe
			// can't rely on another animation frame to fill it back in.
			if (size && (el.width !== size || el.height !== size)) {
				el.width = el.height = size;
				draw(turn, pitch + 0.085 * Math.sin(time), time);
			}
		}
		function grab(e: PointerEvent) {
			if (!e.isPrimary || e.button !== 0) return;
			el.setPointerCapture(e.pointerId);
			drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
			velocity = 0;
		}
		function move(e: PointerEvent) {
			if (!drag || drag.id !== e.pointerId) return;
			const dx = ((e.clientX - drag.x) * 6) / el.clientWidth;
			turn += dx;
			pitch = Math.max(
				-0.8,
				Math.min(0.8, pitch + ((e.clientY - drag.y) * 4) / el.clientWidth),
			);
			velocity = Math.max(-6, Math.min(6, dx * 34));
			drag.x = e.clientX;
			drag.y = e.clientY;
			schedule();
		}
		function publish() {
			rotate(Math.round((360 + (((turn * 180) / Math.PI) % 360)) % 360) % 360);
		}
		function release() {
			drag = undefined;
			publish();
		}
		function nudge(e: KeyboardEvent) {
			if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
			e.preventDefault();
			running.current = false;
			play(false);
			velocity = 0;
			if (e.key === "Home") turn = 0;
			else if (e.key === "End") turn = (359 * Math.PI) / 180;
			else turn += (Math.PI / 9) * (e.key === "ArrowRight" ? 1 : -1);
			publish();
			schedule();
		}
		function pause() {
			if (media.matches) {
				running.current = false;
				play(false);
				velocity = 0;
				schedule();
			}
		}
		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) schedule();
			else {
				cancelAnimationFrame(frame);
				frame = 0;
			}
		});
		observer.observe(el);
		const sizeWatcher = new ResizeObserver(resize);
		sizeWatcher.observe(el);
		resize();
		const events = new AbortController();
		const options = { signal: events.signal };
		document.addEventListener("visibilitychange", schedule, options);
		media.addEventListener("change", pause, options);
		el.addEventListener("pointerdown", grab, options);
		el.addEventListener("pointermove", move, options);
		el.addEventListener("lostpointercapture", release, options);
		el.addEventListener("keydown", nudge, options);
		el.addEventListener("focus", publish, options);
		el.addEventListener("orbitplay", schedule, options);
		return () => {
			events.abort();
			cancelAnimationFrame(frame);
			sizeWatcher.disconnect();
			observer.disconnect();
		};
	}, []);
	return (
		<>
			<div className="orbit">
				<canvas
					ref={canvas}
					role="slider"
					aria-label="Rotate the problem globe"
					aria-valuemin={0}
					aria-valuemax={359}
					aria-valuenow={rotation}
					aria-valuetext={rotation + " degrees"}
					tabIndex={0}
				/>
			</div>
			<div className="orbit-options">
				<span>
					<MoveHorizontal /> Drag to spin
				</span>
				<button
					aria-label={playing ? "Pause orbit" : "Play orbit"}
					onClick={() => {
						running.current = !playing;
						play(!playing);
						canvas.current?.dispatchEvent(new Event("orbitplay"));
					}}
				>
					{playing ? <Pause /> : <Play />}
				</button>
			</div>
		</>
	);
}

export function Summit({ signIn }: { signIn: ReactNode }) {
	const ref = useScrollMotion(foldScene);
	return (
		<section id="start" className="summit" ref={ref}>
			<div className="pitch">
				<img className="summit-art" src={summit} alt="" fetchPriority="high" />
				<h1>
					<span>Solve.</span> <span>Recall.</span>
				</h1>
				<div className="pitch-copy">
					<p>
						Forgetting problems you’ve solved? Log them from any coding site,
						get spaced reviews and track progress with friends.
					</p>
					<div className="hero-actions">{signIn}</div>
					<small>
						By signing in you agree to the <Link to="/terms">Terms</Link>.{" "}
						<Link to="/consent">Privacy & consent</Link>
					</small>
				</div>
				<PracticeOrbit />
				<a className="descend" href="#play">
					<ArrowDown /> Play Two Sum
				</a>
			</div>
		</section>
	);
}
