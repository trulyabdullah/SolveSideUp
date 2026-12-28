// An orthographic projection in units of one sphere radius. The front
// hemisphere faces +z. Draw the far half of each orbit before the globe.
type Context = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
const { sin, cos } = Math;
const colors = [
	"#214649",
	"#2e7168",
	"#45ad94",
	"#7efcce",
	"#edffda",
	"#d2b6ff",
];
const titles =
	"TWO SUM   /   BINARY SEARCH   /   COIN CHANGE   /   MERGE INTERVALS   /   ";
export const orbitSpan = 3.64;

function makeTiles() {
	const tiles = [];
	for (let row = 1; row < 45; row++) {
		const phi = (row / 46) * Math.PI;
		const y = -cos(phi),
			width = sin(phi);
		const count = Math.round(width * 92);
		for (let i = 0; i < count; i++) {
			const a = (tau * i) / count;
			// A repeatable distribution of activity across the surface.
			const field =
				cos(6 * a + phi * 4) + sin(11 * a - 5 * phi) + cos(phi * 13 + a * 3);
			const value = (1 + sin(i * 94.7 + row * 7.18 + cos(17 * i * row))) / 2;
			const level = Math.floor(field * 0.75 + value * 3.35);
			if (level < 0) continue;
			tiles.push({ x: sin(a) * width, z: cos(a) * width, y, level });
		}
	}
	return tiles;
}

function halo(ctx: Context, x: number, y: number, r: number, color: string) {
	const g = ctx.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, color);
	g.addColorStop(1, color + "00");
	ctx.fillStyle = g;
	ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function ribbon(ctx: Context, angle: number, front: boolean) {
	ctx.save();
	ctx.rotate(-0.315);
	const r = 1.48,
		h = 0.405;
	const start = front ? Math.PI / 2 : -Math.PI / 2;
	const direction = front ? 1 : -1;
	ctx.beginPath();
	ctx.ellipse(0, -0.093, r, h, 0, start - Math.PI / 2, start + Math.PI / 2);
	ctx.ellipse(
		0,
		0.093,
		r,
		h,
		0,
		start + Math.PI / 2,
		start - Math.PI / 2,
		true,
	);
	ctx.closePath();
	const shine = ctx.createLinearGradient(-r, 0, r, 0);
	["#6d55ae", "#b89bfc", "#e6d8ff", "#c5aaff", "#8968cb"].forEach((c, i) =>
		shine.addColorStop(i / 4, c),
	);
	ctx.fillStyle = front ? shine : "#6c55a8";
	ctx.fill();
	ctx.strokeStyle = front ? "#f2e7ff" : "#bb93ec";
	ctx.lineWidth = 0.004;
	ctx.stroke();
	ctx.fillStyle = front ? "#170e28" : "#34205d";
	ctx.textBaseline = "middle";
	ctx.textAlign = "center";
	ctx.font = "bold 24px monospace";
	for (let i = 0; i < titles.length; i++) {
		const a = (i * tau) / titles.length + angle;
		if (cos(a) * direction < 0.04 || titles[i] === " ") continue;
		const x = r * sin(a),
			y = h * cos(a);
		ctx.save();
		ctx.transform(
			0.0075 * cos(a),
			((-0.0075 * h) / r) * sin(a),
			0,
			0.0075,
			x,
			y + 0.008,
		);
		ctx.fillText(titles[i], 0, 0);
		ctx.restore();
	}
	ctx.restore();
}

function trails(ctx: Context, time: number, front: boolean) {
	for (let i = 0; i < 3; i++) {
		const radius = 1.18 + i * 0.23,
			tilt = [0.67, -0.62, -0.25][i];
		const color = ["#99ffe3", "#d4ffaf", "#f3dfff"][i];
		const start = front ? 0 : Math.PI;
		ctx.save();
		ctx.rotate(tilt);
		ctx.beginPath();
		ctx.ellipse(0, 0, radius, 0.27, 0, start, start + Math.PI);
		ctx.strokeStyle = color + "88";
		ctx.lineWidth = 0.003;
		ctx.stroke();
		const angle = time * (1.25 + i * 0.25) + i * 2.55;
		for (let j = 0; j < 36; j++) {
			const a = angle - j * 0.014;
			if (sin(a) >= 0 !== front) continue;
			const x = radius * cos(a),
				y = 0.27 * sin(a);
			if (!j) halo(ctx, x, y, 0.124, color);
			ctx.fillStyle = j ? color : "#fff";
			ctx.globalAlpha = 1 - j / 36;
			ctx.beginPath();
			ctx.arc(x, y, j ? 0.008 : 0.023, 0, tau);
			ctx.fill();
		}
		ctx.restore();
	}
}

export function orbitRenderer(ctx: Context) {
	const tiles = makeTiles();
	return (turn: number, tilt: number, clock: number) => {
		const size = ctx.canvas.width;
		const scale = size / orbitSpan;
		ctx.setTransform(scale, 0, 0, scale, size / 2, size / 2);
		ctx.clearRect(-2, -2, 4, 4);
		const angle = -turn * 0.67 - 0.4;
		halo(ctx, 0, 0, 1.47, "#7affdc");
		trails(ctx, clock, false);
		ribbon(ctx, angle, false);
		ctx.save();
		ctx.beginPath();
		ctx.arc(0, 0, 1, 0, tau);
		const core = ctx.createRadialGradient(0.29, 0.27, 0.1, 0, 0, 1);
		core.addColorStop(0, "#03090f");
		core.addColorStop(0.82, "#081a21");
		core.addColorStop(0.98, "#397c76");
		core.addColorStop(1, "#a6ffec");
		ctx.fillStyle = core;
		ctx.fill();
		ctx.clip();
		ctx.rotate(0.23);
		const c = cos(turn),
			s = sin(turn),
			ct = cos(tilt),
			st = sin(tilt);
		for (const t of tiles) {
			const depth = t.z * c - t.x * s,
				z = depth * ct + t.y * st;
			if (z <= 0) continue;
			const x = t.x * c + t.z * s,
				y = t.y * ct - depth * st;
			const side = 0.022 * (t.level === 0 ? 0.56 : 1);
			ctx.fillStyle = colors[t.level];
			ctx.globalAlpha = Math.min(1, 0.85 - x * 0.28 - y * 0.32);
			ctx.fillRect(x - side * z, y - side, side * 2 * z, side * 2);
		}
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = "screen";
		halo(ctx, -0.62, -0.73, 0.8, "#70edca");
		halo(ctx, 0.68, 0.72, 0.65, "#8765ed");
		for (const [x, y] of [
			[-0.44, -0.47],
			[0.38, -0.66],
			[0.08, 0.68],
			[-0.77, 0.06],
			[0.58, 0.07],
		]) {
			const r = 0.124 + 0.056 * sin(clock * 2 + x * 6);
			halo(ctx, x, y, r, "#8bffcb");
			halo(ctx, x, y, 0.044, "#ffffff");
			ctx.fillStyle = "#efffff";
			ctx.fillRect(x - 0.003, y - r, 0.006, r * 2);
			ctx.fillRect(x - r, y - 0.003, r * 2, 0.006);
		}
		ctx.restore();
		ribbon(ctx, angle, true);
		trails(ctx, clock, true);
	};
}
