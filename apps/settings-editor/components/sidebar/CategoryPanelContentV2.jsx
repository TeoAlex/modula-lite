/**
 * Category settings body for sidebar layout V2.
 */
import CategoryHubPanelV2 from './CategoryHubPanelV2';
import { SETTINGS_EDITOR_CATEGORIES } from '../../constants/editorStructure';
import {
	categoryHasHubSections,
	getCategoryGroupKeys,
} from '../../logic/editorCategoryHub';
import SettingsGroupCard from '../schema/SettingsGroupCard';
import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import {
	getDisplayBucketsForFields,
	getEnrichedFieldByGroupedPath,
	getGroupKeyFromGroupedPath,
} from '../../data/formSchema';
import { isFieldVisible } from '../../logic/fieldVisibility';
import { getModulaSettingsEditorConfig } from '../../config/modulaSettingsEditorConfig';
import { shouldHideFieldForPanelUpsell } from '../../logic/proGateLock';
import SchemaFieldRow from '../schema/SchemaFieldRow';
import SchemaCompositeRow from '../schema/SchemaCompositeRow';
import SchemaCollapsibleFieldGroup from '../schema/SchemaCollapsibleFieldGroup';
import EditorUpsellBlurb from '../upsell/EditorUpsellBlurb';
import { useProofingMode } from '../../context/ProofingModeContext';
import { useProofingGalleryCapabilities } from '../../hooks/useProofingGalleryCapabilities';
import { useGalleryBootstrapQuery } from '../../query/useGalleryBootstrapQuery';
import GalleryDefaultsEditorSlot from '../defaults/GalleryDefaultsEditorSlot';

/**
 * @param {{ title: string, groupedPaths: string[] }} frame
 * @param {Object}                                    values
 * @return {{ rows: object[] }}
 */
function getNestedStackRows(frame, values) {
	const paths = Array.isArray(frame.groupedPaths) ? frame.groupedPaths : [];
	if (paths.length === 0) {
		return { rows: [] };
	}
	const editor = getModulaSettingsEditorConfig();
	const seen = new Set();
	/** @type {object[]} */
	const fields = [];
	for (const p of paths) {
		if (typeof p !== 'string') {
			continue;
		}
		const hit = getEnrichedFieldByGroupedPath(p.trim());
		if (!hit || seen.has(hit.field.groupedPath)) {
			continue;
		}
		if (shouldHideFieldForPanelUpsell(hit.field, frame, editor)) {
			continue;
		}
		if (!isFieldVisible(hit.field, values)) {
			continue;
		}
		seen.add(hit.field.groupedPath);
		fields.push(hit.field);
	}
	const rows = getDisplayBucketsForFields(fields);
	return { rows };
}

function ProofingLockButton() {
	const config = useModulaSettingsEditorConfig();
	const { canUseImageProofing } = useProofingGalleryCapabilities();
	const { lock, isLockPending, isLocked } = useProofingMode();
	const galleryId = config.galleryId ? Number(config.galleryId) : 0;
	const { data: bootstrap } = useGalleryBootstrapQuery(
		config.takeover ? galleryId : null
	);
	const hasImages =
		Array.isArray(bootstrap?.items) && bootstrap.items.length > 0;

	if (!canUseImageProofing || isLocked) {
		return null;
	}

	return (
		<div className="modula-settings-editor__proofing-lock-placeholder">
			<Button
				type="button"
				variant="secondary"
				className="modula-settings-editor__proofing-lock-placeholder-btn"
				onClick={() => lock()}
				isBusy={isLockPending}
				disabled={isLockPending || !hasImages}
			>
				{__('Lock gallery for proofing', 'modula-best-grid-gallery')}
			</Button>
			<p className="modula-settings-editor__proofing-lock-hint">
				{__(
					'Lock the gallery to open invitations, summary, and proofing settings.',
					'modula-best-grid-gallery'
				)}
			</p>
			{!hasImages ? (
				<p className="modula-settings-editor__proofing-lock-hint">
					{__(
						'Add images to the gallery before locking for proofing.',
						'modula-best-grid-gallery'
					)}
				</p>
			) : null}
		</div>
	);
}

