/**
 * Mounts TanStack Form provider after REST payload is ready.
 */

import { GallerySettingsFormProvider } from '../form/GallerySettingsFormContext';
import { useGallerySettingsForm } from '../form/useGallerySettingsForm';
import GalleryTakeoverShell from './GalleryTakeoverShell';
import SettingsEditorShell from './SettingsEditorShell';

export default function GallerySettingsEditorLoaded({
	galleryId,
	groupedPayload,
}) {
	const bundle = useGallerySettingsForm(groupedPayload, galleryId);
	const takeover = window.modulaSettingsEditor?.takeover;

	return (
		<GallerySettingsFormProvider value={bundle}>
			{takeover ? (
				<GalleryTakeoverShell />
			) : (
				<SettingsEditorShell galleryId={galleryId} />
			)}
		</GallerySettingsFormProvider>
	);
}
