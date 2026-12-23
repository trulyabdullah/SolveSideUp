type SelectFieldProps<Value extends string> = {
	id: string;
	label: string;
	options: readonly Value[];
	value: NoInfer<Value>;
	onChange: (value: Value) => void;
	optionLabels?: Partial<Record<Value, string>>;
};

export default function SelectField<Value extends string>({
	id,
	label,
	options,
	value,
	onChange,
	optionLabels,
}: SelectFieldProps<Value>) {
	function getOptionLabel(option: Value) {
		if (!optionLabels || !Object.hasOwn(optionLabels, option)) return option;
		return optionLabels[option] ?? option;
	}

	return (
		<label htmlFor={id}>
			{label}
			<select
				id={id}
				value={value}
				onChange={(event) => {
					const selectedValue = options.find(
						(option) => option === event.currentTarget.value,
					);
					if (selectedValue !== undefined) {
						onChange(selectedValue);
					}
				}}
			>
				{options.map((option) => (
					<option key={option} value={option}>
						{getOptionLabel(option)}
					</option>
				))}
			</select>
		</label>
	);
}
