import { __ } from '@wordpress/i18n';
import { Flex, FlexItem, TextControl } from '@wordpress/components';
import { isNil } from '../../../logic/isNil';

/**
 * @param {Object}   ctx
 * @param {Object}   ctx.control
 * @param {*}        ctx.value
 * @param {Function} ctx.onChange
 * @param {boolean}  ctx.disabled
 */
export function renderDimensionsKind({ control, value, onChange, disabled }) {
	const fields = Array.isArray(control.fields)
		? control.fields
		: ['width', 'height'];
	const obj =
		value && typeof value === 'object' && !Array.isArray(value)
			? value
			: {};
	const dimLabel = (dk) => {
		if (dk === 'width') {
			return __('Width', 'modula-best-grid-gallery');
		}
		if (dk === 'height') {
			return __('Height', 'modula-best-grid-gallery');
		}
		return dk;
	};
	return (
		<Flex
			gap={3}
			justify="flex-start"
			className="modula-settings-editor__dimensions-flex"
		>
			{fields.map((dk) => (
				<FlexItem key={dk}>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={dimLabel(dk)}
						type="number"
						value={
							isNil(obj[dk]) || obj[dk] === ''
								? ''
								: String(obj[dk])
						}
						disabled={disabled}
						onChange={(v) => {
							const parsed = v === '' ? '' : parseInt(v, 10);
							onChange({
								...obj,
								[dk]: Number.isFinite(parsed) ? parsed : 0,
							});
						}}
					/>
				</FlexItem>
			))}
		</Flex>
	);
}
