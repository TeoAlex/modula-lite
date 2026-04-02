import { __ } from '@wordpress/i18n';
import { Flex, FlexItem, TextControl } from '@wordpress/components';

/**
 * @param {Object}   ctx
 * @param {Object}   ctx.control
 * @param {*}        ctx.value
 * @param {Function} ctx.onChange
 * @param {boolean}  ctx.disabled
 */
export function renderTuple3Kind({ control, value, onChange, disabled }) {
	const labels = Array.isArray(control.labels)
		? control.labels
		: ['A', 'B', 'C'];
	const breakpointLabel = (key) => {
		const k = String(key).toLowerCase();
		if (k === 'desktop') {
			return __('Desktop', 'modula-best-grid-gallery');
		}
		if (k === 'tablet') {
			return __('Tablet', 'modula-best-grid-gallery');
		}
		if (k === 'mobile') {
			return __('Mobile', 'modula-best-grid-gallery');
		}
		return String(key);
	};
	const arr = Array.isArray(value) ? [...value] : [0, 0, 0];
	while (arr.length < 3) {
		arr.push(0);
	}
	return (
		<Flex gap={2} wrap className="modula-settings-editor__tuple3-flex">
			{labels.map((label, i) => (
				<FlexItem key={label}>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={breakpointLabel(label)}
						type="number"
						value={String(arr[i] ?? 0)}
						disabled={disabled}
						onChange={(v) => {
							const next = [...arr];
							const n = parseInt(v, 10);
							next[i] = Number.isFinite(n) ? n : 0;
							onChange(next);
						}}
					/>
				</FlexItem>
			))}
		</Flex>
	);
}
