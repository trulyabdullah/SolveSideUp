import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "../lib/supabase";
import { ShieldCheck } from "lucide-react";

const marker = "ssu-removal";
function clearReturnMarker() {
	try {
		sessionStorage.removeItem(marker);
	} catch {
		/* The server still checks the session. */
	}
}
export function deletionReturn(id: string) {
	try {
		const [owner, started] = (sessionStorage.getItem(marker) ?? "").split(
			"|",
		);
		return owner === id && Date.now() - Number(started) < 600000;
	} catch {
		return false;
	}
}
async function removal(
	step: "begin" | "check" | "cancel" | "delete",
	confirm?: string,
) {
	const { data, error } = await supabase.rpc("account_removal", {
		p_step: step,
		p_confirm: confirm,
	});
	if (error) throw error;
	return data === true;
}
export function DeleteAccount({
	owner,
	email,
}: {
	owner: string;
	email?: string;
}) {
	const navigate = useNavigate();
	const [ready, setReady] = useState(false);
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(true);
	useEffect(() => {
		let active = true;
		const returning = deletionReturn(owner);
		clearReturnMarker();
		removal("check")
			.then((ok) => {
				if (active) {
					setReady(ok);
					if (!ok && returning)
						setError("Please verify this account again.");
				}
			})
			.catch(() => {
				if (active) setError("Verification failed. Please retry.");
			})
			.finally(() => {
				if (active) setBusy(false);
			});
		return () => {
			active = false;
		};
	}, [owner]);
	async function verify() {
		setBusy(true);
		setError("");
		try {
			if (!(await removal("begin"))) throw Error();
			sessionStorage.setItem(marker, owner + "|" + Date.now());
			const { error } = await supabase.auth.signInWithOAuth({
				provider: "google",
				options: {
					redirectTo: location.origin + "/",
					queryParams: { prompt: "select_account", max_age: "0" },
				},
			});
			if (error) throw error;
		} catch {
			clearReturnMarker();
			setBusy(false);
			setError("Could not start verification. Try again.");
		}
	}
	async function erase() {
		if (!ready || confirm !== "DELETE" || busy) return;
		setBusy(true);
		try {
			if (!(await removal("delete", confirm))) {
				setReady(false);
				setError("Verification expired. Verify again.");
				setBusy(false);
				return;
			}
			clearReturnMarker();
			await supabase.auth.signOut({ scope: "local" }).catch(() => {});
			location.replace("/?deleted=1");
		} catch {
			setError(
				"Could not confirm deletion. Refresh to check your account.",
			);
			setBusy(false);
		}
	}
	return (
		<section className="panel stack danger-page">
			<h1>Delete your SolveSideUp account?</h1>
			<p>
				This permanently deletes{" "}
				{email ? <strong>{email}</strong> : "your account"} from
				SolveSideUp. Your Google account stays intact.
			</p>
			<ul>
				<li>Profile, settings, links and follows</li>
				<li>Library, reviews, schedules and activity</li>
				<li>Published lists, points and badges</li>
			</ul>
			<p>
				This can’t be undone. Other people may have saved copies of
				content you shared.
			</p>
			{ready ? (
				<label>
					Type DELETE to confirm
					<input
						value={confirm}
						autoComplete="off"
						onChange={(e) => setConfirm(e.target.value)}
					/>
				</label>
			) : (
				<p>
					Sign in again with the same Google account, then confirm
					within 10 minutes.
				</p>
			)}
			{error && <p role="alert">{error}</p>}
			<div className="row">
				<button
					className="subtle"
					disabled={busy}
					onClick={() => {
						clearReturnMarker();
						void removal("cancel").catch(() => {});
						navigate("/settings", { replace: true });
					}}
				>
					Cancel
				</button>
				{ready ? (
					<button
						className="danger"
						disabled={busy || confirm !== "DELETE"}
						onClick={erase}
					>
						Permanently delete account
					</button>
				) : (
					<button disabled={busy} onClick={verify}>
						<ShieldCheck />
						Verify with Google
					</button>
				)}
			</div>
		</section>
	);
}
