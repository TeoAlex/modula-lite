import { ToggleControl } from '@wordpress/components';
import { isNil } from '../../../logic/isNil';
import { isWpTruthy } from '../../../logic/wpTruthy';

/**
 * When stored value is missing, prefer schema.default so toggles with default:true
 * do not render as off on first open of older galleries.
 *
 * @param {*}      value
 * @param {Object} field
 * @return {*}
 */
function resolveToggleDisplayValue(value, field) {
	if (value !== '' && !isNil(value)) {
		return value;
	}
	if (
		field?.schema &&
		Object.prototype.hasOwnProperty.call(field.schema, 'default')
	) {
		return field.schema.default;
	}
	return value;
}

/**
 * @param {Object}           ctx
 * @param {Object}           ctx.field
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderToggleKind({
	field,
	control,
	value,
	onChange,
	disabled,
	help,
}) {
	const displayValue = resolveToggleDisplayValue(value, field);
	const stringOn = control.stringOn;
	const stringOff = control.stringOff;
	if (stringOn !== undefined && stringOff !== undefined) {
		const raw =
			displayValue === '' || isNil(displayValue)
				? stringOff
				: String(displayValue);
		const on = raw === stringOn;
		let labelText = '';
		if (typeof control.toggleLabel === 'string') {
			labelText = control.toggleLabel;
		}
		return (
			<div className="modula-settings-editor__toggle-end">
				<ToggleControl
					__nextHasNoMarginBottom
					label={labelText}
					checked={on}
					disabled={disabled}
					help={help}
					onChange={(next) => onChange(next ? stringOn : stringOff)}
				/>
			</div>
		);
	}
	return (
		<div className="modula-settings-editor__toggle-end">
			<ToggleControl
				__nextHasNoMarginBottom
				label={''}
				checked={isWpTruthy(displayValue)}
				disabled={disabled}
				onChange={(next) => {
					const schemaType = field?.schema?.type;
					let nextValue = next;
					if (schemaType === 'string') {
						nextValue = next ? '1' : '0';
					} else if (schemaType === 'integer') {
						nextValue = next ? 1 : 0;
					}
					onChange(nextValue);
				}}
			/>
		</div>
	);
}
