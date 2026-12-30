import { useEffect, useRef, useState, type CSSProperties } from "react";
import { heatColor, estimateHeat, spectrum } from "../domain/heat";
export const lessMotion = () =>
	!!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const tint = (value: number) =>
	({ "--heat": heatColor(value) }) as CSSProperties;
export function Heat({ value, grade, duration = 520 }: {
	value: number;
	grade?: string;
	duration?: number;
}) {
	const [reading, set] = useState(value);
	useEffect(() => {
		if (!grade || lessMotion()) {
			set(!grade ? value : grade === "solved" ? 100 : 0);
			return;
		}
		const start = performance.now(),
			goal = grade === "solved" ? 100 : 0;
		let id = 0;
		function draw(now: number) {
			const t = Math.max(0, Math.min(1, (now - start) / duration));
			set(value + (goal - value) * (1 - Math.pow(1 - t, 3)));
			if (t < 1) id = requestAnimationFrame(draw);
		}
		id = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(id);
	}, [value, grade, duration]);
	return (
		<span
			className="heat-meter"
			style={tint(reading)}
			title="Heat estimate from practice dates"
		>
			<strong>{Math.round(reading)}</strong>
			<span>
				<i style={{ transform: "scaleX(" + reading / 100 + ")" }} />
			</span>
		</span>
	);
}

// Same exponential model as Today, with a seven-day interval for the illustration.
const interval = 7;
const horizon = 30;
const presets = [[1, "Yesterday"], [7, "Last week"], [30, "Last month"]] as const;
const curveY = (day: number) => 19 + 244 * (1 - estimateHeat(day, interval) / 100);
const path = (offset: number) =>
	Array.from({ length: 141 }, (_, i) => {
		const t = i / 140;
		const y = curveY(t * horizon) +
			offset * (0.18 + Math.sin(t * 3.13) ** 2) * Math.pow(1 - t, 0.36);
		return (i ? "L" : "M") + i * 10 + " " + y.toFixed(2);
	}).join(" ");
const trace = path(0);
const lines = Array.from({ length: 34 }, (_, i) => (
	<path key={i} d={path((i + 1) * 3.1)} strokeOpacity={0.64 - i * 0.017} />
));

