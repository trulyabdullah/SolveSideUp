import { formatDay } from "./domain/dates";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LibraryEntry } from "./domain/library";
import type { Attempt } from "./domain/review";
import { loadHistory, changeReviews, type ReviewChange } from "./lib/reviews";
import {
	loadLibrary,
	savePractice,
	type PracticeInput,
	type SaveRequest,
} from "./lib/practice";

type Feedback = {
	target: string;
	error?: string;
	message?: string;
};

function successMessage({
	entry,
	result,
}: Awaited<ReturnType<typeof savePractice>>) {
	if (result === "existing")
		return "Already in your library. Kept your saved details.";
	if (result === "replayed") return "Save confirmed. No duplicate created.";
	if (entry.status === "solved")
		return "Solve saved. First review due " + formatDay(entry.dueDay) + ".";
	return "Saved for later.";
}

function failureMessage(error: unknown) {
	if (error && typeof error === "object" && "code" in error) {
		if (error.code === "22023" && "message" in error)
			return String(error.message);
		if (error.code === "42501") return "Account changed. Sign in again.";
	}
	return "Could not confirm the save. Retry to check it safely.";
}

export function usePractice(userId: string) {
	const [history, setHistory] = useState<Attempt[]>([]);
	const [historyError, setHistoryError] = useState(false);
	const [historyVersion, setHistoryVersion] = useState(0);
	const [loadedVersion, setLoadedVersion] = useState(-1);
	const [reviewError, setReviewError] = useState("");
	const [unlocked, setUnlocked] = useState<string[]>([]);
	const [entries, setEntries] = useState<LibraryEntry[] | null>(null);
	const [loadFailed, setLoadFailed] = useState(false);
	const [attempt, setAttempt] = useState(0);
	const [saving, setSaving] = useState<string | null>(null);
	const [feedback, setFeedback] = useState<Feedback | null>(null);
	const inFlight = useRef(false);
	const pending = useRef(new Map<string, SaveRequest>());

	useEffect(() => {
		let active = true;
		loadHistory(userId)
			.then((data) => {
				if (active) {
					setHistory(data);
					setLoadedVersion(historyVersion);
					setHistoryError(false);
				}
			})
			.catch(() => {
				if (active) setHistoryError(true);
			});
		return () => {
			active = false;
		};
	}, [userId, historyVersion, attempt]);

	async function review(
		change: ReviewChange,
		beforeCommit?: (rows: LibraryEntry[]) => Promise<void> | void,
	) {
		if (inFlight.current) return false;
		inFlight.current = true;
		setSaving("review");
		setReviewError("");
		setFeedback(null);
		try {
			const result = await changeReviews(userId, change);
			// A visual effect must never turn a confirmed write into a retry.
			if (beforeCommit) {
				try {
					await beforeCommit(result.entries);
				} catch {
					// The page or the animation may have gone away during the save.
				}
			}
			if (result.unlocked?.length) setUnlocked(result.unlocked);
			if (change.action === "solved" || change.action === "need_help")
				setHistoryVersion((n) => n + 1);
			if (result.removed) {
				setHistory((rows) =>
					rows.map((item) =>
						item.entry_id === result.removed
							? { ...item, entry_id: null }
							: item,
					),
				);
				pending.current.delete(result.removed);
			}
			const updated = new Map(result.entries.map((entry) => [entry.id, entry]));
			setEntries(
				(rows) =>
					rows
						?.filter((row) => row.id !== result.removed)
						.map((row) => updated.get(row.id) ?? row) ?? null,
			);
			return true;
		} catch (error) {
			setReviewError(
				error &&
					typeof error === "object" &&
					"message" in error &&
					"code" in error &&
					["22023", "P0001"].includes(String(error.code))
					? String(error.message)
					: "Could not confirm this change. Reload to check the schedule.",
			);
			return false;
		} finally {
			inFlight.current = false;
			setSaving(null);
		}
	}

	useEffect(() => {
		let active = true;
		loadLibrary(userId)
			.then((rows) => {
				if (active) setEntries(rows);
			})
			.catch(() => {
				if (active) setLoadFailed(true);
			});
		return () => {
			active = false;
		};
	}, [userId, attempt]);

	function retryLoad() {
		setLoadFailed(false);
		setAttempt((previous) => previous + 1);
	}

	async function submit(
		input: PracticeInput,
		receiptMessage?: (message: string) => void,
	): Promise<boolean> {
		// A ref closes the gap between two clicks before React can repaint.
		if (inFlight.current || !entries) return false;
		const target = input.action === "convert" ? input.entryId : "form";
		const previous = pending.current.get(target);
		const request =
			previous && JSON.stringify(previous.input) === JSON.stringify(input)
				? previous
				: { accountId: userId, requestId: crypto.randomUUID(), input };

		inFlight.current = true;
		pending.current.set(target, request);
		setSaving(target);
		setFeedback(null);
		try {
			const receipt = await savePractice(request);
			const { entry } = receipt;
			if (receipt.unlocked?.length) setUnlocked(receipt.unlocked);
			if (
				receipt.result === "solved" ||
				(receipt.result === "replayed" && entry.status === "solved")
			)
				setHistoryVersion((n) => n + 1);
			pending.current.delete(target);
			setEntries((rows) => {
				if (!rows) return rows;
				return rows.some((row) => row.id === entry.id)
					? rows.map((row) => (row.id === entry.id ? entry : row))
					: [...rows, entry];
			});
			setFeedback({ target, message: successMessage(receipt) });
			receiptMessage?.(successMessage(receipt));
			return true;
		} catch (error) {
			// Keep the exact request for a lost response. Edits get a fresh ID.
			setFeedback({ target, error: failureMessage(error) });
			return false;
		} finally {
			inFlight.current = false;
			setSaving(null);
		}
	}

	return {
		unlocked,
		clearUnlock: useCallback(() => setUnlocked([]), []),
		history,
		historyReady: loadedVersion === historyVersion,
		historyVersion,
		historyError,
		review,
		reviewError,
		clearReviewError: () => setReviewError(""),
		entries,
		loadFailed,
		retryLoad,
		saving,
		feedback,
		submit,
		clearFormFeedback() {
			if (feedback?.target === "form") setFeedback(null);
		},
	};
}
