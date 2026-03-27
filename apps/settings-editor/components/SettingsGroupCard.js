/**
 * One settings group: schema-driven fields via TanStack Form.
 * Renders nothing when every field is hidden (gallery type / rules / advanced).
 */

import { __ } from '@wordpress/i18n';
import { ExternalLink, Notice } from '@wordpress/components';
import { GROUP_LABELS } from '../constants/editorStructure';
import { LITE_LOCKED_GROUP_IDS } from '../constants/liteLockedGroupIds';
import {
	getDisplayBucketsForFields,
	getEnrichedFieldsForGroup,
} from '../data/formSchema';
import { isFieldVisible } from '../logic/fieldVisibility';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import SchemaFieldRow from './SchemaFieldRow';
import SchemaCompositeRow from './SchemaCompositeRow';
import SchemaCollapsibleFieldGroup from './SchemaCollapsibleFieldGroup';

export default function SettingsGroupCard({ groupKey }) {
	const { form, showAdvanced } = useGallerySettingsFormBundle();
	const title = GROUP_LABELS[groupKey] || groupKey;
	const schemaFields = getEnrichedFieldsForGroup(groupKey);
	const config = window.modulaSettingsEditor || {};
	const isPro = Boolean(config.isPro);
	const sectionLocked = LITE_LOCKED_GROUP_IDS.has(groupKey) && !isPro;

	if (!schemaFields || schemaFields.length === 0) {
		return (
			<section
				className="modula-settings-editor__section"
				aria-labelledby={`modula-se-${groupKey}`}
			>
				<div className="modula-settings-editor__section-body">
					<p className="modula-settings-editor__placeholder">
						{__(
							'No form schema entries for this group.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
			</section>
		);
	}

	return (
		<form.Subscribe selector={(s) => s.values}>
			{(values) => {
				let visible = schemaFields.filter((f) =>
					isFieldVisible(f, values)
				);
				visible = visible.filter(
					(f) => !f.editorUi?.advancedOnly || showAdvanced
				);
				if (visible.length === 0) {
					if (groupKey === 'proofing' && sectionLocked) {
						return (
							<section
								className="modula-settings-editor__section"
								aria-labelledby={`modula-se-${groupKey}`}
							>
								<header className="modula-settings-editor__section-head">
									<div className="modula-settings-editor__section-titles">
										<h3
											id={`modula-se-${groupKey}`}
											className="modula-settings-editor__section-title"
										>
											{title}
										</h3>
									</div>
								</header>
								<div className="modula-settings-editor__section-body">
									<Notice status="info" isDismissible={false}>
										{__(
											'This section is included with Modula Pro. Fields are read-only until upgraded.',
											'modula-best-grid-gallery'
										)}{' '}
										{config.upgradeUrl ? (
											<ExternalLink href={config.upgradeUrl}>
												{__(
													'View Pro plans',
													'modula-best-grid-gallery'
												)}
											</ExternalLink>
										) : null}
									</Notice>
								</div>
							</section>
						);
					}
					return null;
				}
				const rows = getDisplayBucketsForFields(visible);
				return (
					<section
						className="modula-settings-editor__section"
						aria-labelledby={`modula-se-${groupKey}`}
					>
						<header className="modula-settings-editor__section-head">
							<div className="modula-settings-editor__section-titles">
								<h3
									id={`modula-se-${groupKey}`}
									className="modula-settings-editor__section-title"
								>
									{title}
								</h3>
							</div>
						</header>
						<div className="modula-settings-editor__section-body">
							{sectionLocked && (
								<Notice status="info" isDismissible={false}>
									{__(
										'This section is included with Modula Pro. Fields are read-only until upgraded.',
										'modula-best-grid-gallery'
									)}{' '}
									{config.upgradeUrl ? (
										<ExternalLink href={config.upgradeUrl}>
											{__(
												'View Pro plans',
												'modula-best-grid-gallery'
											)}
										</ExternalLink>
									) : null}
								</Notice>
							)}
							<div className="modula-settings-editor__fields">
								{rows.map((row, ri) => {
									if (row.type === 'hierarchy') {
										return (
											<SchemaCollapsibleFieldGroup
												key={`${groupKey}-hi-${row.parentField.groupedPath}`}
												groupKey={groupKey}
												parentField={row.parentField}
												childRowBuckets={
													row.childRowBuckets
												}
												disabled={sectionLocked}
											/>
										);
									}
									if (row.type === 'composite') {
										return (
											<SchemaCompositeRow
												key={`${groupKey}-row-${ri}`}
												groupKey={groupKey}
												fields={row.fields}
												disabled={sectionLocked}
											/>
										);
									}
									return (
										<SchemaFieldRow
											key={row.fields[0].groupedPath}
											groupKey={groupKey}
											field={row.fields[0]}
											disabled={sectionLocked}
										/>
									);
								})}
							</div>
						</div>
					</section>
				);
			}}
		</form.Subscribe>
	);
}
