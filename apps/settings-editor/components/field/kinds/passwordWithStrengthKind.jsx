import { useMemo, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, TextControl } from '@wordpress/components';
import { isNil } from '../../../logic/isNil';
import { getPasswordStrengthMeta } from '../../../utils/passwordStrengthMeter';

/**
 * Gallery password field with optional reveal + WP password strength meter.
 *
 * @param {Object}           props
 * @param {*}                props.value
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 */
export function renderPasswordWithStrengthKind({
	value,
	onChange,
	disabled,
	help,
}) {
	return (
		<PasswordWithStrengthControl
			value={value}
			onChange={onChange}
			disabled={disabled}
			help={help}
		/>
	);
}

/**
 * @param {Object}           props
 * @param {*}                props.value
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 */
function PasswordWithStrengthControl({ value, onChange, disabled, help }) {
	const [revealed, setRevealed] = useState(false);
	const text = isNil(value) ? '' : String(value);
	const strength = useMemo(() => getPasswordStrengthMeta(text), [text]);

	return (
		<div className="modula-settings-editor__password-with-strength">
			<div className="modula-settings-editor__password-with-strength-input">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type={revealed ? 'text' : 'password'}
					value={text}
					onChange={onChange}
					disabled={disabled}
					autoComplete="new-password"
					spellCheck={false}
				/>
				<Button
					type="button"
					variant="secondary"
					className="modula-settings-editor__password-visibility-toggle"
					disabled={disabled}
					onClick={() => setRevealed((prev) => !prev)}
					aria-label={
						revealed
							? __('Hide password', 'modula-best-grid-gallery')
							: __('Show password', 'modula-best-grid-gallery')
					}
					aria-pressed={revealed}
					icon={revealed ? 'hidden' : 'visibility'}
					showTooltip
				/>
			</div>
			{strength.level !== 'empty' ? (
				<div
					className={`modula-settings-editor__password-strength modula-settings-editor__password-strength--${strength.level}`}
					role="status"
					aria-live="polite"
				>
					{strength.label}
				</div>
			) : null}
			{help ? (
				<p className="components-base-control__help">{help}</p>
			) : null}
		</div>
	);
}
