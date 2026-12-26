import { supabase } from "./supabase";
type Facts = {
	title: string;
	topics: string[];
	platform_difficulty: string | null;
};
const cache = new Map<string, Facts>();
export async function lookup(key: string): Promise<Facts | undefined> {
	const hit = cache.get(key);
	if (hit) return hit;
	const { data, error } = await supabase
		.from("problem_catalog")
		.select("title,topics,platform_difficulty")
		.eq("problem_key", key)
		.maybeSingle<Facts>();
	if (error || !data) return;
	cache.set(key, data);
	return data;
}
