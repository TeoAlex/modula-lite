/**
 * Routes to the correct settings-editor shell (metabox or takeover).
 * Each shell is code-split so only the active mode loads on first paint.
 * A gallery in proofing keeps the takeover shell; Pro's proofing manager
 * opens over it as a modal.
 */
import { lazy, Suspense } from '@wordpress/element';
import {
	SettingsEditorErrorBoundary,
	SettingsEditorShellFallback,
	TakeoverSaveStatusProvider,
} from 'editor-shell';
import { TakeoverAuxiliaryPanelProvider } from '../../context/TakeoverAuxiliaryPanelContext';
import { SettingsPanelSectionsProvider } from '../../context/SettingsPanelSectionsContext';
import { GalleryTypeChangeProvider } from '../../context/GalleryTypeChangeContext';
import { LiteUpsellProvider } from '../../context/LiteUpsellContext';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import GalleryDefaultsEditorSlot from '../defaults/GalleryDefaultsEditorSlot';
import ProofingManagerSlot from '../proofing/ProofingManagerSlot';

const SettingsEditorShell = lazy(() => import('./SettingsEditorShell'));
const GalleryTakeoverShell = lazy(() => import('./GalleryTakeoverShell'));

/**
 * @param {{ galleryId: number }} props
 */
export default function GallerySettingsShellRouter({ galleryId }) {
	const { takeover } = useModulaSettingsEditorConfig();

	if (!takeover) {
		return (
			<SettingsEditorErrorBoundary>
				<Suspense fallback={<SettingsEditorShellFallback />}>
					<SettingsEditorShell galleryId={galleryId} />
				</Suspense>
			</SettingsEditorErrorBoundary>
		);
	}

	/*
	 * Defaults Root (modals) must sit under TakeoverSaveStatusProvider so apply
	 * can serialize through runPersistTask with takeover autosave.
	 */
	return (
		<SettingsEditorErrorBoundary>
			<Suspense fallback={<SettingsEditorShellFallback />}>
				<TakeoverSaveStatusProvider>
					<TakeoverAuxiliaryPanelProvider>
						<SettingsPanelSectionsProvider>
							<GalleryTypeChangeProvider>
								<LiteUpsellProvider>
									<GalleryTakeoverShell />
								</LiteUpsellProvider>
							</GalleryTypeChangeProvider>
						</SettingsPanelSectionsProvider>
					</TakeoverAuxiliaryPanelProvider>
					<GalleryDefaultsEditorSlot slot="Root" />
					<ProofingManagerSlot />
				</TakeoverSaveStatusProvider>
			</Suspense>
		</SettingsEditorErrorBoundary>
	);
}
