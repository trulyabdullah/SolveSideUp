// A single silicon tile repeated at different heights. All marks are geometry.
export function StackArt() {
	return (
		<svg className="stack-art" viewBox="0 0 640 568" aria-hidden="true">
			<defs>
				<radialGradient id="aura">
					<stop stopColor="#095aff" stopOpacity=".6" />
					<stop offset=".57" stopColor="#04339e" stopOpacity=".34" />
					<stop offset="1" stopColor="#000" stopOpacity="0" />
				</radialGradient>
				<linearGradient id="side">
					<stop stopColor="#00143e" />
					<stop offset=".08" stopColor="#0b51d1" />
					<stop offset=".31" stopColor="#0d296d" />
					<stop offset=".47" stopColor="#256bff" />
					<stop offset=".5" stopColor="#aff2ff" />
					<stop offset=".53" stopColor="#277fff" />
					<stop offset=".7" stopColor="#09205e" />
					<stop offset=".93" stopColor="#114ed1" />
					<stop offset="1" stopColor="#001340" />
				</linearGradient>
				<linearGradient id="glass" x2=".25" y2="1">
					<stop stopColor="#05122e" />
					<stop offset=".42" stopColor="#061944" />
					<stop offset=".75" stopColor="#123c99" />
					<stop offset="1" stopColor="#438cff" />
				</linearGradient>
				<linearGradient id="edge">
					<stop stopColor="#4297ff" />
					<stop offset=".22" stopColor="#b0e2ff" />
					<stop offset=".45" stopColor="#447eff" />
					<stop offset=".7" stopColor="#81c3ff" />
					<stop offset="1" stopColor="#236cff" />
				</linearGradient>
				<linearGradient id="gleam" x1=".2" x2=".85" y2="1">
					<stop stopColor="#2c67df" stopOpacity=".1" />
					<stop offset=".48" stopColor="#78ceff" stopOpacity=".31" />
					<stop offset=".485" stopColor="#5c9eff" stopOpacity=".1" />
					<stop offset="1" stopColor="#fff" stopOpacity=".04" />
				</linearGradient>
				<filter id="haze" x="-60%" y="-80%" width="220%" height="260%">
					<feGaussianBlur stdDeviation="8" />
				</filter>
				<pattern
					id="micro"
					width="26"
					height="15"
					patternUnits="userSpaceOnUse"
				>
					<path
						d="M0 0 26 15M26 0 0 15"
						stroke="#78baff"
						strokeOpacity=".24"
						strokeWidth=".65"
					/>
					<circle
						cx="13"
						cy="7.5"
						r="1"
						fill="#badaff"
						opacity=".56"
					/>
				</pattern>
				<path
					id="surface"
					d="M104 163Q83 151 104 139L297 29Q320 16 343 29L536 139Q557 151 536 163L343 273Q320 286 297 273Z"
				/>
				<g id="plate">
					<use
						href="#surface"
						fill="#004aff"
						stroke="#006cff"
						strokeWidth="8"
						filter="url(#haze)"
						transform="translate(0 17)"
					/>
					<path
						d="M94 151v21q0 6 10 12l193 110q23 13 46 0l193-110q10-6 10-12v-21L320 258Z"
						fill="url(#side)"
						stroke="#327dff"
					/>
					<use
						href="#surface"
						transform="translate(0 13)"
						fill="none"
						stroke="#8ecbff"
						strokeWidth="1.4"
						opacity=".8"
					/>
					{Array.from({ length: 38 }, (_, i) => (
						<path
							key={i}
							transform={`translate(${110 + i * 4.65} ${170 + i * 2.65})`}
							d="M0 0v9"
							stroke="#040e38"
							strokeWidth="1.6"
							opacity=".8"
						/>
					))}
					<use
						href="#surface"
						fill="url(#glass)"
						stroke="url(#edge)"
						strokeWidth="2"
					/>
					<use href="#surface" fill="url(#micro)" />
					<use href="#surface" fill="url(#gleam)" />
					<use
						href="#surface"
						fill="none"
						stroke="#9bd8ff"
						opacity=".65"
						transform="translate(22.4 10.57) scale(.93)"
					/>
					<path
						d="m100 160 197 113q23 13 46 0l197-113"
						fill="none"
						stroke="#caecff"
						strokeWidth="1.6"
					/>
					<path
						d="m351 280 17-10m5-3 17-10m5-3 17-10"
						stroke="#7cc6ff"
						strokeWidth="4"
					/>
				</g>
			</defs>
			<ellipse fill="url(#aura)" cx="320" cy="308" rx="320" ry="260" />
			<g opacity=".6" stroke="#4484fc" strokeWidth="1" fill="none">
				<path
					d="M66 175v207l254 147 254-147V175"
					strokeDasharray="2 6"
				/>
				<path d="m67 381 253-145 253 145-253 145z" opacity=".45" />
				{[
					[66, 175],
					[574, 175],
					[66, 382],
					[574, 382],
					[320, 527],
					[320, 12],
				].map(([x, y]) => (
					<path
						key={x + "-" + y}
						d={"M" + x + " " + y + "m-5 0h10m-5 -5v10"}
					/>
				))}
			</g>
			<use href="#plate" transform="translate(0 197)" opacity=".78" />
			<g className="middle-layer">
				<use href="#plate" transform="translate(0 119)" />
				<use
					href="#surface"
					fill="#0051ff"
					filter="url(#haze)"
					transform="translate(25.6 136) scale(.92)"
				/>
			</g>
			<g className="top-layer">
				<use href="#plate" transform="translate(0 37)" />
				<g
					transform="matrix(1 .56 -1 .56 320 188)"
					fill="none"
					strokeLinejoin="round"
				>
					<rect
						x="-79"
						y="-79"
						width="158"
						height="158"
						rx="18"
						stroke="#82baff"
						strokeWidth="1.4"
						fill="#06256d"
						fillOpacity=".86"
					/>
					<rect
						x="-69"
						y="-69"
						width="138"
						height="138"
						rx="13"
						stroke="#5f9aff"
						opacity=".54"
					/>
					<path
						d="m-24-21-24 21 24 21M24-21 48 0 24 21M9-37-9 37"
						stroke="#4aaaff"
						strokeWidth="18"
						filter="url(#haze)"
					/>
					<path
						d="m-24-21-24 21 24 21M24-21 48 0 24 21M9-37-9 37"
						stroke="#eefaff"
						strokeWidth="11"
						strokeLinecap="round"
					/>
				</g>
			</g>
		</svg>
	);
}
