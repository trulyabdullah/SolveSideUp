import { useEffect, useState, type ReactNode } from "react";
import { Identity, useHandle } from "./components/Identity";
import { Logo } from "./components/Shell";
import { Footer } from "./components/Policies";
import { Link } from "react-router";
import App from "./App";
import { dayInZone } from "./domain/practiceDay";
import {
	loadSettings,
	finishSetup,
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
	suggestedName = "",
}: {
	userId: string;
	suggestedName?: string;
	account?: ReactNode;
}) {
	const [name, setName] = useState(
		typeof suggestedName === "string" ? suggestedName.slice(0, 60) : "",
	);
	const [handle, setHandle] = useState(
		name
			.toLowerCase()
			.replace(/[^a-z0-9_]/g, "")
			.replace(/^[^a-z]+/, "")
			.slice(0, 22),
	);
	const [settings, setSettings] = useState<AccountSettings | null>(null);
	const validation = useHandle(settings && !settings.timeZone ? handle : "");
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
			<main className="setup skeleton">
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

	async function handleSave(create = false) {
		setIsSaving(true);
		setErrorMessage("");
		try {
			const saved = create
				? await finishSetup(userId, selectedZone, handle, name)
				: await saveTimeZone(userId, selectedZone, timeZone === null);
			setSettings({ createdAt, timeZone: saved });
			setNow(new Date());
		} catch (error) {
			const duplicate =
				error &&
				typeof error === "object" &&
				"code" in error &&
				error.code === "23505";
			setErrorMessage(
				duplicate
					? "That username or account already exists. Try another name or reload."
					: create
						? "Could not save your profile. Try again."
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
				onClick={() => void handleSave()}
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
			<Logo />
			<div>
				<h1>Set up your profile</h1>
				<p>
					Your profile starts private. Change these details anytime in
					Settings.
				</p>
			</div>
			<form
				className="stack"
				onSubmit={(e) => {
					e.preventDefault();
					if (validation.ready && !isSaving) void handleSave(true);
				}}
			>
				<Identity
					handle={handle}
					name={name}
					onName={setName}
					onHandle={setHandle}
					validation={validation}
				/>
				<label>
					Practice time zone
					<select
						value={selectedZone}
						disabled={isSaving}
						onChange={(e) => setSelectedZone(e.target.value)}
					>
						{Array.from(zoneOptions, (zone) => (
							<option key={zone}>{zone}</option>
						))}
					</select>
				</label>
				{errorMessage && <p role="alert">{errorMessage}</p>}
				<button disabled={isSaving || !validation.ready}>
					Continue
				</button>
				<button
					type="button"
					className="subtle"
					disabled={isSaving}
					onClick={() => void handleSave()}
				>
					Skip for now
				</button>
			</form>
			<small>
				Skipping saves only your time zone.{" "}
				<Link to="/settings/delete">Delete account</Link>
			</small>
			{account}
			<Footer />
		</main>
	);
}
