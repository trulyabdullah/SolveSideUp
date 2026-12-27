import { test, expect } from "vitest";
import { formatDay, formatInstant } from "./dates";
test("a stored calendar day never shifts with the viewer's time zone", () => {
	expect(formatDay("2026-12-26")).toBe("26 Dec 2026");
	expect(formatDay("2026-09-03")).toBe("03 Sep 2026");
	expect(formatInstant(new Date(2026, 11, 26, 23, 59).toISOString())).toBe(
		"26 Dec 2026",
	);
});
