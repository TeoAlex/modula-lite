/**
 * Shared auxiliary column header: title + optional hint + close (reorder-head chrome).
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { closeSmall } from '@wordpress/icons';

/**
 * @param {Object} props
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {() => void} props.onClose
 */
export default function AuxiliaryPanelHeadWithClose({
	title,
	description,
	onClose,
}) {
	return (
		<header className="modula-gallery-takeover__reorder-head">
			<div className="modula-gallery-takeover__reorder-head-text">
				<h2 className="modula-gallery-takeover__reorder-title">{title}</h2>
				{description ? (
					<p className="modula-gallery-takeover__reorder-hint">
						{description}
					</p>
				) : null}
			</div>
			<Button
				type="button"
				variant="tertiary"
				className="modula-gallery-takeover__reorder-head-close"
				icon={closeSmall}
				aria-label={__('Close panel', 'modula-best-grid-gallery')}
				onClick={onClose}
			/>
		</header>
	);
}
