/**
 * Shared auxiliary column header: title + optional hint + close.
 * Thin host wrapper around editor-shell's {@link AuxiliaryPanelHead}.
 */
import { AuxiliaryPanelHead } from 'editor-shell';

/**
 * @param {Object}     props
 * @param {string}     props.title
 * @param {string}     [props.description]
 * @param {() => void} props.onClose
 */
export default function AuxiliaryPanelHeadWithClose({
	title,
	description,
	onClose,
}) {
	return (
		<AuxiliaryPanelHead
			title={title}
			description={description}
			onClose={onClose}
			className="modula-gallery-takeover__reorder-head"
		/>
	);
}
