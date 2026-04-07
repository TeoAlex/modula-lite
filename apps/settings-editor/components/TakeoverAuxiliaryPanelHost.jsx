/**
 * Routes takeover middle-column auxiliary UI by descriptor kind (from nav config or preview chrome).
 */
import { __ } from '@wordpress/i18n';
import { useTakeoverAuxiliaryPanel } from '../context/TakeoverAuxiliaryPanelContext';
import GalleryReorderPanel from './GalleryReorderPanel';
import FormFieldAuxiliaryPanel from './FormFieldAuxiliaryPanel';

/**
 * @param {{ galleryId: number }} props
 */
export default function TakeoverAuxiliaryPanelHost({ galleryId }) {
	const { auxiliary } = useTakeoverAuxiliaryPanel();
	if (!auxiliary) {
		return null;
	}
	const { descriptor } = auxiliary;
	if (descriptor.kind === 'galleryReorder') {
		if (!galleryId) {
			return null;
		}
		return <GalleryReorderPanel galleryId={galleryId} />;
	}
	if (
		descriptor.kind === 'formField' &&
		typeof descriptor.groupedPath === 'string' &&
		descriptor.groupedPath.trim() !== ''
	) {
		return (
			<FormFieldAuxiliaryPanel
				groupedPath={descriptor.groupedPath.trim()}
			/>
		);
	}
	return (
		<div className="modula-gallery-takeover__aux-unknown" role="alert">
			<p>
				{__(
					'This panel type is not available.',
					'modula-best-grid-gallery'
				)}
			</p>
		</div>
	);
}
