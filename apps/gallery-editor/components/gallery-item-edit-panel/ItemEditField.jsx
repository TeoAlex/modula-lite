/**
 * Stacked field of an item edit card: the label (with optional actions at
 * its end, such as AI Generate), the control, then help.
 */
import { rowHelpId } from 'admin-ui';

/**
 * @param {Object}                    props
 * @param {string}                    props.label
 * @param {string}                    [props.controlId] Labels the control; omit for a control named by `aria-label`.
 * @param {import('react').ReactNode} [props.labelEnd]  Actions after the label, outside the `<label>`.
 * @param {string}                    [props.help]      Under the control, as `rowHelpId(controlId)`.
 * @param {import('react').ReactNode} props.children
 */
export default function ItemEditField({
	label,
	controlId,
	labelEnd = null,
	help = '',
	children,
}) {
	return (
		<div className="modula-gallery-item-edit-panel__field">
			<div className="modula-gallery-item-edit-panel__field-label-line">
				{controlId ? (
					<label
						htmlFor={controlId}
						className="modula-gallery-item-edit-panel__field-label"
					>
						{label}
					</label>
				) : (
					<span className="modula-gallery-item-edit-panel__field-label">
						{label}
					</span>
				)}
				{labelEnd}
			</div>
			{children}
			{help !== '' ? (
				<p
					id={controlId ? rowHelpId(controlId) : undefined}
					className="modula-gallery-item-edit-panel__field-help"
				>
					{help}
				</p>
			) : null}
		</div>
	);
}
