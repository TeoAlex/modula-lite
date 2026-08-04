/**
 * V2 hub toggle control only — switch without label row.
 */
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { validateFieldValue } from '../../logic/validateFieldValue';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import FieldControl from '../field/FieldControl';
import EditorUpsellBlurb from '../upsell/EditorUpsellBlurb';
import {
	getLightboxUpsellExtensionSlugs,
	resolveExtensionUpsellBarrier,
	resolveOmitControlInLite,
} from '../../logic/proGateLock';

/**
 * @param {Object}  props
 * @param {string}  props.groupKey
 * @param {Object}  props.field
 * @param {boolean} [props.disabled]
 */
export default function HubV2ToggleControl({
	groupKey,
	field,
	disabled = false,
}) {
	const { form } = useGallerySettingsFormBundle();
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
	const disabledByLiteSchema =
		!isPro && schemaObj && schemaObj.editorDisabledInLite === true;
	const omitControlInLite = resolveOmitControlInLite(schemaObj, editor);
	const controlDisabled =
		disabled || disabledByLiteSchema || omitControlInLite;

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

	return (
		<form.Field name={fieldName} validators={fieldValidators}>
			{(fieldApi) => {
				const err =
					fieldApi.state.meta.isTouched &&
					fieldApi.state.meta.errors?.length > 0
						? fieldApi.state.meta.errors[0]
						: null;
				const showFoot =
					Boolean(err) ||
					(!omitControlInLite &&
						schemaObj &&
						schemaObj.editorLightboxLiteUpsell &&
						(!isPro || extensionUpsellBarrier.blocked));
				return (
					<div className="modula-settings-editor__hub-v2-toggle-control-inner">
						{omitControlInLite ? (
							<EditorUpsellBlurb field={field} />
						) : (
							<>
								<div id={`modula-field-${field.groupedPath}`}>
									<FieldControl
										field={field}
										value={fieldApi.state.value}
										onChange={(v) => {
											form.setFieldValue(fieldName, v);
										}}
										disabled={controlDisabled}
									/>
								</div>
								{showFoot ? (
									<div className="modula-settings-editor__hub-v2-toggle-control-foot">
										<EditorUpsellBlurb field={field} />
										{err ? (
											<p
												className="modula-settings-editor__field-error"
												role="alert"
											>
												{err}
											</p>
										) : null}
									</div>
								) : null}
							</>
						)}
					</div>
				);
			}}
		</form.Field>
	);
}
