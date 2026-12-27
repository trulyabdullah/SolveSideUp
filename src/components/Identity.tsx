import { useState, useEffect } from "react";
import { Check, Minus } from "lucide-react";
import { supabase } from "../lib/supabase";

export function handleChecks(value: string) {
	return [
		["3–24 characters", value.length >= 3 && value.length <= 24],
		["Starts with a letter", /^[a-z]/.test(value)],
		["Letters, digits or _", /^[a-z0-9_]+$/.test(value)],
	] as const;
}
export function useHandle(value: string, original = "") {
	const checks = handleChecks(value);
	const valid = checks.every(([, ok]) => ok);
	const [result, save] = useState<{ value: string; state: string }>();
	useEffect(() => {
		if (!valid || original === value) return;
		let active = true;
		const timer = setTimeout(async () => {
			try {
				const { data, error } = await supabase.rpc("handle_available", {
					candidate: value,
				});
				if (error) throw error;
				if (active)
					save({
						value,
						state: data
							? "Available"
							: "Taken. Try another username.",
					});
			} catch {
				if (active)
					save({
						value,
						state: "Couldn’t check. We’ll verify on save.",
					});
			}
		}, 350);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	}, [value, valid, original]);
	const status = !valid
		? ""
		: value === original
			? "Current username"
			: value === result?.value
				? result.state
				: "Checking…";
	return {
		checks,
		status,
		ready: valid && status !== "Checking…" && !status.startsWith("Taken"),
	};
}

export function Identity({
	handle,
	name,
	onHandle,
	onName,
	validation,
}: {
	handle: string;
	name: string;
	onHandle: (s: string) => void;
	onName: (s: string) => void;
	validation: ReturnType<typeof useHandle>;
}) {
	return (
		<div className="identity stack">
			<div>
				<div className="row spread">
					<label htmlFor="handle">Username</label>
					<small
						className={validation.ready ? "success" : ""}
						aria-live="polite"
					>
						{validation.status}
					</small>
				</div>
				<div className="handle-input">
					<span>@</span>
					<input
						id="handle"
						autoComplete="off"
						autoCapitalize="none"
						spellCheck={false}
						required
						maxLength={24}
						aria-describedby="rules"
						placeholder="your_handle"
						value={handle}
						onChange={(e) => onHandle(e.target.value.toLowerCase())}
					/>
				</div>
				<div id="rules" className="row">
					{validation.checks.map(([rule, ok]) => (
						<small key={rule} className={ok ? "success" : ""}>
							{ok ? <Check /> : <Minus />}
							<span className="visually-hidden">
								{ok ? "Met" : "Needed"}{" "}
							</span>
							{rule}
						</small>
					))}
				</div>
			</div>
			<label>
				Display name
				<input
					autoComplete="off"
					placeholder="Optional"
					maxLength={60}
					value={name}
					onChange={(e) => onName(e.target.value)}
				/>
			</label>
		</div>
	);
}
export function SymbolMark({ handle }: { handle: string }) {
	const seed = Array.from(handle).reduce(
		(v, c) => (v * 31 + c.charCodeAt(0)) >>> 0,
		43,
	);
	return (
		<svg aria-hidden="true" className="profile-mark" viewBox="0 0 60 60">
			{Array.from({ length: 16 }, (_, i) => {
				const x = 7 + 12 * (i % 4),
					y = 7 + 12 * Math.floor(i / 4);
				return (
					<path
						key={i}
						fill={
							["#2756c0", "#528bff", "#91baff", "#d8ebff"][
								(seed >> (i * 2)) & 3
							]
						}
						d={`M${x} ${y}h10v10Z`}
						transform={`rotate(${90 * ((seed >> i) & 3)} ${x + 5} ${y + 5})`}
					/>
				);
			})}
		</svg>
	);
}