export function CoolingCurve({ grade }: { grade?: string }) {
	const [day, seek] = useState(interval);
	const [selected, select] = useState(interval);
	const value = estimateHeat(day, interval);
	const x = day / horizon * 100;
	const y = curveY(day) / 300 * 100;
	const ref = useRef<HTMLDivElement>(null);
	const frame = useRef(0);
	const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
	useEffect(() => () => cancelAnimationFrame(frame.current), []);

	function choose(next: number, animate = false) {
		cancelAnimationFrame(frame.current);
		select(next);
		if (!animate || day === next || lessMotion()) {
			seek(next);
			return;
		}
		const start = performance.now();
		function move(now: number) {
			const t = lessMotion() ? 1 : Math.min(1, Math.max(0, now - start) / 360);
			// Interpolate time so the marker follows the exponential curve.
			seek(next + (day - next) * (1 - t) ** 3);
			if (t < 1) frame.current = requestAnimationFrame(move);
		}
		frame.current = requestAnimationFrame(move);
	}
	function inspect(clientX: number, commit = false) {
		const rect = ref.current!.getBoundingClientRect();
		const next = Math.min(horizon, Math.max(0,
			Math.round(horizon * (clientX - rect.left) / rect.width),
		));
		cancelAnimationFrame(frame.current);
		seek(next);
		if (commit) select(next);
	}
	const labelDay = Math.round(day);
	return (
		<figure className="cooling" aria-label="Illustrative heat curve">
			<figcaption>
				<span>Heat estimate <b> / Illustrative curve</b></span>
				<span>7-day review interval</span>
			</figcaption>
			<div className="curve-controls">
				<strong id="curve-question">When did you last solve it?</strong>
				<div role="group" aria-labelledby="curve-question">
					{presets.map(([days, label]) => (
						<button
							key={days}
							type="button"
							aria-pressed={selected === days}
							onClick={() => choose(days, true)}
						>
							{label}
						</button>
					))}
				</div>
				<span role="status" className="visually-hidden">
					Day {selected}, heat {Math.round(estimateHeat(selected, interval))}
				</span>
			</div>
			<div
				className="scope-plot"
				tabIndex={0}
				role="slider"
				aria-label="Days since practice"
				aria-valuenow={labelDay}
				aria-valuemin={0}
				aria-valuemax={horizon}
				aria-valuetext={labelDay + (labelDay === 1 ? " day" : " days") + ", heat " + Math.round(value)}
				ref={ref}
				onKeyDown={(e) => {
					const keys: Record<string, number> = {
						Home: 0, End: horizon,
						ArrowLeft: labelDay - 1, ArrowDown: labelDay - 1,
						ArrowRight: labelDay + 1, ArrowUp: labelDay + 1,
					};
					if (!Object.hasOwn(keys, e.key)) return;
					e.preventDefault();
					choose(Math.max(0, Math.min(horizon, keys[e.key])));
				}}
				onPointerDown={(e) => {
					if (!e.isPrimary || e.button !== 0) return;
					drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
					e.currentTarget.setPointerCapture(e.pointerId);
					if (e.pointerType === "mouse") inspect(e.clientX, true);
				}}
				onPointerMove={(e) => {
					const start = drag.current;
					if (!start) {
						if (e.pointerType === "mouse") inspect(e.clientX);
						return;
					}
					if (start.id !== e.pointerId) return;
					const dx = Math.abs(e.clientX - start.x);
					if (!start.moved && dx < Math.max(5, Math.abs(e.clientY - start.y))) return;
					start.moved = true;
					inspect(e.clientX, true);
				}}
				onPointerUp={(e) => {
					const start = drag.current;
					if (start?.id !== e.pointerId) return;
					if (start.moved || Math.abs(e.clientY - start.y) < 5) inspect(e.clientX, true);
					drag.current = null;
				}}
				onLostPointerCapture={() => { drag.current = null; }}
				onPointerLeave={(e) => {
					if (e.pointerType === "mouse" && !drag.current) choose(selected);
				}}
			>
				<svg
					viewBox="0 0 1400 300"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<defs>
						<linearGradient id="temperature">
							{[...spectrum].reverse().map((color, i) => (
								<stop
									key={i}
									offset={[0, 0.11, interval / horizon, 0.5, 1][i]}
									stopColor={color}
								/>
							))}
						</linearGradient>
					</defs>
					<g stroke="url(#temperature)" fill="none" className="traces">
						{lines}
						<path d={trace} strokeWidth="3" vectorEffect="non-scaling-stroke" />
					</g>
				</svg>
				<span className="due-rule" style={{left: interval / horizon * 100 + "%"}}>Review due</span>
				<div className="cursor-line" style={{ transform: "translateX(" + x + "%)", ...tint(value) }}>
					<div style={{ transform: "translateY(" + y + "%)" }}>
						<i />
						<strong className={x > 64 ? "before" : x < 13 ? "early" : ""}>
							HEAT {Math.round(value)}
							<small>DAY {labelDay}</small>
						</strong>
					</div>
				</div>
			</div>
			<div className="time-axis">
				{[0, 7, 14, 21, horizon].map((n) => (
					<span key={n} style={{left: n / horizon * 100 + "%"}}>
						{n === 0 ? "Solved" : <><span>Day </span>{n}</>}
					</span>
				))}
			</div>
			<p>
				{grade === "solved"
					? "Recalled. Heat returns to 100 after an independent review."
					: grade === "need_help"
						? "Needed help. The queue marks this problem for another try."
						: "Heat starts at 100 and reaches 50 on the due date. It’s a guide based on dates, not a memory test."}
			</p>
		</figure>
	);
}

