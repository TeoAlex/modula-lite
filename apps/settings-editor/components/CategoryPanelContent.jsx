/**
 * Body of a primary TabPanel tab — intro + stacked full-width sections.
 * When the sidebar stack has frames, shows nested virtual levels (Back + fields).
 */
import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Icon, chevronLeft } from '@wordpress/icons';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { useTakeoverSidebarStack } from '../context/TakeoverSidebarStackContext';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from '../logic/fieldVisibility';
import SettingsGroupCard from './SettingsGroupCard';
import SchemaFieldRow from './SchemaFieldRow';

/**
 * @param {Object} props
 * @param {string} props.categoryName
 */
export default function CategoryPanelContent({ categoryName }) {
	const config = useModulaSettingsEditorConfig();
	const { form } = useGallerySettingsFormBundle();
	const { stack, stackDepth, popFrame, clearStack } =
		useTakeoverSidebarStack();

	const category = SETTINGS_EDITOR_CATEGORIES.find(
		(c) => c.name === categoryName
	);
	if (!category) {
		return null;
	}

	useEffect(() => {
		clearStack();
	}, [categoryName, clearStack]);

	const showProofingPlaceholder =
		categoryName === 'proofing' &&
		Boolean(config.takeover) &&
		Boolean(config.isPro);

	if (stackDepth > 0) {
		const frame = stack[stack.length - 1];
		return (
			<div className="modula-settings-editor__category modula-settings-editor__category--nested-stack">
				<div className="modula-settings-editor__nested-sidebar-head">
					<Button
						type="button"
						variant="tertiary"
						className="modula-settings-editor__nested-sidebar-back"
						onClick={popFrame}
					>
						<Icon icon={chevronLeft} size={18} aria-hidden="true" />
						<span>
							{__('Back', 'modula-best-grid-gallery')}
						</span>
					</Button>
					<h2 className="modula-settings-editor__nested-sidebar-title">
						{frame.title}
					</h2>
				</div>
				<form.Subscribe selector={(s) => s.values}>
					{(values) => (
						<div className="modula-settings-editor__sections">
							{frame.groupedPaths.map((path) => {
								const hit = getEnrichedFieldByGroupedPath(path);
								if (!hit || !isFieldVisible(hit.field, values)) {
									return null;
								}
								return (
									<section
										key={path}
										className="modula-settings-editor__section"
										aria-labelledby={`modula-nested-${path.replace(/\./g, '-')}`}
									>
										<div className="modula-settings-editor__section-body">
											<div className="modula-settings-editor__fields">
												<SchemaFieldRow
													groupKey={hit.groupId}
													field={hit.field}
													disabled={false}
												/>
											</div>
										</div>
									</section>
								);
							})}
						</div>
					)}
				</form.Subscribe>
			</div>
		);
	}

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
