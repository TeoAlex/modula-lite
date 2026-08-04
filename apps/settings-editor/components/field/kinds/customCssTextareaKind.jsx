import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, TextareaControl } from '@wordpress/components';
import { isNil } from '../../../logic/isNil';
import ImageMetadataAiSparkleIcon from '../../image-metadata-modal/ImageMetadataAiSparkleIcon';
import CustomCssAiModal from '../../custom-css-ai/CustomCssAiModal';

/**
 * Custom CSS textarea with AI assist button.
 *
 * @param {Object}           ctx
 * @param {*}                ctx.value
 * @param {Function}         ctx.onChange
 * @param {boolean}          ctx.disabled
 * @param {string|undefined} ctx.help
 */
export function renderCustomCssTextareaKind({
	value,
	onChange,
	disabled,
	help,
}) {
	return (
		<CustomCssTextareaField
			value={value}
			onChange={onChange}
			disabled={disabled}
			help={help}
		/>
	);
}

/**
 * @param {Object}           props
 * @param {*}                props.value
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 */
function CustomCssTextareaField({ value, onChange, disabled, help }) {
	const [aiOpen, setAiOpen] = useState(false);
	const cssValue = isNil(value) ? '' : String(value);

	return (
		<div className="modula-custom-css-field">
			<div className="modula-custom-css-field__toolbar">
				<Button
					variant="secondary"
					size="compact"
					icon={<ImageMetadataAiSparkleIcon />}
					onClick={() => setAiOpen(true)}
					disabled={disabled}
				>
					{__('Generate with AI', 'modula-best-grid-gallery')}
				</Button>
			</div>
			<TextareaControl
				__next40pxDefaultSize
				value={cssValue}
				onChange={onChange}
				disabled={disabled}
				help={help}
				rows={8}
				className="modula-custom-css-field__textarea"
			/>
			<CustomCssAiModal
				isOpen={aiOpen}
				onClose={() => setAiOpen(false)}
				currentCss={cssValue}
				onApply={onChange}
			/>
		</div>
	);
}
