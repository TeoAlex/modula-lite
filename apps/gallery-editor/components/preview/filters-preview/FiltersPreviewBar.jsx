/**
 * The gallery's filter bar preview: gallery-shared's bar, counting the
 * gallery's images.
 */
import { FiltersPreviewBar as SharedFiltersPreviewBar } from 'gallery-shared/preview';
import { usePreviewReduxStoreItems } from '../../../hooks/usePreviewReduxStoreItems';

/**
 * @param {{
 *   groupedSettings: Object,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 * }} props
 */
export default function FiltersPreviewBar({
	groupedSettings,
	previewViewport = 'desktop',
}) {
	const previewItems = usePreviewReduxStoreItems(true);

	return (
		<SharedFiltersPreviewBar
			groupedSettings={groupedSettings}
			previewViewport={previewViewport}
			items={previewItems}
		/>
	);
}
