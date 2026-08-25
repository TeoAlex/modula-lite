/**
 * Mounts TanStack Form provider after REST payload is ready.
 */
import {
	AlbumSettingsFormProvider,
	useAlbumSettingsFormBundle,
} from '../../form/AlbumSettingsFormContext';
import { useAlbumSettingsForm } from '../../form/useAlbumSettingsForm';
import { TakeoverSidebarStackProvider } from '../../context/TakeoverSidebarStackContext';
import AlbumSettingsShellRouter from './AlbumSettingsShellRouter';
import { useAlbumSettingsUndoRedoShortcuts } from '../../hooks/useAlbumSettingsUndoRedoShortcuts';

function AlbumSettingsUndoRedoShortcutsMount() {
	useAlbumSettingsUndoRedoShortcuts();
	return null;
}

export default function AlbumSettingsEditorLoaded({ albumId, groupedPayload }) {
	const bundle = useAlbumSettingsForm(groupedPayload, albumId);

	return (
		<AlbumSettingsFormProvider value={bundle}>
			<AlbumSettingsUndoRedoShortcutsMount />
			<TakeoverSidebarStackProvider>
				<AlbumSettingsShellRouter albumId={albumId} />
			</TakeoverSidebarStackProvider>
		</AlbumSettingsFormProvider>
	);
}
