import CompactColorControl from '../CompactColorControl';

/**
 * @param {Object}   ctx
 * @param {*}        ctx.value
 * @param {Function} ctx.onChange
 * @param {boolean}  ctx.disabled
 */
export function renderColorKind({ value, onChange, disabled }) {
	return (
		<div
			className={`modula-settings-editor__color-picker modula-settings-editor__color-picker--swatch${
				disabled ? ' is-disabled' : ''
			}`}
			aria-disabled={disabled || undefined}
		>
			<CompactColorControl
				value={value}
				onChange={onChange}
				disabled={disabled}
				variant="swatch"
			/>
		</div>
	);
}
