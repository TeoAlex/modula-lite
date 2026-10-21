/**
 * Hover effects section — a select row (preset menu) with a Customize link
 * under it that opens the builder in the aux column (customize-only).
 */
import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from 'admin-ui';
import SelectMenuControl from '../field/SelectMenuControl';
import { fieldRowLayout } from '../field/fieldRowLayout';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import { useOptionalTakeoverAuxiliaryPanel } from '../../context/TakeoverAuxiliaryPanelContext';
import { isHoverPresetLocked } from '../../utils/hoverBuilderEntitlements';
import { applyHoverPreset, HOVER_BUILDER_PRESETS } from './hoverBuilderPresets';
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
	const takeoverAuxiliary = useOptionalTakeoverAuxiliaryPanel();
	const { setTopFrameAuxiliaryPanel } = useTakeoverSidebarStack();
	const label =
		(typeof field?.editorLabel === 'string' && field.editorLabel) ||
		(typeof field?.label === 'string' && field.label) ||
		__('Hover effect', 'modula-best-grid-gallery');
	const titleId =
		labelId ||
		`modula-settings-panel-hover-preset-${String(
			field?.groupedPath || 'hover.effectBuilder'
		).replace(/[^a-z0-9.-]/gi, '-')}`;

	const closeFromSettings = takeoverAuxiliary?.closeFromSettings;

	// The builder belongs to this row: it closes when the row leaves the
	// panel (its section closes, or image edit replaces the panel).
	useEffect(() => closeFromSettings, [closeFromSettings]);

	/**
	 * The takeover has no drill frames: the builder opens in its auxiliary
	 * column. The metabox editor ties it to the open drill frame.
	 *
	 * @param {{ kind: string, mode?: string }|null} descriptor Null closes the builder.
	 */
	const setBuilderPanel = (descriptor) => {
		if (!takeoverAuxiliary) {
			setTopFrameAuxiliaryPanel(descriptor);
			return;
		}
		if (descriptor) {
			takeoverAuxiliary.openFromSettings(descriptor);
			return;
		}
		takeoverAuxiliary.closeFromSettings();
	};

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
				const options = HOVER_BUILDER_PRESETS.map(
					(preset, presetIndex) => {
						const isLocked = isHoverPresetLocked(
							presetIndex,
							config
						);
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
					}
				);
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
									if (!preset) {
										return;
									}
									const presetIndex =
										HOVER_BUILDER_PRESETS.indexOf(preset);
									if (
										isHoverPresetLocked(presetIndex, config)
									) {
										return;
									}
									const base =
										builder && typeof builder === 'object'
											? builder
											: {};
									const nextBuilder = applyHoverPreset(
										base,
										preset
									);
									form.setFieldValue(
										'hover.builder',
										nextBuilder
									);
									form.setFieldValue(
										'hover.dimOverlay',
										!!nextBuilder.dimOverlay
									);
									if (preset.hover) {
										form.setFieldValue(
											'hover.hoverColor',
											preset.hover.hoverColor
										);
										form.setFieldValue(
											'hover.hoverOpacity',
											preset.hover.hoverOpacity
										);
									}
									// Fresh preset replaces the customize session.
									setBuilderPanel(null);
								}}
							/>
						</div>
						{showCustomize ? (
							<div className="modula-settings-panel__hover-preset-actions">
								<Button
									variant="link"
									onClick={() => {
										setBuilderPanel({
											kind: 'hoverEffectBuilder',
											mode: 'customizeOnly',
										});
									}}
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
