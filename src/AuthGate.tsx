import { ComputerLoader } from "./components/ComputerLoader";
import type { User } from "@supabase/supabase-js";
import { lazy, Suspense, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Landing from "./components/Landing";
import { DocumentPage, documents, Missing } from "./components/Policies";
import { Link, Navigate } from "react-router";
import { DeleteAccount, deletionReturn } from "./components/Deletion";
import { LogOut } from "lucide-react";
import { useLocation } from "react-router";

const AccountTracker = lazy(() => import("./AccountTracker"));
const PublicPage = lazy(async () => ({
	default: (await import("./components/Community")).PublicPage,
}));

export default function AuthGate() {
	const path = useLocation().pathname.replace(/\/+$/, "") || "/";
	const slug = path.slice(1);
	useEffect(() => {
		const doc = Object.hasOwn(documents, slug)
			? documents[slug as keyof typeof documents].name
			: null;
		document.title =
			(doc ||
				(
					{
						"": "Coding practice journal",
						lists: "My lists",
						insights: "Stats",
						community: "Friends",
						"settings/delete": "Delete account",
					} as Record<string, string>
				)[slug] ||
				slug.split("/")[0].replace(/^./, (s) => s.toUpperCase())) +
			" · SolveSideUp";
		const anchor =
			doc && document.getElementById(window.location.hash.slice(1));
		if (anchor) anchor.scrollIntoView();
		else window.scrollTo({ top: 0, behavior: "instant" });
	}, [path]);
	const [user, setUser] = useState<User | null | undefined>(undefined);

	useEffect(() => {
		const { data: authListener } = supabase.auth.onAuthStateChange(
			(_event, session) => {
				setUser(session?.user ?? null);
			},
		);

		return () => authListener.subscription.unsubscribe();
	}, []);

	if (Object.hasOwn(documents, slug))
		return <DocumentPage slug={slug} signedIn={!!user} />;
	if (
		![
			"",
			"profile",
			"library",
			"calendar",
			"settings",
			"settings/delete",
			"insights",
			"community",
			"lists",
			"badges",
			"leaderboard",
		].includes(slug) &&
		!/^\/(list|u)\/[^/]+$/.test(path)
	)
		return <Missing />;
	if (user === undefined) {
		return <ComputerLoader label="Checking your session…" />;
	}

	if (/^\/(list|u)\/[^/]+\/?$/.test(path))
		return (
			<Suspense fallback={<ComputerLoader label="Loading page…" />}>
				<PublicPage key={path} owner={user?.id} />
			</Suspense>
		);
	if (user === null)
		return <Landing signIn={<AuthButton action="sign-in" />} />;
	if (path === "/settings/delete")
		return (
			<main className="setup stack">
				<DeleteAccount key={user.id} owner={user.id} email={user.email} />
			</main>
		);
	if (path === "/" && deletionReturn(user.id))
		return <Navigate to="/settings/delete" replace />;
	return (
		<Suspense fallback={<ComputerLoader label="Opening your journal…" />}>
			<AccountTracker
				key={user.id}
				userId={user.id}
				suggestedName={user.user_metadata?.full_name ?? ""}
				account={
					<>
						<Link to="/settings" className="account-name" title={user.email}>
							{user.email ?? "Signed in"}
						</Link>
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
		try {
			sessionStorage.removeItem("ssu-removal");
			if (isSignIn) sessionStorage.setItem("ssu-return", "1");
		} catch {
			/* Storage can be disabled. */
		}
		setIsPending(true);

		try {
			const { error } = isSignIn
				? await supabase.auth.signInWithOAuth({
						provider: "google",
						options: {
							redirectTo: new URL("/", window.location.origin).href,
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
				title={!isSignIn ? "Sign out" : undefined}
				aria-label={!isSignIn ? "Sign out" : undefined}
				disabled={isPending}
				onClick={handleClick}
			>
				{isSignIn ? (
					<>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path
								fill="#4285f4"
								d="M22.6 12.25q0-1.1-.2-2.1H12v4.1h6a5 5 0 0 1-2.2 3.3l3.45 2.65c2.1-1.9 3.35-4.7 3.35-7.95Z"
							/>
							<path
								fill="#34a853"
								d="M12 23q4.5 0 7.25-2.8l-3.45-2.65A6.6 6.6 0 0 1 5.7 14H2v2.9A11 11 0 0 0 12 23Z"
							/>
							<path
								fill="#fbbc05"
								d="M5.7 14a7 7 0 0 1 0-4V7.1H2a11 11 0 0 0 0 9.8Z"
							/>
							<path
								fill="#ea4335"
								d="M5.7 10a6.6 6.6 0 0 1 10.95-2.8L19.9 4A11 11 0 0 0 2 7.1Z"
							/>
						</svg>{" "}
						Continue with Google
					</>
				) : (
					<>
						<LogOut />
						<span>Sign out</span>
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
