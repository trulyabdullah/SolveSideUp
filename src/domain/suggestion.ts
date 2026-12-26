export function suggest(link: string) {
	try {
		const url = new URL(link);
		if (!["http:", "https:"].includes(url.protocol)) return;
		const host = url.hostname.replace(/^www\./, "");
		const path = url.pathname.replace(/\/+$/, "");
		if (host === "codeforces.com") {
			const cf =
				path.match(/^\/problemset\/problem\/(\d+)\/([a-z0-9]\d*)$/i) ??
				path.match(/^\/contest\/(\d+)\/problem\/([a-z0-9]\d*)$/i);
			if (cf) {
				const code = cf[1] + "/" + cf[2].toUpperCase();
				return {
					key: "codeforces:" + code,
					title: "Codeforces " + code,
				};
			}
		}
		if (host === "codechef.com") {
			const code = path.match(/\/problems\/([\w]+)$/i)?.[1].toUpperCase();
			if (code) return { key: "codechef:" + code, title: code };
		}
		const slug = path
			.replace(/\/description$/, "")
			.split("/")
			.at(-1);
		if (!slug || !/[a-z]/i.test(slug) || !/^[-\w]+$/.test(slug)) return;
		const title = slug
			.split(/[-_]+/)
			.map((s) => s.slice(0, 1).toUpperCase() + s.slice(1))
			.join(" ")
			.trim();
		return {
			title: title.slice(0, 200),
			key:
				host === "leetcode.com" && path.startsWith("/problems/")
					? "leetcode:" + slug.toLowerCase()
					: undefined,
		};
	} catch {
		return;
	}
}
