/**
 * A setting's label line plus its reset dot: the dot marks a value that
 * differs from the default and turns into a cross that resets it.
 */
import { __, sprintf } from '@wordpress/i18n';
import { ResetButton } from 'admin-ui';

/**
 * @param {string} [label]
 * @return {string} Reset button name.
 */
function resetLabel(label) {
	if (typeof label !== 'string' || label.trim() === '') {
		return __('Reset to default', 'modula-best-grid-gallery');
	}

	return sprintf(
		/* translators: %s: setting name, e.g. "Gutter". */
		__('Reset %s to default', 'modula-best-grid-gallery'),
		label.trim()
	);
}

/**
 * @param {Object}                    props
 * @param {boolean}                   props.dirty
 * @param {Function}                  props.onReset
 * @param {string}                    [props.label]  Setting name, for the reset button's name.
 * @param {import('react').ReactNode} props.children Label + optional help tip
 */
export default function SchemaFieldDirtyChrome({
	dirty,
	onReset,
	label,
	children,
}) {
	const showReset = dirty && typeof onReset === 'function';

	return (
		<>
			{children}
			{showReset ? (
				<ResetButton
					className="modula-settings-editor__field-reset"
					label={resetLabel(label)}
					onReset={onReset}
				/>
			) : null}
		</>
	);
}
