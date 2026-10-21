import { Field, joinIds, useField } from './Field';
import { UnitSelect } from './UnitSelect';

/**
 * A number with its unit in one field ("100 %", gallery width). The number
 * is free text with a decimal keypad, so the caller keeps what is typed and
 * validates it. Name the number with `<label htmlFor={id}>` (SettingsRow
 * does this) or `aria-label`.
 *
 * The unit is fixed text after the number, which also describes the number.
 * With `units` it becomes a unit menu instead; name the menu with
 * `unitLabel`.
 *
 * @param {Object}         props
 * @param {string}         props.value                Number as typed.
 * @param {Function}       props.onChange             Receives the text.
 * @param {string}         props.unit
 * @param {string[]}       [props.units]              Units to choose from; shows the unit menu.
 * @param {Function}       [props.onUnitChange]       Receives the chosen unit.
 * @param {string}         [props.unitLabel]          Name of the unit menu ("Gallery width unit"); required with `units`.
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
	units = [],
	onUnitChange,
	unitLabel = '',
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
	const hasUnitMenu = units.length > 0;
	const unitId = `${controlProps.id}-unit`;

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
					aria-describedby={joinIds(
						controlProps['aria-describedby'],
						hasUnitMenu ? '' : unitId
					)}
					type="text"
					inputMode="decimal"
					className="modula-admin-unit-input__number"
					value={value}
					disabled={disabled}
					onChange={(event) => onChange?.(event.target.value)}
					{...rest}
				/>
				{hasUnitMenu ? (
					<UnitSelect
						units={units}
						value={unit}
						onChange={onUnitChange}
						disabled={disabled}
						aria-label={unitLabel}
					/>
				) : (
					<span id={unitId} className="modula-admin-unit-input__unit">
						{unit}
					</span>
				)}
			</span>
		</Field>
	);
}
