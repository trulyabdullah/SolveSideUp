import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/martian-mono/standard.css";
import { BrowserRouter, useLocation } from "react-router";
import { DocumentPage, documents } from "../src/components/Policies";
import "../src/styles.css";
import { DeleteAccount } from "../src/components/Deletion";
import AccountTracker from "../src/AccountTracker";
import { supabase } from "../src/lib/supabase";
import AuthGate from "../src/AuthGate";
import App from "../src/App";
import "../src/thermal.css";
import { PublicPage } from "../src/components/Community";

if (import.meta.env.VITE_SUPABASE_URL !== "http://localhost:5188")
	throw Error("Start the fixture server.");
const owner =
	new URLSearchParams(location.search).get("as") ??
	sessionStorage.getItem("fixture-owner") ??
	"demo";
sessionStorage.setItem("fixture-owner", owner);
// The fixture client can only use the local stub server.
if (owner === "new")
	supabase.auth.getUser = async () => ({
		data: {
			user: {
				id: "new",
				created_at: new Date().toISOString(),
				app_metadata: {},
				user_metadata: {},
				aud: "authenticated",
			},
		},
		error: null,
	});
function Fixture() {
	const slug = useLocation().pathname.slice(1);
	const visitor = /^(list|u)\//.test(slug);
	if (owner !== "visitor" && Object.hasOwn(documents, slug)) {
		return <DocumentPage slug={slug} signedIn />;
	}
	return owner === "new" ? (
		<AccountTracker userId="new" />
	) : owner === "removal" ? (
		<main className="setup stack">
			<DeleteAccount owner="removal" email="demo@example.org" />
		</main>
	) : owner === "visitor" ? (
		<AuthGate />
	) : visitor ? (
		<PublicPage />
	) : (
		<App
			userId={owner}
			today="2026-06-01"
			signUpDay="2026-05-30"
			account={<small>Test journal</small>}
		/>
	);
}
createRoot(document.getElementById("root")!).render(
	<BrowserRouter>
		<Fixture />
	</BrowserRouter>,
);
