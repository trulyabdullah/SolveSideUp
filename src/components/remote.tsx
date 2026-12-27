import { ComputerLoader } from "./ComputerLoader";
import { useState, useEffect, type ReactNode } from "react";

export function useRemote<T>(load: () => Promise<T>, key: string) {
	const [generation, reload] = useState(0);
	const [result, setResult] = useState<{
		key: string;
		data?: T;
		error?: boolean;
	}>();
	useEffect(() => {
		let active = true;
		const refresh = () => reload((n) => n + 1);
		window.addEventListener("focus", refresh);
		load()
			.then((data) => {
				if (active) setResult({ key, data });
			})
			.catch(() => {
				if (active) setResult({ key, error: true });
			});
		return () => {
			active = false;
			window.removeEventListener("focus", refresh);
		};
	}, [generation, key]);
	const refresh = () => reload((n) => n + 1);
	const current = result?.key === key ? result : undefined;
	return {
		data: current?.data,
		setData: (data: T) => setResult({ key, data }),
		refresh,
		state: !current ? (
			<ComputerLoader label="Loading…" inline />
		) : current.error ? (
			<p role="alert">
				Could not load this page.{" "}
				<button className="flat" onClick={refresh}>
					Retry
				</button>
			</p>
		) : null,
	};
}
export function useAction() {
	const [busy, setBusy] = useState(false);
	const [msg, setMsg] = useState<ReactNode>(null);
	async function run(fn: () => Promise<unknown>, success?: string) {
		if (busy) return;
		setBusy(true);
		setMsg(null);
		try {
			await fn();
			if (success)
				setMsg(
					<p className="notice" role="status">
						{success}
					</p>,
				);
		} catch (err) {
			const code =
				err && typeof err === "object" && "code" in err ? err.code : "";
			setMsg(
				<p role="alert">
					{code === "23505"
						? "That username is taken."
						: code === "23514"
							? "Check the username and links. Use full HTTP or HTTPS addresses."
							: code === "22023" &&
								  err &&
								  typeof err === "object" &&
								  "message" in err
								? String(err.message)
								: "Could not save. Check your connection and try again."}
				</p>,
			);
		} finally {
			setBusy(false);
		}
	}
	return { run, busy, msg };
}
