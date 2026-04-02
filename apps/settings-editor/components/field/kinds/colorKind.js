import CompactColorControl from '../CompactColorControl';

/**
 * @param {Object}           ctx
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderColorKind({ value, onChange, disabled, help }) {
	return (
		<div
			className={`modula-settings-editor__color-picker${
				disabled ? ' is-disabled' : ''
			}`}
			aria-disabled={disabled || undefined}
		>
			<CompactColorControl
				value={value}
				onChange={onChange}
				disabled={disabled}
				help={help}
			/>
		</div>
	);
}
