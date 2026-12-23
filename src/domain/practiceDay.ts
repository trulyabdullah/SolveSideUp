export function canLogYesterday(signupDay: string, today: string): boolean {
	return signupDay < today;
}

export function shiftDay(day: string, offset: number): string {
	// The caller already chose the local day. UTC keeps the math independent of DST.
	const date = new Date(day + "T00:00:00Z");
	date.setUTCDate(date.getUTCDate() + offset);
	return date.toISOString().slice(0, 10);
}

export function dayInZone(instant: Date, timeZone: string): string {
	const formatter = new Intl.DateTimeFormat("en-US", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	});
	const parts = formatter.formatToParts(instant);
	const { year, month, day } = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return [year, month, day].join("-");
}
