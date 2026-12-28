import { supabase } from "./supabase";
export type Profile = {
	handle: string;
	display_name: string;
	links: string[];
	discoverable: boolean;
	ranked: boolean;
	share_stats?: boolean;
	share_calendar?: boolean;
	share_network?: boolean;
	activity: boolean;
};
export type Person = {
	handle: string;
	name: string;
	following: boolean;
	discoverable?: boolean;
};
export type NetworkTab = "following" | "followers";
export type Network = {
	people: Person[];
	following: number;
	followers: number;
};
export async function myNetwork(
	tab: NetworkTab,
	offset: number,
): Promise<Network> {
	const { data, error } = await supabase.rpc("my_network", {
		p_tab: tab,
		p_offset: offset,
	});
	if (error) throw error;
	return data;
}
export type PublicProfile = Person & {
	mine?: boolean;
	solved?: number;
	streak?: number;
	followers?: number;
	following_count?: number;
	activity_days?: Record<string, number>;
	today?: string;
	lists: { id: string; title: string }[];
	badges: string[];
	links: string[];
};
export type PublicList = {
	title: string;
	description: string;
	handle: string;
	items: { title: string; url: string }[];
};
export type Collection = {
	id?: string;
	title: string;
	description: string;
	items: { id: string; title: string }[];
	published: boolean;
};
export type Activity = {
	handle: string;
	title: string;
	list_id: string | null;
	happened: string;
};
export type Score = {
	handle: string;
	rank: number;
	points: number;
	solved: number;
	mine?: boolean;
	discoverable?: boolean;
};
export type Award = {
	code: string;
	earned_on: string;
	visible: boolean;
	badge_definitions: { title: string };
};
export async function community<T>(
	page: string,
	key = "",
	offset = 0,
): Promise<T> {
	const { data, error } = await supabase.rpc("community", {
		p_page: page,
		p_key: key,
		p_offset: offset,
	});
	if (error) throw error;
	return data as T;
}
export async function edit(
	owner: string,
	action: "follow" | "unfollow" | "save_list",
	input: Collection | { handle: string },
) {
	const { data, error } = await supabase.rpc("edit_community", {
		p_owner: owner,
		p_action: action,
		p_input: input,
	});
	if (error) throw error;
	return data;
}
export async function deleteList(owner: string, id: string) {
	const { error } = await supabase
		.from("problem_lists")
		.delete()
		.eq("user_id", owner)
		.eq("id", id)
		.select("id")
		.single();
	if (error) throw error;
}
export async function getProfile(owner: string) {
	const { data, error } = await supabase
		.from("profiles")
		.select(
			"handle,display_name,links,discoverable,activity,ranked,share_stats,share_calendar,share_network",
		)
		.eq("user_id", owner)
		.maybeSingle<Profile>();
	if (error) throw error;
	return data;
}
export async function saveProfile(owner: string, profile: Profile) {
	const { error } = await supabase
		.from("profiles")
		.upsert({ ...profile, user_id: owner }, { onConflict: "user_id" });
	if (error) throw error;
}
export async function awards(owner: string) {
	const { data, error } = await supabase
		.from("badge_awards")
		.select("code,earned_on,visible,badge_definitions(title)")
		.eq("user_id", owner)
		.returns<Award[]>();
	if (error) throw error;
	return data;
}
export async function displayAward(owner: string, badge: Award) {
	const { error } = await supabase
		.from("badge_awards")
		.update({ visible: !badge.visible })
		.eq("user_id", owner)
		.eq("code", badge.code)
		.select()
		.single();
	if (error) throw error;
}
