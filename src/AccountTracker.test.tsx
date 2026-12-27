// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountTracker from "./AccountTracker";
vi.mock("./lib/supabase", () => ({
	supabase: { rpc: async () => ({ data: true, error: null }) },
}));
vi.mock("./lib/community", () => ({ getProfile: async () => null }));
import { MemoryRouter } from "react-router";
vi.mock("./lib/reviews", () => ({
	loadHistory: async () => [],
	changeReviews: vi.fn(),
}));
import { loadSettings, finishSetup, saveTimeZone } from "./lib/accountSettings";
import { loadLibrary } from "./lib/practice";

vi.mock("./lib/accountSettings", () => ({
	loadSettings: vi.fn(),
	saveTimeZone: vi.fn(),
	finishSetup: vi.fn(),
}));
vi.mock("./lib/practice", () => ({ loadLibrary: vi.fn() }));

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.resetAllMocks();
});

test("settings gate the library and only a saved zone changes Yesterday", async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-06-01T01:00:00Z"));
	const user = userEvent.setup();
	const createdAt = "2026-05-31T22:30:00Z";
	vi.mocked(loadSettings).mockResolvedValueOnce({
		createdAt,
		timeZone: null,
		hasUsername: false,
	});
	vi.mocked(loadLibrary).mockResolvedValue([]);
	vi.mocked(finishSetup).mockResolvedValueOnce("UTC");
	vi.mocked(saveTimeZone).mockImplementation(async (_id, zone) => zone);

	render(
		<MemoryRouter initialEntries={["/settings"]}>
			<AccountTracker userId="b" />
		</MemoryRouter>,
	);
	const zone = await screen.findByLabelText("Practice time zone");
	expect(loadLibrary).not.toHaveBeenCalled();
	await user.selectOptions(zone, "UTC");
	expect(screen.queryByText("Skip for now")).toBeNull();
	await user.type(screen.getByLabelText("Username"), "journal");
	await screen.findByText("Available");
	await user.click(screen.getByRole("button", { name: "Continue" }));
	expect(finishSetup).toHaveBeenCalledWith("b", "UTC", "journal", "");
	await user.click(
		await screen.findByRole("button", { name: "Log problem" }),
	);
	const yesterday = await screen.findByRole<HTMLInputElement>("radio", {
		name: "Yesterday",
	});
	expect(yesterday.disabled).toBe(false);
	// The dropdown can use either spelling depending on the JS runtime.
	const currentZone =
		screen.getByLabelText<HTMLSelectElement>("Practice time zone");
	const india = [...currentZone.options].find((option) =>
		["Asia/Calcutta", "Asia/Kolkata"].includes(option.value),
	)!;
	await user.selectOptions(currentZone, india.value);
	expect(yesterday.disabled).toBe(false);
	await user.click(screen.getByRole("button", { name: "Save time zone" }));
	expect(saveTimeZone).toHaveBeenCalledWith("b", india.value);
	expect(yesterday.disabled).toBe(true);
	expect(loadLibrary).toHaveBeenCalledTimes(1);
});

test("failed initial settings save leaves the selected zone and hides private entries", async () => {
	const user = userEvent.setup();
	vi.mocked(loadSettings).mockResolvedValueOnce({
		createdAt: "2026-01-01T00:00:00Z",
		timeZone: "UTC",
		hasUsername: false,
	});
	vi.mocked(finishSetup).mockRejectedValueOnce(new Error("offline"));
	render(
		<MemoryRouter>
			<AccountTracker userId="b" />
		</MemoryRouter>,
	);
	const zone =
		await screen.findByLabelText<HTMLSelectElement>("Practice time zone");
	await user.selectOptions(zone, "UTC");
	expect(screen.queryByText("Skip for now")).toBeNull();
	await user.type(screen.getByLabelText("Username"), "journal");
	await screen.findByText("Available");
	await user.click(screen.getByRole("button", { name: "Continue" }));
	expect(screen.getByRole("alert").textContent).toContain("Try again");
	expect(zone.value).toBe("UTC");
	expect(loadLibrary).not.toHaveBeenCalled();
});
