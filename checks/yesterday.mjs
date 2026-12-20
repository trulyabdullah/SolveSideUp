import assert from "node:assert/strict";
import { test } from "node:test";
import { canLogYesterday, shiftDay } from "../src/domain/practiceDay.ts";

// Each row is [description, signup day, today, expected result].
const cases = [
	["joined today", "2026-06-01", "2026-06-01", false],
	["joined yesterday", "2026-06-01", "2026-06-02", true],
	["joined last month", "2026-05-31", "2026-06-01", true],
	["joined several months ago", "2026-02-15", "2026-10-03", true],
	["signup is in the future", "2026-06-02", "2026-06-01", false],
	["joined on leap day", "2024-02-29", "2024-03-01", true],
];

for (const [description, signupDay, today, expected] of cases) {
	test(description, () => {
		assert.equal(canLogYesterday(signupDay, today), expected);
	});
}

test("Yesterday can be the last day of the previous month", () => {
	assert.equal(shiftDay("2026-06-01", -1), "2026-05-31");
});

test("a May 31 solve is due June 1", () => {
	assert.equal(shiftDay("2026-05-31", 1), "2026-06-01");
});

test("February 28 advances to leap day in 2024", () => {
	assert.equal(shiftDay("2024-02-28", 1), "2024-02-29");
});
