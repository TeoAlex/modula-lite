import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { UnitInput } from 'admin-ui';
import {
	CSS_LENGTH_UNITS,
	formatCssLength,
	isCssLengthNumberDraft,
	parseCssLength,
} from '../cssLength';
import { renderTextKind } from './basicInputKinds';
import { ControlHelp, describedByHelp } from './ControlHelp';

/**
 * A CSS length (Gallery width) as the canvas's unit box: the number and a
 * unit menu.
 *
 * @param {import('../fieldControlKinds').FieldControlContext} ctx
 */
export function renderCssLengthKind(ctx) {
	return <CssLengthField ctx={ctx} />;
}

/**
 * A stored value the box cannot read ("auto", "calc(…)") keeps the plain
 * text field for as long as the field is shown, so nothing is lost and the
 * field does not swap controls while the user types.
 *
 * @param {Object}                                             props
 * @param {import('../fieldControlKinds').FieldControlContext} props.ctx
 */
function CssLengthField({ ctx }) {
	const { controlId, label, value, onChange, disabled, help } = ctx;
	const [isFreeText] = useState(() => parseCssLength(value) === null);
	const parts = parseCssLength(value);
	// An empty width stores no unit, so the menu keeps the one last chosen.
	const [emptyUnit, setEmptyUnit] = useState(parts?.unit ?? 'px');

	if (isFreeText || !parts) {
		return renderTextKind(ctx);
	}

	const unit = parts.number === '' ? emptyUnit : parts.unit;

	return (
		<>
			<UnitInput
				id={controlId}
				className="modula-settings-editor__css-length"
				value={parts.number}
				onChange={(number) => {
					if (isCssLengthNumberDraft(number)) {
						onChange(formatCssLength(number, unit));
					}
				}}
				unit={unit}
				units={CSS_LENGTH_UNITS}
				onUnitChange={(nextUnit) => {
					setEmptyUnit(nextUnit);
					onChange(formatCssLength(parts.number, nextUnit));
				}}
				unitLabel={sprintf(
					/* translators: %s: setting name, e.g. Gallery width. */
					__('%s unit', 'modula-best-grid-gallery'),
					label
				)}
				disabled={disabled}
				aria-describedby={describedByHelp(controlId, help)}
			/>
			<ControlHelp help={help} controlId={controlId} />
		</>
	);
}
