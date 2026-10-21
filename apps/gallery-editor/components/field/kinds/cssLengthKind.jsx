import { useState } from '@wordpress/element';
import { UnitInput } from 'admin-ui';
import {
	cssLengthDisplayUnit,
	formatCssLength,
	isCssLengthNumberDraft,
	parseCssLength,
} from '../cssLength';
import { renderTextKind } from './basicInputKinds';
import { ControlHelp, describedByHelp } from './ControlHelp';

/**
 * A CSS length (Gallery width) as the canvas's unit box: the number and its
 * stored unit as fixed text. Only the number is edited, so a saved gallery
 * keeps its unit.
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
	const { controlId, value, onChange, disabled, help } = ctx;
	const [isFreeText] = useState(() => parseCssLength(value) === null);
	const parts = parseCssLength(value);
	// Free text never shows a unit, so it needs no starting one.
	const [lastShownUnit, setLastShownUnit] = useState(parts?.unit);

	if (isFreeText || !parts) {
		return renderTextKind(ctx);
	}

	const unit = cssLengthDisplayUnit(parts, lastShownUnit);

	return (
		<>
			<UnitInput
				id={controlId}
				className="modula-settings-editor__css-length"
				value={parts.number}
				onChange={(number) => {
					if (isCssLengthNumberDraft(number)) {
						setLastShownUnit(unit);
						onChange(formatCssLength(number, unit));
					}
				}}
				unit={unit}
				disabled={disabled}
				aria-describedby={describedByHelp(controlId, help)}
			/>
			<ControlHelp help={help} controlId={controlId} />
		</>
	);
}
