/**
 * Help text from editorDescription or schema.description. No tooltip when neither is set (avoid raw dotted paths).
 */

import { Tooltip } from '@wordpress/components';
import { Icon, info } from '@wordpress/icons';

/**
 * @param {Object} props
 * @param {Object} props.field Form field descriptor
 * @param {string} [props.path] Reserved for debugging; not shown when help text is missing.
 */
export default function FieldHelpInfoTip({ field }) {
	const editorDesc =
		typeof field?.editorDescription === 'string'
			? field.editorDescription.trim()
			: '';
	const schemaDesc =
		typeof field?.schema?.description === 'string'
			? field.schema.description.trim()
			: '';
	const helpText = editorDesc || schemaDesc;
	if (!helpText) {
		return null;
	}
	const tooltipText = helpText;
	const ariaLabel = helpText;
	return (
		<Tooltip text={tooltipText} delay={0} hideOnClick={false}>
			<button
				type="button"
				className="modula-settings-editor__field-path-tip"
				aria-label={ariaLabel}
				title={tooltipText}
			>
				<Icon icon={info} size={16} />
			</button>
		</Tooltip>
	);
}
