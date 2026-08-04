import { RangeControl } from '@wordpress/components';

/**
 * @param {Object}           ctx
 * @param {Object}           ctx.control
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderRangeKind({ control, value, onChange, disabled, help }) {
	const min = control.min ?? 0;
	const max = control.max ?? 100;
	const step = typeof control.step === 'number' ? control.step : undefined;
	const valueFormat = control.valueFormat;

	let numericValue;
	if (valueFormat === 'px') {
		let raw;
		if (typeof value === 'string') {
			raw = value.trim();
		} else if (value === null || value === undefined) {
			raw = '';
		} else {
			raw = String(value);
		}
		const pxMatch =
			typeof raw === 'string'
				? raw.match(/^(-?\d+(?:\.\d+)?)px$/i)
				: null;
		const nFromPx = pxMatch ? parseFloat(pxMatch[1]) : Number.NaN;
		const nBare =
			typeof raw === 'string' && /^\d+$/.test(raw)
				? parseInt(raw, 10)
				: Number.NaN;
		let parsed = Number.NaN;
		if (Number.isFinite(nFromPx)) {
			parsed = nFromPx;
		} else if (Number.isFinite(nBare)) {
			parsed = nBare;
		}
		numericValue = Number.isFinite(parsed) ? parsed : min;
	} else {
		numericValue = Number(value);
	}

	let safe = Number.isFinite(numericValue) ? numericValue : min;
	safe = Math.min(max, Math.max(min, safe));

	const emit = (v) => {
		if (valueFormat === 'px') {
			onChange(`${Math.round(v)}px`);
		} else {
			onChange(v);
		}
	};

	return (
		<RangeControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={''}
			value={safe}
			onChange={(v) => emit(v)}
			min={min}
			max={max}
			step={step}
			disabled={disabled}
			help={help}
		/>
	);
}
