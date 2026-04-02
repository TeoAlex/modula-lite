import { SelectControl } from '@wordpress/components';
import { getModulaSettingsEditorConfig } from '../../../config/modulaSettingsEditorConfig';
import { gateLockHint, resolveProGateLock } from '../../../logic/proGateLock';
import { isNil } from '../../../logic/isNil';

/**
 * @param {Object}           ctx
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderSelectKind({ control, value, onChange, disabled, help }) {
	const labels = control.optionLabels || {};
	const gates = control.optionGates || {};
	const editor = getModulaSettingsEditorConfig();
	const opts = Array.isArray(control.options)
		? control.options.map((o, i) => {
				const raw = Array.isArray(labels)
					? labels[i]
					: (labels[o] ?? labels[String(o)]);
				const fallback =
					typeof o === 'string' || typeof o === 'number'
						? String(o)
						: '';
				let label =
					typeof raw === 'string' && raw !== '' ? raw : fallback;
				const gate = gates[o];
				const { allowed, reason } = resolveProGateLock(gate, editor);
				if (gate && !allowed && reason) {
					const hint = gateLockHint(reason);
					if (hint) {
						label = `${label} — ${hint}`;
					}
				}
				return {
					value: o,
					label,
					disabled: Boolean(gate) && !allowed,
				};
			})
		: [];
	let v = isNil(value) || value === '' ? '' : String(value);
	if (
		v === '' &&
		Array.isArray(control.options) &&
		control.options.includes('default')
	) {
		v = 'default';
	}
	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			value={v}
			options={opts}
			onChange={onChange}
			disabled={disabled}
			help={help}
		/>
	);
}
