const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export function formatDay(day: string) {
	const [year, month, date] = day.slice(0, 10).split("-");
	return [date, months[Number(month) - 1], year].join(" ");
}
export function formatInstant(value: string) {
	const d = new Date(value);
	return formatDay(
		[
			d.getFullYear(),
			d.getMonth() + 1,
			String(d.getDate()).padStart(2, "0"),
		].join("-"),
	);
}
