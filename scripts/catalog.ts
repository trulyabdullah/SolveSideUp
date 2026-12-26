import { mkdir, writeFile, rename } from "node:fs/promises";
import { Buffer } from "node:buffer";
import { pathToFileURL } from "node:url";

type Problem = {
	contestId: number;
	index: string;
	name: string;
	rating?: number;
	tags: string[];
};
const source = "https://codeforces.com/api/problemset.problems?lang=en";

export function catalogRows(problems: Problem[]) {
	const rows = new Map<string, object>();
	for (const p of problems) {
		if (
			!Number.isSafeInteger(p.contestId) ||
			!/^[A-Za-z0-9][0-9]*$/.test(p.index) ||
			!p.name?.trim() ||
			!Array.isArray(p.tags)
		)
			continue;
		const key = "codeforces:" + p.contestId + "/" + p.index.toUpperCase();
		rows.set(key, {
			key,
			title: p.name,
			topics: p.tags
				.filter((t) => typeof t === "string" && !t.startsWith("*"))
				.map((t) => t[0]?.toUpperCase() + t.slice(1)),
			rating: Number.isInteger(p.rating) ? String(p.rating) : null,
		});
	}
	return Array.from(rows.values());
}

export async function refreshCatalog(fetchData = fetch) {
	const response = await fetchData(source, {
		signal: AbortSignal.timeout(30000),
	});
	if (!response.ok) throw Error("Catalog unavailable. Kept existing data.");
	const data = await response.json();
	if (data.status !== "OK" || !Array.isArray(data.result?.problems))
		throw Error("Invalid Codeforces response.");
	const rows = catalogRows(data.result.problems);
	if (
		rows.length < 1000 ||
		!data.result.problems.some(
			(p: Problem) =>
				p.contestId === 4 && p.index === "A" && p.name === "Watermelon",
		)
	)
		throw Error("English catalog incomplete. Kept existing data.");
	// The upstream strings are JSON data, never interpolated as executable SQL.
	const payload = Buffer.from(JSON.stringify(rows), "utf8").toString(
		"base64",
	);
	const sql = `begin;
 insert into public.problem_catalog(problem_key,title,topics,platform_difficulty,source,fetched_at)
 select key,title,topics,rating,'Codeforces',now()
 from jsonb_to_recordset(convert_from(decode('${payload}','base64'),'UTF8')::jsonb)
 as x(key text,title text,topics text[],rating text)
 on conflict(problem_key) do update set title=excluded.title,topics=excluded.topics,
 platform_difficulty=excluded.platform_difficulty,source=excluded.source,fetched_at=excluded.fetched_at;
 do $$ declare u uuid; begin for u in select distinct user_id from public.practice_events loop
 perform practice_private.apply_awards(u); end loop; end; $$;
 select count(*) as imported from public.problem_catalog where source='Codeforces';
 commit;`;
	await mkdir("tmp", { recursive: true });
	await writeFile("tmp/catalog.sql.part", sql);
	await rename("tmp/catalog.sql.part", "tmp/catalog.sql");
	return rows.length;
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	console.log(await refreshCatalog(), "problems ready in tmp/catalog.sql");
}
