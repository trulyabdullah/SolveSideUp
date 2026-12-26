import { beforeEach, expect, test, vi } from "vitest";
import { loadLibrary, savePractice, type SaveRequest } from "./practice";

// Use the real SDK against an in-memory HTTP handler, never the hosted project.
const http = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("./supabase", async () => {
	const { createClient } = await import("@supabase/supabase-js");
	return {
		supabase: createClient("https://example.invalid", "test-publishable", {
			auth: {
				persistSession: false,
				autoRefreshToken: false,
				detectSessionInUrl: false,
			},
			global: { fetch: http },
		}),
	};
});

const row = {
	id: "entry-1",
	user_id: "account-a",
	title: "Two Sum",
	url: "https://leetcode.com/problems/two-sum/",
	heading: null,
	language: null,
	tags: ["arrays"],
	personal_difficulty: "Hard",
	confidence: "Low",
	practice_day: "2026-05-31",
	logged_at: "2026-06-01T03:00:00Z",
	due_day: "2026-06-01",
};

const request: SaveRequest = {
	accountId: row.user_id,
	requestId: "request-1",
	input: {
		action: "convert",
		entryId: row.id,
		practiceDay: row.practice_day,
	},
};
beforeEach(() => {
	http.mockReset();
});

test("sends one save RPC and maps the same entry on reload", async () => {
	http.mockResolvedValueOnce(
		Response.json({
			requestId: request.requestId,
			result: "solved",
			entry: row,
		}),
	).mockResolvedValueOnce(Response.json([row]));
	const response = await savePractice(request);
	expect(http).toHaveBeenCalledTimes(1);
	const [url, options] = http.mock.calls[0];
	expect(new URL(String(url)).pathname).toBe("/rest/v1/rpc/save_practice");
	expect(options?.method).toBe("POST");
	expect(JSON.parse(String(options?.body))).toEqual({
		p_account_id: row.user_id,
		p_request_id: request.requestId,
		p_input: request.input,
	});
	expect(response.entry).toMatchObject({
		id: row.id,
		status: "solved",
		practiceDay: row.practice_day,
		dueDay: row.due_day,
		personalDifficulty: "Hard",
		tags: ["arrays"],
	});
	expect(await loadLibrary(row.user_id)).toEqual([response.entry]);
	const read = new URL(String(http.mock.calls[1][0]));
	expect(read.pathname).toBe("/rest/v1/practice_library");
	expect(read.searchParams.get("user_id")).toBe("eq.account-a");
});

test("does not accept another account's row or a mismatched receipt", async () => {
	http.mockResolvedValueOnce(Response.json([row])).mockResolvedValueOnce(
		Response.json({ requestId: "other", entry: row }),
	);
	await expect(loadLibrary("account-b")).rejects.toThrow("Account changed");
	await expect(savePractice(request)).rejects.toThrow("Missing receipt");
});

test("loads beyond a full page and preserves bookmarks without invented dates", async () => {
	const bookmark = {
		...row,
		practice_day: null,
		logged_at: null,
		due_day: null,
	};
	http.mockResolvedValueOnce(
		Response.json(
			Array.from({ length: 500 }, (_, i) => ({ ...row, id: String(i) })),
		),
	).mockResolvedValueOnce(Response.json([bookmark]));
	const entries = await loadLibrary(row.user_id);
	expect(entries).toHaveLength(501);
	expect(entries[500].status).toBe("to-solve");
	expect(entries[500]).not.toHaveProperty("dueDay");
	expect(
		new URL(String(http.mock.calls[1][0])).searchParams.get("offset"),
	).toBe("500");
});