// Draw a single field of square samples. Scroll moves the same samples
// from a pair of interlocked loops into type and then ranking traces.
export function SignalField() {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current!,
			ctx = canvas.getContext("2d", { willReadFrequently: true });
		if (!ctx) return;
		const mq = matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0,
			points: number[][] = [],
			width = 0,
			height = 0;
		const build = () => {
			width = canvas.clientWidth;
			height = canvas.clientHeight;
			if (!width || !height) return;
			const scale = Math.min(devicePixelRatio, 2);
			canvas.width = width * scale;
			canvas.height = height * scale;
			ctx.setTransform(scale, 0, 0, scale, 0, 0);
			ctx.font =
				"800 " +
				Math.floor(Math.min(width / 5.5, height * 0.84)) +
				'px "Archivo Variable",sans-serif';
			ctx.textBaseline = "middle";
			ctx.textAlign = "center";
			ctx.fillStyle = "white";
			ctx.fillText("TOGETHER", width / 2, height * 0.52, width * 0.96);
			const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
			const step = width > 700 ? 5 : 2;
			points = [];
			for (let x = 0; x < width; x += step)
				for (let y = 0; y < height; y += step)
					if (
						pixels.data[
							4 *
								(Math.floor(y * scale) * pixels.width + Math.floor(x * scale)) +
								3
						] > 100
					)
						points.push([x, y]);
			points.forEach((point, i) => {
				const t = i / points.length,
					side = t < 0.5 ? -1 : 1,
					angle = t * 4 * Math.PI;
				// Each link is a tilted, elongated loop with a constant-width band.
				const radius = (0.13 + (0.08 * ((i * 137) % 89)) / 89) * height;
				const shaft = Math.min(width * 0.14, height * 0.54),
					cos = Math.cos(angle);
				const along =
					side * shaft +
					shaft * 0.63 * Math.max(-1, Math.min(1, cos * 2.5)) +
					radius * cos;
				const across = Math.sin(angle) * radius;
				const row = i % 5;
				point.push(
					width * 0.5 + along * 0.96 + across * 0.28,
					height * 0.5 + across * 0.96 - along * 0.28,
					t * width,
					(0.14 + row * 0.18) * height -
						Math.sin(t * 7 + row * 0.85) * height * 0.11 +
						(i % 13) * 0.67,
				);
			});
			paint();
		};
		function paint() {
			frame = 0;
			if (!ctx || !width) return;
			const top = canvas.getBoundingClientRect().top;
			// Reserve time for the whole link, word and chart to be visible.
			const travel = Math.max(innerHeight - height, innerHeight * 0.7);
			const t = mq.matches || innerHeight < 420 ? 0.5 : 1 - top / travel;
			const ease = (p: number) => {
				const u = Math.min(1, Math.max(0, p));
				return u * u * (3 - 2 * u);
			};
			const a = ease((t - 0.035) / 0.39),
				b = ease((t - 0.67) / 0.29);
			ctx.clearRect(0, 0, width, height);
			const size = width > 700 ? 4 : 1.65;
			points.forEach(([x, y, left, up, right, down], i) => {
				const dx = (left * (1 - a) + x * a) * (1 - b) + right * b,
					dy = (up * (1 - a) + y * a) * (1 - b) + down * b;
				ctx.fillStyle =
					spectrum[Math.min(4, Math.floor((i * 5) / points.length))];
				ctx.fillRect(dx, dy, size, size);
			});
		}
		function request() {
			if (
				!frame &&
				!mq.matches &&
				canvas.getBoundingClientRect().top < innerHeight &&
				canvas.getBoundingClientRect().bottom > 0
			)
				frame = requestAnimationFrame(paint);
		}
		const observer = new ResizeObserver(build);
		observer.observe(canvas);
		addEventListener("scroll", request, { passive: true });
		addEventListener("resize", request);
		mq.addEventListener("change", paint);
		let alive = true;
		document.fonts.ready.then(() => {
			if (alive) build();
		});
		return () => {
			alive = false;
			observer.disconnect();
			removeEventListener("scroll", request);
			removeEventListener("resize", request);
			mq.removeEventListener("change", paint);
			cancelAnimationFrame(frame);
		};
	}, []);
	return <canvas ref={ref} className="signal-field" aria-hidden="true" />;
}
