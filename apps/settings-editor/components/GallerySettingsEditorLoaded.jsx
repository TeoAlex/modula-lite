/**
 * Mounts TanStack Form provider after REST payload is ready.
 */

import { GallerySettingsFormProvider } from '../form/GallerySettingsFormContext';
import { useGallerySettingsForm } from '../form/useGallerySettingsForm';
import { TakeoverSidebarStackProvider } from '../context/TakeoverSidebarStackContext';
import { TakeoverAuxiliaryPanelProvider } from '../context/TakeoverAuxiliaryPanelContext';
import { TakeoverSaveStatusProvider } from '../context/TakeoverSaveStatusContext';
import { GalleryTypeChangeProvider } from '../context/GalleryTypeChangeContext';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import { useGalleryBootstrapQuery } from '../query/useGalleryBootstrapQuery';
import GalleryTakeoverShell from './GalleryTakeoverShell';
import SettingsEditorShell from './SettingsEditorShell';

export default function GallerySettingsEditorLoaded({
	galleryId,
	groupedPayload,
}) {
	const bundle = useGallerySettingsForm(groupedPayload, galleryId);
	const { takeover } = useModulaSettingsEditorConfig();

	/* Warm bootstrap cache for takeover as soon as settings load (declarative fetch, no prefetch effect). */
	useGalleryBootstrapQuery(takeover ? galleryId : null);

	return (
		<GallerySettingsFormProvider value={bundle}>
			<TakeoverSidebarStackProvider>
				{takeover ? (
					<TakeoverSaveStatusProvider>
						<TakeoverAuxiliaryPanelProvider>
							<GalleryTypeChangeProvider>
								<GalleryTakeoverShell />
							</GalleryTypeChangeProvider>
						</TakeoverAuxiliaryPanelProvider>
					</TakeoverSaveStatusProvider>
				) : (
					<SettingsEditorShell galleryId={galleryId} />
				)}
			</TakeoverSidebarStackProvider>
		</GallerySettingsFormProvider>
	);
}
