/**
 * Body of a primary TabPanel tab — intro + stacked full-width sections.
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import SettingsGroupCard from './SettingsGroupCard';

export default function CategoryPanelContent({ categoryName }) {
	const config = useModulaSettingsEditorConfig();
	const category = SETTINGS_EDITOR_CATEGORIES.find(
		(c) => c.name === categoryName
	);
	if (!category) {
		return null;
	}
	const showProofingPlaceholder =
		categoryName === 'proofing' &&
		Boolean(config.takeover) &&
		Boolean(config.isPro);

	return (
		<div className="modula-settings-editor__category">
			<p className="modula-settings-editor__category-desc">
				{category.description}
			</p>
			{showProofingPlaceholder ? (
				<div className="modula-settings-editor__proofing-lock-placeholder">
					<Button
						type="button"
						variant="secondary"
						className="modula-settings-editor__proofing-lock-placeholder-btn"
					>
						{__(
							'Lock gallery for proofing',
							'modula-best-grid-gallery'
						)}
					</Button>
				</div>
			) : null}
			<div className="modula-settings-editor__sections">
				{category.groups.map((groupKey) => (
					<SettingsGroupCard key={groupKey} groupKey={groupKey} />
				))}
			</div>
		</div>
	);
}
