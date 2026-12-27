export function ComputerLoader({
	label,
	inline = false,
}: {
	label: string;
	inline?: boolean;
}) {
	const Tag = inline ? "div" : "main";
	return (
		<Tag className={inline ? "boot inline" : "boot"} role="status">
			<svg viewBox="0 0 128 112" fill="none" aria-hidden="true">
				<rect
					x="19"
					y="7"
					width="90"
					height="76"
					rx="9"
					fill="#34332f"
					stroke="#88847c"
				/>
				<rect
					x="19"
					y="7"
					width="90"
					height="71"
					rx="9"
					fill="#22221f"
					stroke="#bbb4a7"
				/>
				<rect
					x="26"
					y="14"
					width="76"
					height="49"
					rx="6"
					fill="#0c0c09"
					stroke="#555147"
				/>
				<path
					d="M36 25l8 7-8 7m13 0h9"
					stroke="currentColor"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				{[0, 1, 2, 3, 4, 5, 6].map((i) => (
					<rect
						key={i}
						className="tick"
						style={{ animationDelay: i * 0.13 + "s" }}
						x={36 + 8 * i}
						y="49"
						width="6"
						height="4"
						rx="1"
						fill="currentColor"
					/>
				))}
				<path stroke="#938f85" strokeWidth="3" d="M32 70h22" />
				<path stroke="currentColor" strokeWidth="3" d="M90 70h7" />
				<path fill="#282823" stroke="#88847c" d="M20 88h88l10 13v4H10v-4z" />
				<path
					stroke="#c0bcaf"
					strokeWidth="2"
					strokeDasharray="5 2"
					d="M22 92h84m-87 5h90"
				/>
				<path stroke="currentColor" strokeWidth="2" d="M48 97h31" />
			</svg>
			<span>{label}</span>
		</Tag>
	);
}
