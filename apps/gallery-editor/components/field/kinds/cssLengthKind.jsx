import { useState } from '@wordpress/element';
import { UnitInput } from 'admin-ui';
import {
	formatCssLength,
	isCssLengthNumberDraft,
	parseCssLength,
} from '../cssLength';
import { renderTextKind } from './basicInputKinds';
import { ControlHelp, describedByHelp } from './ControlHelp';

/**
 * A CSS length (Gallery width) as the canvas's unit box: the number and its
 * stored unit as fixed text. There is no unit picker (pre-release decision,
 * 2026-10-21); only the number is edited.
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
	// An empty width stores no unit, so clearing "100%" and typing again
	// keeps "%" rather than the default unit.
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
						setEmptyUnit(unit);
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
