/**
 * Takeover Filters category: isolated filter bar preview with real positioning.
 * The live preview mounts it only once the gallery has filter names.
 */
import {
	FiltersPreviewHint,
	FiltersPreviewShell,
} from 'gallery-shared/preview';
import FiltersPreviewGalleryStub from './FiltersPreviewGalleryStub';
import FiltersPreviewBar from './FiltersPreviewBar';

/**
 * @param {{
 *   galleryId: number,
 *   groupedSettings: object,
 *   previewViewport: 'desktop'|'tablet'|'mobile',
 * }} props
 */
export default function FiltersPreviewPanel({
	galleryId,
	groupedSettings,
	previewViewport,
}) {
	return (
		<div className="modula-gallery-takeover__filters-preview">
			<FiltersPreviewHint
				groupedSettings={groupedSettings}
				previewViewport={previewViewport}
			/>
			<FiltersPreviewShell
				rootId={galleryId}
				groupedSettings={groupedSettings}
				previewViewport={previewViewport}
				bar={
					<FiltersPreviewBar
						groupedSettings={groupedSettings}
						previewViewport={previewViewport}
					/>
				}
			>
				<FiltersPreviewGalleryStub />
			</FiltersPreviewShell>
		</div>
	);
}
