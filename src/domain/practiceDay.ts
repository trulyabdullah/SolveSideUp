export function canLogYesterday(signupDay: string, today: string): boolean {
	return signupDay < today;
}

export function shiftDay(day: string, offset: number): string {
	// The caller already chose the local day. UTC keeps the math independent of DST.
	const date = new Date(day + "T00:00:00Z");
	date.setUTCDate(date.getUTCDate() + offset);
	return date.toISOString().slice(0, 10);
}
