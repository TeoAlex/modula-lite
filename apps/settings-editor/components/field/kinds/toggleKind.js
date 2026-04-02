import { ToggleControl } from '@wordpress/components';
import { isNil } from '../../../logic/isNil';
import { isWpTruthy } from '../../../logic/wpTruthy';

/**
 * @param {Object}           ctx
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderToggleKind({ control, value, onChange, disabled, help }) {
	const stringOn = control.stringOn;
	const stringOff = control.stringOff;
	if (stringOn !== undefined && stringOff !== undefined) {
		const raw = value === '' || isNil(value) ? stringOff : String(value);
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
				checked={isWpTruthy(value)}
				disabled={disabled}
				onChange={(next) => onChange(next)}
			/>
		</div>
	);
}
