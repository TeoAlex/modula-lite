import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, Textarea } from 'admin-ui';
import { isNil } from '../../../logic/isNil';
import ImageMetadataAiSparkleIcon from '../../image-metadata-modal/ImageMetadataAiSparkleIcon';
import CustomCssAiModal from '../../custom-css-ai/CustomCssAiModal';
import { ControlHelp, describedByHelp } from './ControlHelp';

/**
 * Custom CSS textarea with AI assist button.
 *
 * @param {import('../fieldControlKinds').FieldControlContext} ctx
 */
export function renderCustomCssTextareaKind({
	controlId,
	value,
	onChange,
	disabled,
	help,
}) {
	return (
		<CustomCssTextareaField
			controlId={controlId}
			value={value}
			onChange={onChange}
			disabled={disabled}
			help={help}
		/>
	);
}

/**
 * @param {Object}           props
 * @param {string}           props.controlId
 * @param {*}                props.value
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 */
function CustomCssTextareaField({
	controlId,
	value,
	onChange,
	disabled,
	help,
}) {
	const [aiOpen, setAiOpen] = useState(false);
	const cssValue = isNil(value) ? '' : String(value);

	return (
		<div className="modula-custom-css-field">
			<Textarea
				id={controlId}
				value={cssValue}
				onChange={onChange}
				disabled={disabled}
				rows={8}
				className="modula-settings-editor__code-textarea modula-custom-css-field__textarea"
				aria-label={__('Custom CSS', 'modula-best-grid-gallery')}
				aria-describedby={describedByHelp(controlId, help)}
				spellCheck={false}
			/>
			<div className="modula-custom-css-field__toolbar">
				<Button
					disabled={disabled}
					onClick={() => setAiOpen(true)}
					className="modula-custom-css-field__ai-btn"
					icon={<ImageMetadataAiSparkleIcon />}
				>
					{__(
						'Describe the change instead',
						'modula-best-grid-gallery'
					)}
				</Button>
			</div>
			<ControlHelp help={help} controlId={controlId} />
			<CustomCssAiModal
				isOpen={aiOpen}
				onClose={() => setAiOpen(false)}
				currentCss={cssValue}
				onApply={onChange}
			/>
		</div>
	);
}
