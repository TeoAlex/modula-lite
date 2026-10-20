/**
 * The editor's unit menu: a native select drawn as dotted-underlined text
 * after a number (Range's unit box, UnitInput). It shows only the unit, so
 * name it with `aria-label` ("Gallery width unit").
 *
 * @param {Object}   props
 * @param {string[]} props.units
 * @param {string}   props.value
 * @param {Function} [props.onChange] Receives the unit.
 * @param {boolean}  [props.disabled]
 */
export function UnitSelect({
	units,
	value,
	onChange,
	disabled = false,
	...rest
}) {
	return (
		<select
			className="modula-admin-unit-select"
			value={value}
			disabled={disabled}
			onChange={(event) => onChange?.(event.target.value)}
			{...rest}
		>
			{units.map((unit) => (
				<option key={unit} value={unit}>
					{unit}
				</option>
			))}
		</select>
	);
}
