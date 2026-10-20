import { Field, useField } from './Field';
import { UnitSelect } from './UnitSelect';

/**
 * A number with its unit in one field ("100 %", gallery width). The number
 * is free text with a decimal keypad, so the caller keeps what is typed and
 * validates it; the unit is a menu. Name the number with
 * `<label htmlFor={id}>` (SettingsRow does this) or `aria-label`, and the
 * unit menu with `unitLabel`.
 *
 * @param {Object}         props
 * @param {string}         props.value                Number as typed.
 * @param {Function}       props.onChange             Receives the text.
 * @param {string}         props.unit
 * @param {string[]}       props.units
 * @param {Function}       props.onUnitChange         Receives the unit.
 * @param {string}         props.unitLabel            Name of the unit menu ("Gallery width unit").
 * @param {string}         [props.error]              Shows the message and marks the field invalid.
 * @param {'field'|'full'} [props.width]
 * @param {boolean}        [props.disabled]
 * @param {string}         [props.id]
 * @param {string}         [props.className]
 * @param {string}         [props.'aria-describedby'] Extra description ids, joined with the error id.
 */
export function UnitInput({
	value = '',
	onChange,
	unit,
	units,
	onUnitChange,
	unitLabel,
	error = '',
	width,
	disabled = false,
	id,
	className = '',
	'aria-describedby': describedBy,
	...rest
}) {
	const { errorId, hasError, controlProps } = useField({
		id,
		error,
		describedBy,
	});

	return (
		<Field
			errorId={errorId}
			hasError={hasError}
			error={error}
			width={width}
		>
			<span
				className={[
					'modula-admin-unit-input',
					hasError ? 'is-invalid' : '',
					disabled ? 'is-disabled' : '',
					className,
				]
					.filter(Boolean)
					.join(' ')}
			>
				<input
					{...controlProps}
					type="text"
					inputMode="decimal"
					className="modula-admin-unit-input__number"
					value={value}
					disabled={disabled}
					onChange={(event) => onChange?.(event.target.value)}
					{...rest}
				/>
				<UnitSelect
					units={units}
					value={unit}
					onChange={onUnitChange}
					disabled={disabled}
					aria-label={unitLabel}
				/>
			</span>
		</Field>
	);
}
