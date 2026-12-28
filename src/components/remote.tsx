import { ComputerLoader } from "./ComputerLoader";
import {
	createContext,
	useContext,
	useState,
	useEffect,
	type ReactNode,
} from "react";

type Cached = { time: number; data?: unknown; pending?: Promise<unknown> };
// Mounted inside one signed-in journal. Public links always fetch fresh data.
export const JournalCache = createContext<Map<string, Cached> | null>(null);
const fresh = (entry?: Cached) =>
	entry && Date.now() - entry.time < 30000 ? entry : undefined;

export function useRemote<T>(
	load: () => Promise<T>,
	key: string,
	revalidateOnMount = false,
) {
	const cache = useContext(JournalCache);
	const [generation, reload] = useState(0);
	const [result, setResult] = useState<{
		key: string;
		data?: T;
		error?: boolean;
	}>();
	useEffect(() => {
		let active = true;
		const refresh = () => {
			if (!fresh(cache?.get(key))) reload((n) => n + 1);
		};
		window.addEventListener("focus", refresh);
		const hit = fresh(cache?.get(key));
		const request =
			hit?.pending ??
			(hit && !revalidateOnMount ? Promise.resolve(hit.data) : load());
		if (cache && (!hit || (revalidateOnMount && !hit.pending))) {
			if (cache.size >= 32) cache.delete(cache.keys().next().value!);
			cache.set(key, { time: Date.now(), pending: request });
		}
		request
			.then((data) => {
				if (cache?.get(key)?.pending === request)
					cache.set(key, { time: Date.now(), data });
				if (active) setResult({ key, data: data as T });
			})
			.catch(() => {
				if (cache?.get(key)?.pending === request) cache.delete(key);
				if (active) setResult({ key, error: true });
			});
		return () => {
			active = false;
			window.removeEventListener("focus", refresh);
		};
	}, [generation, key, cache, revalidateOnMount]);
	const refresh = () => {
		cache?.clear();
		reload((n) => n + 1);
	};
	const hit = fresh(cache?.get(key));
	const current =
		result?.key === key
			? result
			: hit && !hit.pending
				? { key, data: hit.data as T, error: false }
				: undefined;
	return {
		data: current?.data,
		setData: (data: T) => {
			cache?.clear();
			cache?.set(key, { time: Date.now(), data });
			setResult({ key, data });
		},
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
