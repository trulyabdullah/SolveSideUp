import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
	plugins: [react()],
	build: {
		rolldownOptions: {
			output: {
				// Cache the SDK separately across UI-only releases.
				codeSplitting: {
					groups: [
						{
							name: "supabase",
							test: /node_modules[\\/]@supabase[\\/]/,
						},
					],
				},
			},
		},
	},
});
