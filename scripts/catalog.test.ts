import { expect, test } from "vitest";
import { catalogRows, refreshCatalog } from "./catalog";
import { readFile } from "node:fs/promises";
test("deduplicate Codeforces rows, skip invalid records and retain missing ratings", () => {
	const problem = {
		contestId: 4,
		index: "A",
		name: "Watermelon",
		tags: ["math", "*special"],
	};
	expect(catalogRows([problem, problem, { ...problem, index: "" }])).toEqual([
		{
			key: "codeforces:4/A",
			title: "Watermelon",
			topics: ["Math"],
			rating: null,
		},
	]);
});
test("a failed or partial refresh preserves the last known import", async () => {
	const read = () => readFile("tmp/catalog.sql", "utf8").catch(() => null);
	const previous = await read();
	await expect(
		refreshCatalog(async () => new Response(null, { status: 503 })),
	).rejects.toThrow("unavailable");
	await expect(
		refreshCatalog(async () =>
			Response.json({ status: "OK", result: { problems: [] } }),
		),
	).rejects.toThrow("incomplete");
	expect(await read()).toBe(previous);
});
