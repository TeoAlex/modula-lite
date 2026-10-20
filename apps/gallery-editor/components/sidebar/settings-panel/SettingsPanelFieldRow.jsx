/**
 * One settings-panel hub row: label line (label, info tip, reset dot) and
 * the field's control from the shared kind mapping (`FieldControl`). The
 * toggle, select, segmented, colour and position rows only choose the layout
 * and how a change is written.
 */
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { validateFieldValue } from '../../../logic/validateFieldValue';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import { resolveHubV2FieldLabel } from '../../../constants/sidebarV2Meta';
import { resolveOmitControlInLite } from '../../../logic/proGateLock';
import {
	isSettingsValueAtDefault,
	resetSettingsFieldValue,
} from '../../../logic/settingsFieldDefault';
import AdminUiScope from '../../field/AdminUiScope';
import FieldControl from '../../field/FieldControl';
import { fieldControlId } from '../../field/fieldControlId';
import EditorUpsellBlurb from '../../upsell/EditorUpsellBlurb';
import FieldHelpInfoTip from '../../schema/FieldHelpInfoTip';
import SchemaFieldDirtyChrome from '../../schema/SchemaFieldDirtyChrome';

/**
 * @param {*} value
 * @return {*} The value unchanged.
 */
const asStored = (value) => value;

/**
 * @param {Object}                                      props
 * @param {string}                                      props.groupKey
 * @param {Object}                                      props.field
 * @param {'inline'|'stacked'}                          props.layout          inline = label and control on one line; stacked = label above.
 * @param {(next: *, target: Object) => void}           props.writeValue      Writes a change; receives `{ form, fieldName, field }`.
 * @param {string}                                      [props.labelId]       Row id.
 * @param {string}                                      [props.className]     Row modifier.
 * @param {Object}                                      [props.controlField]  Field given to the control (e.g. without help).
 * @param {(value: *, field: Object) => *}              [props.toDisplayValue] Value the control shows.
 */
export default function SettingsPanelFieldRow({
	groupKey,
	field,
	layout,
	writeValue,
	labelId,
	className = '',
	controlField = field,
	toDisplayValue = asStored,
}) {
	const { form } = useGallerySettingsFormBundle();
	const editor = useModulaSettingsEditorConfig();
	const label = resolveHubV2FieldLabel(field);
	const fieldName = `${groupKey}.${field.groupedKey}`;
	const schemaObj =
		field.schema && typeof field.schema === 'object' ? field.schema : null;
	const omitControlInLite = resolveOmitControlInLite(schemaObj, editor);
	const disabledByLiteSchema =
		!editor.isPro && schemaObj?.editorDisabledInLite === true;

	if (omitControlInLite) {
		return (
			<div className="modula-settings-panel__toggle-upsell">
				<span className="modula-settings-panel__toggle-upsell-label">
					{label}
				</span>
				<EditorUpsellBlurb field={field} />
			</div>
		);
	}

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

	return (
		<AdminUiScope>
			<form.Field name={fieldName} validators={fieldValidators}>
				{(fieldApi) => (
					<div
						id={labelId}
						className={[
							'modula-settings-panel__field-row',
							`is-${layout}`,
							className,
						]
							.filter(Boolean)
							.join(' ')}
					>
						<div className="modula-settings-panel__field-label-line">
							<SchemaFieldDirtyChrome
								label={label}
								dirty={
									!isSettingsValueAtDefault(
										fieldApi.state.value,
										field.schema
									)
								}
								onReset={() => {
									resetSettingsFieldValue(
										form,
										fieldName,
										field.schema,
										field.groupedPath
									);
								}}
							>
								<span className="modula-settings-editor__field-label-with-tip">
									<label
										className="modula-settings-editor__field-label"
										htmlFor={fieldControlId(
											field.groupedPath
										)}
									>
										{label}
									</label>
									<FieldHelpInfoTip
										field={field}
										path={field.groupedPath}
									/>
								</span>
							</SchemaFieldDirtyChrome>
						</div>
						<div className="modula-settings-panel__field-control">
							<FieldControl
								field={controlField}
								value={toDisplayValue(
									fieldApi.state.value,
									field
								)}
								onChange={(next) =>
									writeValue(next, { form, fieldName, field })
								}
								disabled={disabledByLiteSchema}
							/>
						</div>
					</div>
				)}
			</form.Field>
		</AdminUiScope>
	);
}
