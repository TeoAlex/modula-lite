/**
 * Album takeover shell — sidebar settings + placeholder canvas (no live preview).
 */
import { useState } from '@wordpress/element';
import { SETTINGS_EDITOR_CATEGORIES } from '../../constants/editorStructure';
import { useModulaAlbumsEditorConfig } from '../../hooks/useModulaAlbumsEditorConfig';
import { getTakeoverStateFromLocationHash } from '../../logic/settingsEditorHash';
import { useTakeoverSaveStatus } from '../../context/TakeoverSaveStatusContext';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import { useTakeoverPostMeta } from '../../hooks/useTakeoverPostMeta';
import { useTakeoverSidebarStateSync } from '../../hooks/useTakeoverSidebarStateSync';
import { getAlbumListUrl } from '../../utils/albumAdminUrls';
import AlbumSidebarRail from '../sidebar/AlbumSidebarRail';
import AlbumTakeoverTopBar from './AlbumTakeoverTopBar';
import TakeoverSettingsAutosave from './TakeoverSettingsAutosave';
import AlbumPreviewCanvasToolbar from '../preview/AlbumPreviewCanvasToolbar';
import AlbumPreviewPlaceholder from '../preview/AlbumPreviewPlaceholder';
import AlbumPreviewStatusBar from '../preview/AlbumPreviewStatusBar';

const initialTakeoverUi = getTakeoverStateFromLocationHash(
	SETTINGS_EDITOR_CATEGORIES
);

/**
 * @param {{ albumId: number }} props
 */
export default function AlbumTakeoverShell({ albumId }) {
	const config = useModulaAlbumsEditorConfig();
	const { runPersistTask } = useTakeoverSaveStatus();
	const { stack } = useTakeoverSidebarStack();
	const [activeCategory, setActiveCategory] = useState(
		initialTakeoverUi.activeCategory
	);
	const [previewViewport, setPreviewViewport] = useState(
		/** @type {'desktop'|'tablet'|'mobile'} */ ('desktop')
	);
	const adminUrl = getAlbumListUrl(config);
	const docsUrl = config.modulaDocsBaseUrl || '';
	const { liveTitle, setLiveTitle, commitPostTitle } = useTakeoverPostMeta({
		albumId,
		initialTitle: config.postTitle || '',
		initialStatus: config.postStatus || '',
		initialStatusLabel: config.postStatusLabel || '',
		runPersistTask,
	});

	const previewWrapExtra =
		previewViewport === 'mobile'
			? ' modula-album-takeover__preview-wrap--mobile'
			: previewViewport === 'tablet'
				? ' modula-album-takeover__preview-wrap--tablet'
				: '';

	useTakeoverSidebarStateSync({
		categories: SETTINGS_EDITOR_CATEGORIES,
		activeCategory,
		setActiveCategory,
	});

	return (
		<div className="modula-album-takeover__shell modula-album-takeover__shell--redesign-sidebar">
			<TakeoverSettingsAutosave />
			<AlbumTakeoverTopBar
				albumId={albumId}
				postTitle={liveTitle}
				onPostTitleChange={setLiveTitle}
				onPostTitleCommit={commitPostTitle}
				adminUrl={adminUrl}
			/>
			<div className="modula-album-takeover__workspace">
				<AlbumSidebarRail
					activeCategory={activeCategory}
					setActiveCategory={setActiveCategory}
					docsUrl={docsUrl}
				/>
				<div className="modula-album-takeover__canvas-column">
					<AlbumPreviewCanvasToolbar
						previewViewport={previewViewport}
						onPreviewViewportChange={setPreviewViewport}
					/>
					<div className="modula-album-takeover__redesign-stage">
						<div className="modula-album-takeover__preview-column">
							<main
								id="modula-album-takeover-main"
								className="modula-album-takeover__main"
								tabIndex={-1}
								aria-labelledby="modula-takeover-topbar-title"
							>
								<div className="modula-album-takeover__preview-card">
									<div
										className={`modula-album-takeover__preview-wrap${previewWrapExtra}`}
									>
										<div className="modula-album-takeover__live-preview-body">
											<AlbumPreviewPlaceholder
												stackDepth={stack.length}
											/>
										</div>
									</div>
								</div>
							</main>
						</div>
					</div>
					<AlbumPreviewStatusBar previewViewport={previewViewport} />
				</div>
			</div>
		</div>
	);
}
