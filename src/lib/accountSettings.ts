import { supabase } from "./supabase";

export type AccountSettings = {
	createdAt: string;
	timeZone: string | null;
};

export async function loadSettings(userId: string): Promise<AccountSettings> {
	const { data: auth, error: authError } = await supabase.auth.getUser();
	if (authError) throw authError;
	if (auth.user?.id !== userId) throw new Error("Account changed.");

	const { data, error } = await supabase
		.from("account_settings")
		.select("time_zone")
		.eq("user_id", userId)
		.maybeSingle();

	if (error) throw error;
	return {
		createdAt: auth.user.created_at,
		timeZone: data?.time_zone ?? null,
	};
}

export async function saveTimeZone(
	userId: string,
	timeZone: string,
	isFirstSave: boolean,
): Promise<string> {
	const table = supabase.from("account_settings");
	const write = isFirstSave
		? table.insert({ user_id: userId, time_zone: timeZone })
		: table.update({ time_zone: timeZone }).eq("user_id", userId);

	const { data, error } = await write.select("time_zone").single();
	if (error) throw error;
	return data.time_zone;
}
