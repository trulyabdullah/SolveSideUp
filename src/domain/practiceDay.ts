export function canLogYesterday(signupDay: string, today: string): boolean {
	return signupDay < today;
}
