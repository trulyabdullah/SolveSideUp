import { useEffect, useState, type ReactNode } from "react";
import App from "./App";
import { dayInZone } from "./domain/practiceDay";
import {
	loadSettings,
	saveTimeZone,
	type AccountSettings,
} from "./lib/accountSettings";

const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const zones = new Set([
	"UTC",
	deviceZone,
	...Intl.supportedValuesOf("timeZone"),
]);

export default function AccountTracker({
	userId,
	account,
}: {
	userId: string;
	account?: ReactNode;
}) {
	const [settings, setSettings] = useState<AccountSettings | null>(null);
	const [selectedZone, setSelectedZone] = useState(deviceZone);
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [now, setNow] = useState(() => new Date());

	useEffect(() => {
		let active = true;

		loadSettings(userId)
			.then((account) => {
				if (!active) return;
				setSettings(account);
				setSelectedZone(account.timeZone ?? deviceZone);
			})
			.catch(() => {
				if (active)
					setErrorMessage(
						"Could not load settings. Reload to retry.",
					);
			});

		return () => {
			active = false;
		};
	}, [userId]);

	useEffect(() => {
		const refreshClock = () => setNow(new Date());
		const timer = window.setInterval(refreshClock, 60_000);
		window.addEventListener("focus", refreshClock);
		return () => {
			window.clearInterval(timer);
			window.removeEventListener("focus", refreshClock);
		};
	}, []);

	if (!settings) {
		return errorMessage ? (
			<main>
				<p role="alert">{errorMessage}</p>
			</main>
		) : (
			<main>
				<p role="status">Loading account settings…</p>
			</main>
		);
	}

	const { createdAt, timeZone } = settings;
	const zoneOptions = new Set(zones);
	if (timeZone) zoneOptions.add(timeZone);

	let dates: { signUpDay: string; today: string } | undefined;
	if (timeZone) {
		try {
			dates = {
				signUpDay: dayInZone(new Date(createdAt), timeZone),
				today: dayInZone(now, timeZone),
			};
		} catch {
			// Another browser may have saved a time zone this device cannot use.
		}
	}

	async function handleSave() {
		setIsSaving(true);
		setErrorMessage("");
		try {
			const saved = await saveTimeZone(
				userId,
				selectedZone,
				timeZone === null,
			);
			setSettings({ createdAt, timeZone: saved });
			setNow(new Date());
		} catch (error) {
			const duplicate =
				error instanceof Error &&
				"code" in error &&
				error.code === "23505";
			setErrorMessage(
				duplicate
					? "Settings already exist. Reload to use them."
					: "Could not save the time zone. Try again.",
			);
		} finally {
			setIsSaving(false);
		}
	}

	const zoneForm = (
		<section className="panel zone-settings" aria-label="Account settings">
			<label htmlFor="zone">Practice time zone</label>
			<select
				id="zone"
				value={selectedZone}
				disabled={isSaving}
				onChange={(event) => setSelectedZone(event.currentTarget.value)}
			>
				{Array.from(zoneOptions, (zone) => (
					<option key={zone} value={zone}>
						{zone}
					</option>
				))}
			</select>
			<button
				type="button"
				disabled={isSaving || selectedZone === timeZone}
				onClick={handleSave}
			>
				{isSaving ? "Saving…" : "Save time zone"}
			</button>
			{errorMessage && <p role="alert">{errorMessage}</p>}
		</section>
	);
	if (dates)
		return (
			<App userId={userId} {...dates} zone={zoneForm} account={account} />
		);
	return (
		<main className="setup stack">
			<h1>Set your practice day</h1>
			<p>
				{timeZone
					? "Choose a time zone supported by this browser."
					: "Save your time zone to start practicing. This decides when a new day begins."}
			</p>
			{zoneForm}
			{account}
		</main>
	);
}
