/**
 * Hover effects section — a select row (preset menu) with a Customize link
 * under it that opens the builder in the aux column.
 */
import { __ } from '@wordpress/i18n';
import { Button } from 'admin-ui';
import SelectMenuControl from '../field/SelectMenuControl';
import { fieldRowLayout } from '../field/fieldRowLayout';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { isHoverPresetLocked } from '../../utils/hoverBuilderEntitlements';
import { useHoverBuilderPanel } from './useHoverBuilderPanel';
import {
	applyHoverPresetToForm,
	HOVER_BUILDER_PRESETS,
} from './hoverBuilderPresets';
import {
	isHoverPresetCustomized,
	resolveHoverPresetDisplayLabel,
	resolveHoverPresetSelectValue,
	shouldShowHoverCustomizeButton,
} from './resolveHoverPresetLabel';

/**
 * @param {Object} props
 * @param {Object} [props.field]
 * @param {string} [props.labelId]
 */
export default function HoverEffectPresetRow({ field, labelId }) {
	const { form } = useGallerySettingsFormBundle();
	const config = useModulaSettingsEditorConfig();
	const builderPanel = useHoverBuilderPanel();
	const label =
		(typeof field?.editorLabel === 'string' && field.editorLabel) ||
		(typeof field?.label === 'string' && field.label) ||
		__('Hover effect', 'modula-best-grid-gallery');
	const titleId =
		labelId ||
		`modula-settings-panel-hover-preset-${String(
			field?.groupedPath || 'hover.effectBuilder'
		).replace(/[^a-z0-9.-]/gi, '-')}`;

	return (
		<form.Subscribe
			selector={(s) => ({
				builder: s.values?.hover?.builder,
			})}
		>
			{({ builder }) => {
				const selectValue = resolveHoverPresetSelectValue(builder);
				const customized = isHoverPresetCustomized(builder);
				const showCustomize = shouldShowHoverCustomizeButton(builder);
				const options = HOVER_BUILDER_PRESETS.map((preset) => {
					const isLocked = isHoverPresetLocked(preset, config);
					const isCustomizedPreset =
						customized && preset.id === selectValue;
					return {
						value: preset.id,
						label: isCustomizedPreset
							? resolveHoverPresetDisplayLabel(builder)
							: preset.label,
						disabled: isLocked,
						badge:
							isLocked && !isCustomizedPreset
								? __('Pro', 'modula-best-grid-gallery')
								: undefined,
					};
				});
				if (selectValue === '') {
					options.unshift({
						value: '',
						label: __('Custom', 'modula-best-grid-gallery'),
						disabled: true,
					});
				}

				return (
					<div
						className={`modula-settings-editor__field-row modula-settings-editor__field-row--stacked modula-settings-editor__field-row--layout-${fieldRowLayout(field)}`}
					>
						<div className="modula-settings-editor__field-label-col">
							<label
								className="modula-settings-editor__field-label"
								htmlFor={titleId}
							>
								{label}
							</label>
						</div>
						<div className="modula-settings-editor__field-control-col">
							<SelectMenuControl
								id={titleId}
								label={label}
								groups={[{ id: 'default', options }]}
								value={selectValue}
								onChange={(nextId) => {
									const preset = HOVER_BUILDER_PRESETS.find(
										(p) => p.id === nextId
									);
									if (
										!preset ||
										isHoverPresetLocked(preset, config)
									) {
										return;
									}
									applyHoverPresetToForm(form, preset);
									// Fresh preset replaces the customize session.
									builderPanel.close();
								}}
							/>
						</div>
						{showCustomize ? (
							<div className="modula-settings-panel__hover-preset-actions">
								<Button
									variant="link"
									onClick={builderPanel.open}
								>
									{__(
										'Customize',
										'modula-best-grid-gallery'
									)}
								</Button>
							</div>
						) : null}
					</div>
				);
			}}
		</form.Subscribe>
	);
}
