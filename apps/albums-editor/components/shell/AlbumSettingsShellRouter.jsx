/**
 * Takeover-only shell router (milestone 1 — no metabox, no proofing).
 */
import { lazy, Suspense } from '@wordpress/element';
import { TakeoverSaveStatusProvider } from '../../context/TakeoverSaveStatusContext';
import SettingsEditorErrorBoundary from './SettingsEditorErrorBoundary';
import SettingsEditorShellFallback from './SettingsEditorShellFallback';

const AlbumTakeoverShell = lazy(() => import('./AlbumTakeoverShell'));

/**
 * @param {{ albumId: number }} props
 */
export default function AlbumSettingsShellRouter({ albumId }) {
	return (
		<SettingsEditorErrorBoundary>
			<TakeoverSaveStatusProvider>
				<Suspense fallback={<SettingsEditorShellFallback />}>
					<AlbumTakeoverShell albumId={albumId} />
				</Suspense>
			</TakeoverSaveStatusProvider>
		</SettingsEditorErrorBoundary>
	);
}
