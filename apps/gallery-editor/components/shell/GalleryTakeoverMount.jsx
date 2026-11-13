/**
 * Mounts the takeover shell (code-split) with its providers.
 * A gallery in proofing keeps the takeover shell; Pro's proofing manager
 * opens over it as a modal.
 */
import { lazy, Suspense } from '@wordpress/element';
import {
	EditorSaveSessionProvider,
	SettingsEditorErrorBoundary,
	SettingsEditorShellFallback,
	TakeoverSaveStatusProvider,
} from 'editor-shell';
import { getModulaSettingsEditorConfig } from '../../config/modulaSettingsEditorConfig';
import {
	GALLERY_FIRST_SAVE_ORDER,
	GALLERY_SAVE_ORDER,
} from '../../constants/gallerySaveParts';
import { TakeoverAuxiliaryPanelProvider } from '../../context/TakeoverAuxiliaryPanelContext';
import { SettingsPanelSectionsProvider } from '../../context/SettingsPanelSectionsContext';
import { GalleryTypeChangeProvider } from '../../context/GalleryTypeChangeContext';
import { LiteUpsellProvider } from '../../context/LiteUpsellContext';
import GalleryDefaultsEditorSlot from '../defaults/GalleryDefaultsEditorSlot';
import ProofingManagerSlot from '../proofing/ProofingManagerSlot';

const GalleryTakeoverShell = lazy(() => import('./GalleryTakeoverShell'));

/**
 * Whether the gallery was never saved, asked when an editor save starts.
 * Reads the status the editor opened with; ticket 06 of the explicit-save
 * spec makes it follow the first save once the post fields join the session.
 *
 * @return {boolean} True for an auto-draft.
 */
function isNeverSavedGallery() {
	return getModulaSettingsEditorConfig()?.postStatus === 'auto-draft';
}

export default function GalleryTakeoverMount() {
	/*
	 * Defaults Root (modals) must sit under TakeoverSaveStatusProvider so apply
	 * can serialize through runPersistTask with the writes that still autosave.
	 */
	return (
		<SettingsEditorErrorBoundary>
			<Suspense fallback={<SettingsEditorShellFallback />}>
				<TakeoverSaveStatusProvider>
					<EditorSaveSessionProvider
						order={GALLERY_SAVE_ORDER}
						firstSaveOrder={GALLERY_FIRST_SAVE_ORDER}
						isFirstSave={isNeverSavedGallery}
					>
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
					</EditorSaveSessionProvider>
				</TakeoverSaveStatusProvider>
			</Suspense>
		</SettingsEditorErrorBoundary>
	);
}
