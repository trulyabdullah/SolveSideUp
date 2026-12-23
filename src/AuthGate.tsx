import type { User } from "@supabase/supabase-js";
import { Fragment, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import App from "./App";
import AccountTracker from "./AccountTracker";

export default function AuthGate() {
	const [user, setUser] = useState<User | null | undefined>(undefined);

	useEffect(() => {
		const { data: authListener } = supabase.auth.onAuthStateChange(
			(_event, session) => {
				setUser(session?.user ?? null);
			},
		);

		return () => authListener.subscription.unsubscribe();
	}, []);

	if (user === undefined) {
		return (
			<main>
				<p role="status">Checking your session…</p>
			</main>
		);
	}

	if (user === null) {
		return (
			<main>
				<h1>SolveSideUp</h1>
				<p>Sign in to start practicing.</p>
				<AuthButton action="sign-in" />
			</main>
		);
	}

	return (
		<Fragment key={user.id}>
			<header className="account-bar">
				<span>{user.email ?? "Signed in"}</span>
				<AuthButton action="sign-out" />
			</header>
			<AccountTracker userId={user.id} />
		</Fragment>
	);
}

type AuthButtonProps = {
	action: "sign-in" | "sign-out";
};

function AuthButton({ action }: AuthButtonProps) {
	const isSignIn = action === "sign-in";
	const [isPending, setIsPending] = useState(false);
	const [hasError, setHasError] = useState(() => {
		const { search, hash } = window.location;
		return (
			isSignIn &&
			(new URLSearchParams(search).has("error") ||
				new URLSearchParams(hash.slice(1)).has("error"))
		);
	});

	async function handleClick() {
		setHasError(false);
		setIsPending(true);

		try {
			const { error } = isSignIn
				? await supabase.auth.signInWithOAuth({
						provider: "google",
						options: {
							redirectTo: new URL("/", window.location.origin)
								.href,
							queryParams: { prompt: "select_account" },
						},
					})
				: await supabase.auth.signOut({ scope: "local" });

			if (error) throw error;
		} catch {
			setHasError(true);
		} finally {
			setIsPending(false);
		}
	}

	return (
		<div>
			<button type="button" disabled={isPending} onClick={handleClick}>
				{isSignIn ? "Sign in with Google" : "Sign out"}
			</button>
			{hasError && (
				<p role="alert">
					{isSignIn
						? "Sign-in didn't finish. Please try again."
						: "Sign-out failed. Please try again."}
				</p>
			)}
		</div>
	);
}
