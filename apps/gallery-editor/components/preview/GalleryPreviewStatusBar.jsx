/**
 * Gallery status bar — layout facts for the shared status bar. Settings
 * history lives in the top bar.
 */
import { StatusBar } from 'editor-shell';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { usePreviewReduxStoreItems } from '../../hooks/usePreviewReduxStoreItems';
import { buildPreviewStatusBarFacts } from '../../utils/buildPreviewStatusBarFacts';

/**
 * @param {{
 *   previewViewport?: 'desktop' | 'tablet' | 'mobile',
 * }} props
 */
export default function GalleryPreviewStatusBar({
	previewViewport = 'desktop',
}) {
	const { form } = useGallerySettingsFormBundle();
	const items = usePreviewReduxStoreItems();

	return (
		<form.Subscribe selector={(s) => s.values}>
			{(values) => (
				<StatusBar
					facts={buildPreviewStatusBarFacts({
						items,
						values: values || {},
						previewViewport,
					})}
				/>
			)}
		</form.Subscribe>
	);
}
