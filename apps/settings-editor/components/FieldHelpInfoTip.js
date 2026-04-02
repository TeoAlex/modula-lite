/**
 * Help text (from schema / PHP editorDescription) with path fallback for the info tooltip.
 */

import { __, sprintf } from '@wordpress/i18n';
import { Tooltip } from '@wordpress/components';
import { Icon, info } from '@wordpress/icons';

/**
 * @param {Object} props
 * @param {Object} props.field Form field descriptor
 * @param {string} props.path  Dotted path (e.g. layout.gutter)
 */
export default function FieldHelpInfoTip({ field, path }) {
	const editorDesc =
		typeof field?.editorDescription === 'string'
			? field.editorDescription.trim()
			: '';
	const schemaDesc =
		typeof field?.schema?.description === 'string'
			? field.schema.description.trim()
			: '';
	const helpText = editorDesc || schemaDesc;
	const fallbackPath = typeof path === 'string' && path !== '' ? path : '';
	const tooltipText = helpText || fallbackPath;
	if (!tooltipText) {
		return null;
	}
	const ariaLabel = helpText
		? helpText
		: sprintf(
				/* translators: %s: dotted settings path */
				__('Field path: %s', 'modula-best-grid-gallery'),
				fallbackPath
			);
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
