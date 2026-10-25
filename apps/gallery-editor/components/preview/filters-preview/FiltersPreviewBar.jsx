/**
 * The gallery's filter bar preview: gallery-shared's bar, counting the
 * gallery's images. Each bar keeps its own current chip.
 */
import {
	FiltersPreviewBar as SharedFiltersPreviewBar,
	useFiltersPreviewSelection,
} from 'gallery-shared/preview';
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
	const { currentKey, allIsCurrent, selectKey } =
		useFiltersPreviewSelection(groupedSettings);

	return (
		<SharedFiltersPreviewBar
			groupedSettings={groupedSettings}
			previewViewport={previewViewport}
			items={previewItems}
			currentKey={currentKey}
			allIsCurrent={allIsCurrent}
			onSelectKey={selectKey}
		/>
	);
}
