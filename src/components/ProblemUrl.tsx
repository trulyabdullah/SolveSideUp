export function problemLink(text: string) {
	let link: URL;
	try {
		link = new URL(text.trim());
	} catch {
		return { error: "Enter a valid problem URL." } as const;
	}
	if (link.protocol !== "https:" && link.protocol !== "http:")
		return { error: "Use an HTTP or HTTPS problem link." } as const;
	if (link.username || link.password || link.href.length > 2048)
		return {
			error: "Use a link without credentials, up to 2048 characters.",
		} as const;
	return { link } as const;
}

export function ProblemUrl({
	value,
	onChange,
	sample = false,
}: {
	value: string;
	onChange: (url: string) => void;
	sample?: boolean;
}) {
	return (
		<input
			id="problem-url"
			type="url"
			autoComplete="off"
			spellCheck={false}
			autoCapitalize="none"
			required={!sample}
			placeholder={sample ? "Paste a coding problem URL" : "https://…"}
			value={value}
			onChange={(e) => onChange(e.target.value)}
		/>
	);
}
