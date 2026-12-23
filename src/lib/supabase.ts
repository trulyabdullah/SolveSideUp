import { createClient } from "@supabase/supabase-js";

const projectUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!projectUrl || !publishableKey) {
	throw new Error(
		"Missing Supabase settings. Check .env.local and restart Vite.",
	);
}

if (!publishableKey.startsWith("sb_publishable_")) {
	throw new Error("Use the Supabase publishable key for the browser.");
}

export const supabase = createClient(projectUrl, publishableKey, {
	auth: {
		flowType: "pkce",
		detectSessionInUrl: true,
	},
});
