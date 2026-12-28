import { supabase } from "./supabase";

export type AccountSettings = {
	createdAt: string;
	timeZone: string | null;
	hasUsername: boolean;
};

export async function loadSettings(userId: string): Promise<AccountSettings> {
	const [{ data: auth, error: authError }, settings, profile] =
		await Promise.all([
			supabase.auth.getUser(),
			supabase
				.from("account_settings")
				.select("time_zone")
				.eq("user_id", userId)
				.maybeSingle(),
			supabase
				.from("profiles")
				.select("handle")
				.eq("user_id", userId)
				.maybeSingle(),
		]);
	if (authError) throw authError;
	if (auth.user?.id !== userId) throw new Error("Account changed.");
	if (settings.error || profile.error) throw settings.error ?? profile.error;
	return {
		createdAt: auth.user.created_at,
		timeZone: settings.data?.time_zone ?? null,
		hasUsername: !!profile.data?.handle,
	};
}

export async function saveTimeZone(
	userId: string,
	timeZone: string,
): Promise<string> {
	const { data, error } = await supabase
		.from("account_settings")
		.update({ time_zone: timeZone })
		.eq("user_id", userId)
		.select("time_zone")
		.single();
	if (error) throw error;
	return data.time_zone;
}
export async function finishSetup(
	userId: string,
	timeZone: string,
	handle: string,
	name: string,
) {
	const { error } = await supabase.rpc("finish_setup", {
		p_owner: userId,
		p_zone: timeZone,
		p_handle: handle,
		p_name: name,
	});
	if (error) throw error;
	return timeZone;
}
