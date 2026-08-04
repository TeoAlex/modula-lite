import { isNil } from '../../../logic/isNil';

/**
 * Two-or-more-option segmented control for enum fields.
 *
 * @param {Object}           ctx
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderSegmentedEnumKind({
	control,
	value,
	onChange,
	disabled,
	help,
}) {
	const labels = control.optionLabels || {};
	const descriptions = control.optionDescriptions || {};
	const options = Array.isArray(control.options) ? control.options : [];
	const current =
		isNil(value) || value === '' ? String(options[0] ?? '') : String(value);
	const activeDescription =
		typeof descriptions[current] === 'string' ? descriptions[current] : '';

	return (
		<div className="modula-settings-editor__segmented-enum">
			<div
				className="modula-gallery-takeover__preview-segment modula-settings-editor__segmented-enum-track"
				role="group"
			>
				{options.map((option) => {
					const key = String(option);
					const rawLabel = Array.isArray(labels)
						? labels[options.indexOf(option)]
						: (labels[key] ?? labels[option] ?? key);
					const label =
						typeof rawLabel === 'string' && rawLabel !== ''
							? rawLabel
							: key;
					const isActive = current === key;
					return (
						<button
							key={key}
							type="button"
							className={
								isActive
									? 'modula-gallery-takeover__preview-segment-btn is-active'
									: 'modula-gallery-takeover__preview-segment-btn'
							}
							aria-pressed={isActive}
							disabled={disabled}
							onClick={() => onChange(key)}
						>
							{label}
						</button>
					);
				})}
			</div>
			{activeDescription ? (
				<p className="modula-settings-editor__segmented-enum-hint">
					{activeDescription}
				</p>
			) : help ? (
				<p className="modula-settings-editor__field-help">{help}</p>
			) : null}
		</div>
	);
}
