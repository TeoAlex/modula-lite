/**
 * Mounts TanStack Form provider after REST payload is ready.
 */

import { GallerySettingsFormProvider } from '../form/GallerySettingsFormContext';
import { useGallerySettingsForm } from '../form/useGallerySettingsForm';
import { TakeoverSaveStatusProvider } from '../context/TakeoverSaveStatusContext';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import GalleryTakeoverShell from './GalleryTakeoverShell';
import SettingsEditorShell from './SettingsEditorShell';

export default function GallerySettingsEditorLoaded({
	galleryId,
	groupedPayload,
}) {
	const bundle = useGallerySettingsForm(groupedPayload, galleryId);
	const { takeover } = useModulaSettingsEditorConfig();

	return (
		<GallerySettingsFormProvider value={bundle}>
			{takeover ? (
				<TakeoverSaveStatusProvider>
					<GalleryTakeoverShell />
				</TakeoverSaveStatusProvider>
			) : (
				<SettingsEditorShell galleryId={galleryId} />
			)}
		</GallerySettingsFormProvider>
	);
}
