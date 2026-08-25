import { renderToggleKind } from './kinds/toggleKind';
import {
	renderTextKind,
	renderNumberKind,
	renderTextareaKind,
} from './kinds/basicInputKinds';
import { renderRangeKind } from './kinds/rangeKind';
import { renderSelectKind } from './kinds/selectKind';
import { renderColorKind } from './kinds/colorKind';
import { renderFallbackKind } from './kinds/fallbackKind';
import { renderSegmentedEnumKind } from './kinds/segmentedEnumKind';
import { renderPositionGridKind } from './kinds/positionGridKind';

/**
 * Maps `control.kind` to field UI (album milestone 1 — basic kinds only).
 */

const CTX_KEYS = ['field', 'control', 'value', 'onChange', 'disabled', 'help'];

function ctxPick(props) {
	/** @type {Record<string, unknown>} */
	const o = {};
	for (const k of CTX_KEYS) {
		if (props[k] !== undefined) {
			o[k] = props[k];
		}
	}
	return o;
}

/**
 * @param {Object}           props
 * @param {Object}           props.field
 * @param {Object}           props.control
 * @param {string}           props.kind
 * @param {*}                props.value
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 */
export function renderFieldControlKind(props) {
	const { kind } = props;
	const ctx = ctxPick(props);

	switch (kind) {
		case 'toggle':
		case 'toggleWithNested':
			return renderToggleKind({
				...ctx,
				control:
					kind === 'toggleWithNested'
						? { ...ctx.control, kind: 'toggle' }
						: ctx.control,
			});
		case 'text':
			return renderTextKind(ctx);
		case 'number':
			return renderNumberKind(ctx);
		case 'textarea':
			return renderTextareaKind(ctx);
		case 'range':
			return renderRangeKind(ctx);
		case 'select':
			return renderSelectKind(ctx);
		case 'segmentedEnum':
			return renderSegmentedEnumKind(ctx);
		case 'positionGrid':
			return renderPositionGridKind(ctx);
		case 'color':
			return renderColorKind(ctx);
		default:
			return renderFallbackKind({ ...ctx, kind });
	}
}
