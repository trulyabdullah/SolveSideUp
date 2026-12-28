import { useRef, useState } from "react";
import { parseTags } from "../domain/library";

// Only replace the last comma-delimited name. Matches come from this account's
// existing rows, so typing never issues a search request.
export function LabelInput({
	id,
	label,
	choices,
	value,
	onChange,
}: {
	id: string;
	label: string;
	choices: string[];
	value: string;
	onChange: (value: string) => void;
}) {
	const [active, setActive] = useState(-1);
	const [open, setOpen] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const prefix = value.slice(0, value.lastIndexOf(",") + 1);
	const fragment = value.slice(prefix.length).trim().toLowerCase();
	const used = new Set(parseTags(prefix));
	const matches =
		open && fragment
			? choices
					.filter((item) => !used.has(item) && item.includes(fragment))
					.slice(0, 5)
			: [];
	const expanded = matches.length > 0;
	const list = id + "-choices";
	function choose(item: string) {
		onChange([...used, item].join(", ") + ", ");
		setActive(-1);
		input.current?.focus();
	}
	return (
		<div className="label-input">
			<label htmlFor={id}>{label}</label>
			<input
				ref={input}
				id={id}
				value={value}
				autoComplete="off"
				autoCapitalize="none"
				spellCheck={false}
				role="combobox"
				aria-expanded={expanded}
				aria-autocomplete="list"
				aria-controls={expanded ? list : undefined}
				aria-describedby={id + "-hint"}
				aria-activedescendant={matches[active] ? list + active : undefined}
				onFocus={() => setOpen(true)}
				onBlur={() => {
					setOpen(false);
					setActive(-1);
					const cleaned = parseTags(value).join(", ");
					if (cleaned !== value) onChange(cleaned);
				}}
				onChange={(event) => {
					onChange(event.target.value.toLowerCase());
					setOpen(true);
					setActive(-1);
				}}
				onKeyDown={(event) => {
					if (!expanded || event.nativeEvent.isComposing) return;
					switch (event.key) {
						case "ArrowDown":
							setActive((active + 1) % matches.length);
							break;
						case "ArrowUp":
							setActive(active <= 0 ? matches.length - 1 : active - 1);
							break;
						case "Escape":
							setOpen(false);
							setActive(-1);
							break;
						case "Enter":
							if (!matches[active]) return;
							choose(matches[active]);
							break;
						default:
							return;
					}
					event.preventDefault();
					event.stopPropagation();
				}}
			/>
			{expanded && (
				<div id={list} role="listbox" aria-label={label}>
					{matches.map((item, index) => (
						<div
							key={item}
							id={list + index}
							role="option"
							aria-selected={index === active}
							onPointerDown={(e) => e.preventDefault()}
							onClick={() => choose(item)}
						>
							{item}
						</div>
					))}
				</div>
			)}
			<small id={id + "-hint"}>Separate names with commas.</small>
		</div>
	);
}
