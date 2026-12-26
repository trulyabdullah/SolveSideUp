import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import { BrowserRouter } from "react-router";
import "../src/styles.css";
import App from "../src/App";
import { PublicPage } from "../src/components/Community";

if (import.meta.env.VITE_SUPABASE_URL !== "http://localhost:5188")
	throw Error("Start the fixture server.");
const owner = new URLSearchParams(location.search).get("as") ?? "demo";
const visitor = /^\/(list|u)\//.test(location.pathname);
createRoot(document.getElementById("root")!).render(
	<BrowserRouter>
		{visitor ? (
			<PublicPage />
		) : (
			<App
				userId={owner}
				today="2026-06-01"
				signUpDay="2026-05-30"
				account={<small>Test journal</small>}
			/>
		)}
	</BrowserRouter>,
);
