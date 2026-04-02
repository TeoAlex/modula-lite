/**
 * App shell: WordPress TabPanel + category content. Keeps layout concerns in one place.
 * Tabs respect category `visibleWhen` (e.g. Video only for video gallery type).
 */

import { __ } from '@wordpress/i18n';
import { TabPanel, ToggleControl } from '@wordpress/components';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { editorSchemaHasAdvancedFields } from '../data/formSchema';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { getVisibleCategories } from '../logic/categoryVisibility';
import AppHeader from './AppHeader';
import CategoryPanelContent from './CategoryPanelContent';
import EditorSaveBar from './EditorSaveBar';

export default function SettingsEditorShell({ galleryId }) {
	const { form, showAdvanced, setShowAdvanced } =
		useGallerySettingsFormBundle();
	const FormSubscribe = form.Subscribe;
	const showAdvancedToggle = editorSchemaHasAdvancedFields();

	return (
		<div className="modula-settings-editor__shell">
			<AppHeader galleryId={galleryId} />
			<EditorSaveBar />
			{showAdvancedToggle && (
				<div className="modula-settings-editor__advanced-toggle modula-settings-editor__advanced-toggle--global">
					<ToggleControl
						__nextHasNoMarginBottom
						label={__(
							'Show advanced settings',
							'modula-best-grid-gallery'
						)}
						checked={showAdvanced}
						onChange={setShowAdvanced}
					/>
				</div>
			)}
			<FormSubscribe
				selector={(s) => [
					s.values,
					s.values?.general?.type ?? '',
				]}
			>
				{([values]) => {
					const visible = getVisibleCategories(
						SETTINGS_EDITOR_CATEGORIES,
						values
					);
					const tabs = visible.map((cat) => ({
						name: cat.name,
						title: cat.title,
						className: 'modula-settings-editor__primary-tab',
					}));
					const tabKey = tabs.map((t) => t.name).join('|');
					return (
						<TabPanel
							key={tabKey}
							className="modula-settings-editor__tab-panel"
							activeClass="is-active"
							orientation="vertical"
							tabs={tabs}
						>
							{(tab) => (
								<CategoryPanelContent categoryName={tab.name} />
							)}
						</TabPanel>
					);
				}}
			</FormSubscribe>
			<p className="modula-settings-editor__footer-hint">
				{__(
					'Form state is managed by TanStack Form; the server sanitizes on save.',
					'modula-best-grid-gallery'
				)}
			</p>
		</div>
	);
}
