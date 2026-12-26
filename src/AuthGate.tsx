import type { User } from "@supabase/supabase-js";
import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { Logo } from "./components/Shell";
import { LogOut } from "lucide-react";
import { useLocation } from "react-router";

const AccountTracker = lazy(() => import("./AccountTracker"));
const PublicPage = lazy(async () => ({
	default: (await import("./components/Community")).PublicPage,
}));

export default function AuthGate() {
	const path = useLocation().pathname;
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

	if (/^\/(list|u)\/[^/]+\/?$/.test(path))
		return (
			<Suspense
				fallback={
					<main className="setup" role="status">
						Loading page…
					</main>
				}
			>
				<PublicPage key={path} owner={user?.id} />
			</Suspense>
		);
	if (user === null) {
		return (
			<main className="welcome">
				<header>
					<Logo />
				</header>
				<section className="intro">
					<div>
						<span className="eyebrow">
							The coding practice journal
						</span>
						<h1>
							Keep what
							<br />
							you learn<span>.</span>
						</h1>
						<p>
							Collect problems from any coding site. Know what to
							review each day and see how your practice adds up.
						</p>
						<AuthButton action="sign-in" />
						<small>
							Private by default. You choose what to share.
						</small>
					</div>
					<div className="poster" aria-hidden="true"></div>
				</section>
			</main>
		);
	}
	return (
		<Suspense
			fallback={
				<main className="setup" role="status">
					Opening your journal…
				</main>
			}
		>
			<AccountTracker
				key={user.id}
				userId={user.id}
				account={
					<>
						<small>{user.email ?? "Signed in"}</small>
						<AuthButton action="sign-out" />
					</>
				}
			/>
		</Suspense>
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
			<button
				className={isSignIn ? "google" : "flat"}
				type="button"
				disabled={isPending}
				onClick={handleClick}
			>
				{isSignIn ? (
					<>
						<b aria-hidden="true">G</b> Sign in with Google
					</>
				) : (
					<>
						<LogOut /> Sign out
					</>
				)}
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
