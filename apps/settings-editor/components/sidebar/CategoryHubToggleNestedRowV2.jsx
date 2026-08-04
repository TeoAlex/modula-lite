/**
 * V2 toggle + nested drill row — whole row opens panel (V1 hit-layer pattern).
 */
import { __ } from '@wordpress/i18n';
import { Icon, chevronRight } from '@wordpress/icons';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { validateFieldValue } from '../../logic/validateFieldValue';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import FieldControl from '../field/FieldControl';
import { isNil } from '../../logic/isNil';
import { isWpTruthy } from '../../logic/wpTruthy';
import {
	getLightboxUpsellExtensionSlugs,
	resolveExtensionUpsellBarrier,
	resolveOmitControlInLite,
} from '../../logic/proGateLock';

/**
 * @param {*}      value
 * @param {Object} control
 * @return {boolean}
 */
function isToggleControlChecked(value, control) {
	const stringOn = control?.stringOn;
	const stringOff = control?.stringOff;
	if (stringOn !== undefined && stringOff !== undefined) {
		const raw = value === '' || isNil(value) ? stringOff : String(value);
		return raw === stringOn;
	}
	return isWpTruthy(value);
}

/**
 * @param {Object}  props
 * @param {string}  props.groupKey
 * @param {Object}  props.field
 * @param {string}  props.label
 * @param {string}  [props.helper]
 * @param {string}  [props.labelId]
 * @param {boolean} [props.disabled]
 */
export default function CategoryHubToggleNestedRowV2({
	groupKey,
	field,
	label,
	helper = '',
	labelId,
	disabled = false,
}) {
	const { form } = useGallerySettingsFormBundle();
	const { pushFrame } = useTakeoverSidebarStack();
	const fieldName = `${groupKey}.${field.groupedKey}`;
	const editor = useModulaSettingsEditorConfig();
	const isPro = Boolean(editor.isPro);
	const schemaObj =
		field.schema && typeof field.schema === 'object' ? field.schema : null;
	const lightboxUpsellCfg =
		schemaObj && typeof schemaObj.editorLightboxLiteUpsell === 'object'
			? schemaObj.editorLightboxLiteUpsell
			: null;
	const extensionUpsellSlugs = lightboxUpsellCfg
		? getLightboxUpsellExtensionSlugs(lightboxUpsellCfg)
		: [];
	const extensionUpsellBarrier = resolveExtensionUpsellBarrier(
		extensionUpsellSlugs,
		editor
	);
	const omitControlInLite = resolveOmitControlInLite(schemaObj, editor);
	const disabledByLiteSchema =
		!isPro && schemaObj && schemaObj.editorDisabledInLite === true;
	const toggleDisabled =
		disabled || disabledByLiteSchema || omitControlInLite;
	const sidebarNestedPanel = field.control?.sidebarNestedPanel;
	const fieldForToggle = {
		...field,
		control: { ...field.control, kind: 'toggle' },
	};

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

	const titleId =
		labelId ||
		`modula-hub-v2-row-${label.replace(/\s+/g, '-').toLowerCase()}`;

	const onDrillIn = () => {
		if (
			!sidebarNestedPanel ||
			typeof sidebarNestedPanel.title !== 'string' ||
			!Array.isArray(sidebarNestedPanel.groupedPaths) ||
			sidebarNestedPanel.groupedPaths.length === 0
		) {
			return;
		}
		pushFrame({
			title: sidebarNestedPanel.title,
			groupedPaths: sidebarNestedPanel.groupedPaths,
			...(schemaObj?.editorLightboxLiteUpsell
				? { nestedUpsellGroupedPath: field.groupedPath }
				: {}),
		});
	};

	return (
		<div
			className="modula-settings-editor__hub-v2-setting-row modula-settings-editor__hub-v2-setting-row--list modula-settings-editor__hub-v2-setting-row--toggle-nested"
			aria-labelledby={titleId}
		>
			<form.Field name={fieldName} validators={fieldValidators}>
				{(fieldApi) => {
					const toggleOn = isToggleControlChecked(
						fieldApi.state.value,
						field.control
					);
					const gateNeedsNestedUpsell =
						Boolean(schemaObj?.editorLightboxLiteUpsell) &&
						(!isPro || extensionUpsellBarrier.blocked);
					const drillEnabled = toggleOn || gateNeedsNestedUpsell;

					return (
						<>
							<button
								type="button"
								className="modula-settings-editor__hub-v2-toggle-nested-hit-layer"
								disabled={!drillEnabled}
								tabIndex={-1}
								aria-hidden={drillEnabled ? undefined : true}
								onClick={(e) => {
									e.preventDefault();
									e.stopPropagation();
									if (!drillEnabled) {
										return;
									}
									onDrillIn();
								}}
							/>
							<div className="modula-settings-editor__hub-v2-setting-body modula-settings-editor__hub-v2-setting-body--toggle-nested">
								<div className="modula-settings-editor__hub-v2-setting-copy modula-settings-editor__hub-v2-setting-copy--pass-through">
									<span
										className="modula-settings-editor__hub-v2-setting-label"
										id={titleId}
									>
										{label}
									</span>
									{helper ? (
										<span className="modula-settings-editor__hub-v2-setting-helper">
											{helper}
										</span>
									) : null}
								</div>
								<div className="modula-settings-editor__hub-v2-setting-trailing modula-settings-editor__hub-v2-setting-trailing--toggle-nested">
									<div
										id={`modula-field-${field.groupedPath}`}
										className="modula-settings-editor__hub-v2-toggle-nested-switch"
									>
										<FieldControl
											field={fieldForToggle}
											value={fieldApi.state.value}
											onChange={(v) => {
												form.setFieldValue(
													fieldName,
													v
												);
											}}
											disabled={toggleDisabled}
										/>
									</div>
									<span
										className="modula-settings-editor__hub-v2-setting-chevron modula-settings-editor__hub-v2-setting-chevron--nested"
										aria-hidden="true"
									>
										<Icon icon={chevronRight} size={18} />
									</span>
								</div>
							</div>
							{drillEnabled ? (
								<span className="screen-reader-text">
									{__(
										'Press or activate the row to open settings, or use the switch to turn the option on or off.',
										'modula-best-grid-gallery'
									)}{' '}
									{sidebarNestedPanel?.title}
								</span>
							) : null}
						</>
					);
				}}
			</form.Field>
		</div>
	);
}
