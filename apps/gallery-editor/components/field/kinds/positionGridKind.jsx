import { __ } from '@wordpress/i18n';
import { PositionPad } from 'admin-ui';
import { isNil } from '../../../logic/isNil';
import { ControlHelp, describedByHelp } from './ControlHelp';

const WATERMARK_CELLS = [
	'top_left',
	'top_center',
	'top_right',
	'middle_left',
	'center',
	'middle_right',
	'bottom_left',
	'bottom_center',
	'bottom_right',
];

/**
 * 3×3 slots around a gallery: edge singles + dual top/bottom and left/right.
 *
 * @type {Array<{ value: string|null, placeholder?: boolean, dual?: 'vertical'|'horizontal' }>}
 */
const EDGE_SLOTS = [
	{ value: 'top_bottom', dual: 'vertical' },
	{ value: 'top' },
	{ value: 'left_right', dual: 'horizontal' },
	{ value: 'left' },
	{ value: null, placeholder: true },
	{ value: 'right' },
	{ value: null },
	{ value: 'bottom' },
	{ value: null },
];

/**
 * @param {string[]} options
 * @return {boolean}
 */
function isWatermarkOptions(options) {
	return options.some((key) => WATERMARK_CELLS.includes(key));
}

/**
 * @param {Object}  control
 * @param {boolean} watermarkLayout
 * @return {string} Name of the position group.
 */
function positionGroupLabel(control, watermarkLayout) {
	if (
		typeof control.ariaLabel === 'string' &&
		control.ariaLabel.trim() !== ''
	) {
		return control.ariaLabel.trim();
	}

	return watermarkLayout
		? __('Watermark position', 'modula-best-grid-gallery')
		: __('Where the bar sits', 'modula-best-grid-gallery');
}

/**
 * 3×3 position matrix for watermark / overlay / filter-bar placement. The
 * nine image places are admin-ui's PositionPad; the filter bar's edge slots
 * (dual top/bottom and left/right), and a set missing some places, keep
 * their own grid.
 *
 * @param {import('../fieldControlKinds').FieldControlContext} ctx
 */
export function renderPositionGridKind({
	control,
	controlId,
	value,
	onChange,
	disabled,
	help,
}) {
	const labels = control.optionLabels || {};
	const options = Array.isArray(control.options)
		? control.options.map(String)
		: WATERMARK_CELLS;
	const watermarkLayout = isWatermarkOptions(options);
	const available = new Set(options);
	const fallback = watermarkLayout
		? String(options[0] ?? 'bottom_left')
		: String(options[0] ?? 'top');
	const current = isNil(value) || value === '' ? fallback : String(value);
	const groupLabel = positionGroupLabel(control, watermarkLayout);

	// PositionPad draws exactly the nine places, none of them off.
	if (WATERMARK_CELLS.every((key) => available.has(key))) {
		return (
			<div className="modula-settings-editor__position-grid">
				<PositionPad
					id={controlId}
					aria-label={groupLabel}
					aria-describedby={describedByHelp(controlId, help)}
					positions={WATERMARK_CELLS.map((key) => ({
						value: key,
						label: labels[key] || key,
					}))}
					value={current}
					onChange={onChange}
					disabled={disabled}
				/>
				<ControlHelp help={help} controlId={controlId} />
			</div>
		);
	}

	const slots = watermarkLayout
		? WATERMARK_CELLS.map((key) => ({ value: key }))
		: EDGE_SLOTS;

	return (
		<div className="modula-settings-editor__position-grid">
			<div
				className={`modula-settings-editor__position-grid-matrix${
					watermarkLayout ? '' : ' is-edges'
				}`}
				role="radiogroup"
				aria-label={groupLabel}
			>
				{slots.map((slot, index) => {
					if (slot.placeholder) {
						return (
							<span
								key={`ph-${index}`}
								className="modula-settings-editor__position-grid-cell is-placeholder"
								aria-hidden="true"
							/>
						);
					}
					if (!slot.value) {
						return (
							<span
								key={`empty-${index}`}
								className="modula-settings-editor__position-grid-cell is-empty"
								aria-hidden="true"
							/>
						);
					}
					const key = slot.value;
					const isAvailable = available.has(key);
					const active = isAvailable && current === key;
					const rawLabel = labels[key] || key;
					const dualClass =
						slot.dual === 'vertical'
							? ' is-dual is-dual-vertical'
							: slot.dual === 'horizontal'
								? ' is-dual is-dual-horizontal'
								: '';
					return (
						<button
							key={key}
							type="button"
							role="radio"
							aria-checked={active}
							aria-label={rawLabel}
							disabled={disabled || !isAvailable}
							className={`modula-settings-editor__position-grid-cell${
								active ? ' is-active' : ''
							}${!isAvailable ? ' is-unavailable' : ''}${dualClass}`}
							onClick={() => {
								if (!disabled && isAvailable) {
									onChange(key);
								}
							}}
						/>
					);
				})}
			</div>
			<ControlHelp help={help} controlId={controlId} />
		</div>
	);
}