/**
 * @param {Object} props
 * @param {string} props.categoryName
 */
export default function CategoryPanelContentV2({ categoryName }) {
	const config = useModulaSettingsEditorConfig();
	const { canUseImageProofing } = useProofingGalleryCapabilities();
	const { form } = useGallerySettingsFormBundle();
	const { stack, stackDepth, clearStack } = useTakeoverSidebarStack();

	const category = SETTINGS_EDITOR_CATEGORIES.find(
		(c) => c.name === categoryName
	);

	useEffect(() => {
		clearStack();
	}, [categoryName, clearStack]);

	if (!category) {
		return null;
	}

	if (stackDepth > 0) {
		const frame = stack[stack.length - 1];
		return (
			<div className="modula-settings-editor__category modula-settings-editor__category--nested-stack modula-settings-editor__category--nested-stack-v2">
				<form.Subscribe
					selector={(s) => ({
						...(s.values || {}),
					})}
				>
					{(values) => {
						const { rows } = getNestedStackRows(frame, values);
						const nestedUpsellPath =
							typeof frame.nestedUpsellGroupedPath === 'string'
								? frame.nestedUpsellGroupedPath.trim()
								: '';
						const nestedUpsellHit = nestedUpsellPath
							? getEnrichedFieldByGroupedPath(nestedUpsellPath)
							: null;
						const isProofingFrame = frame.groupedPaths?.some(
							(p) =>
								typeof p === 'string' &&
								p.startsWith('proofing.')
						);
						const showProofingLockBtn =
							isProofingFrame &&
							Boolean(config.takeover) &&
							canUseImageProofing;
						if (
							rows.length === 0 &&
							!nestedUpsellHit &&
							!showProofingLockBtn
						) {
							return (
								<div className="modula-settings-editor__sections">
									<p className="modula-settings-editor__placeholder">
										{__(
											'No options to show.',
											'modula-best-grid-gallery'
										)}
									</p>
								</div>
							);
						}
						return (
							<div className="modula-settings-editor__sections">
								{showProofingLockBtn ? (
									<ProofingLockButton />
								) : (
									<section
										className="modula-settings-editor__section modula-settings-editor__section--nested-panel"
										aria-label={frame.title}
									>
										<div className="modula-settings-editor__section-body">
											{nestedUpsellHit ? (
												<div className="modula-settings-editor__nested-panel-upsell">
													<EditorUpsellBlurb
														field={
															nestedUpsellHit.field
														}
													/>
												</div>
											) : null}
											<div className="modula-settings-editor__fields">
												{rows.map((row, ri) => {
													if (
														row.type === 'hierarchy'
													) {
														return (
															<SchemaCollapsibleFieldGroup
																key={`nested-hi-${row.parentField.groupedPath}`}
																parentField={
																	row.parentField
																}
																childRowBuckets={
																	row.childRowBuckets
																}
															/>
														);
													}
													if (
														row.type === 'composite'
													) {
														return (
															<SchemaCompositeRow
																key={`nested-row-${ri}`}
																fields={
																	row.fields
																}
															/>
														);
													}
													return (
														<SchemaFieldRow
															key={
																row.fields[0]
																	.groupedPath
															}
															groupKey={getGroupKeyFromGroupedPath(
																row.fields[0]
															)}
															field={
																row.fields[0]
															}
															disabled={false}
														/>
													);
												})}
											</div>
										</div>
									</section>
								)}
							</div>
						);
					}}
				</form.Subscribe>
			</div>
		);
	}

	if (categoryHasHubSections(category)) {
		return (
			<div className="modula-settings-editor__category modula-settings-editor__category--hub-v2">
				<CategoryHubPanelV2 category={category} />
				{categoryName === 'advanced' ? (
					<GalleryDefaultsEditorSlot slot="AdvancedPanel" />
				) : null}
			</div>
		);
	}

	return (
		<div className="modula-settings-editor__category modula-settings-editor__category--hub-v2">
			<div className="modula-settings-editor__sections">
				{getCategoryGroupKeys(category).map((groupKey) => (
					<SettingsGroupCard key={groupKey} groupKey={groupKey} />
				))}
			</div>
		</div>
	);
}
