/**
 * Redesign settings panel — select row (label left, Select end; or stacked when many options).
 */
import { FieldStack, SettingsRow, Select } from 'shared-ui';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { validateFieldValue } from '../../../logic/validateFieldValue';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import { isNil } from '../../../logic/isNil';
import { resolveHubV2FieldLabel } from '../../../constants/sidebarV2Meta';
import EditorUpsellBlurb from '../../upsell/EditorUpsellBlurb';
import {
	gateLockHint,
	resolveOmitControlInLite,
	resolveProGateLock,
} from '../../../logic/proGateLock';
import {
	isSettingsValueAtDefault,
	resetSettingsFieldValue,
} from '../../../logic/settingsFieldDefault';

/**
 * @param {*}      value
 * @param {Object} field
 * @return {string}
 */
function resolveSelectDisplayValue(value, field) {
	if (value !== '' && !isNil(value)) {
		return String(value);
	}
	if (
		field?.schema &&
		Object.prototype.hasOwnProperty.call(field.schema, 'default') &&
		field.schema.default !== '' &&
		!isNil(field.schema.default)
	) {
		return String(field.schema.default);
	}
	const options = field?.control?.options;
	if (Array.isArray(options) && options.length > 0) {
		return String(options[0]);
	}
	return '';
}

/**
 * @param {Object} field
 * @param {Object} editor
 * @return {{ value: string, label: string, disabled?: boolean }[]}
 */
function buildSelectOptions(field, editor) {
	const control = field?.control || {};
	const labels = control.optionLabels || {};
	const gates = control.optionGates || {};
	const options = Array.isArray(control.options) ? control.options : [];
	return options.map((option, i) => {
		const key = String(option);
		const raw = Array.isArray(labels)
			? labels[i]
			: (labels[option] ?? labels[key]);
		let label = typeof raw === 'string' && raw !== '' ? raw : key;
		const gate = gates[option] ?? gates[key];
		const { allowed, reason } = resolveProGateLock(gate, editor);
		if (gate && !allowed && reason) {
			const hint = gateLockHint(reason);
			if (hint) {
				label = `${label} — ${hint}`;
			}
		}
		return {
			value: key,
			label,
			disabled: Boolean(gate) && !allowed,
		};
	});
}

/**
 * @param {Object} props
 * @param {string} props.groupKey
 * @param {Object} props.field
 * @param {string} [props.labelId]
 */
export default function SettingsPanelSelectRow({ groupKey, field, labelId }) {
	const { form } = useGallerySettingsFormBundle();
	const editor = useModulaSettingsEditorConfig();
	const isPro = Boolean(editor.isPro);
	const label = resolveHubV2FieldLabel(field);
	const titleId =
		labelId ||
		`modula-settings-panel-select-${String(field?.groupedPath || 'field').replace(/[^a-z0-9.-]/gi, '-')}`;
	const fieldName = `${groupKey}.${field.groupedKey}`;
	const schemaObj =
		field.schema && typeof field.schema === 'object' ? field.schema : null;
	const omitControlInLite = resolveOmitControlInLite(schemaObj, editor);
	const disabledByLiteSchema =
		!isPro && schemaObj && schemaObj.editorDisabledInLite === true;
	const controlDisabled = disabledByLiteSchema || omitControlInLite;
	const selectOptions = buildSelectOptions(field, editor);
	const stacked = selectOptions.length > 4;

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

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

	return (
		<form.Field name={fieldName} validators={fieldValidators}>
			{(fieldApi) => {
				const displayValue = resolveSelectDisplayValue(
					fieldApi.state.value,
					field
				);
				const dirty = !isSettingsValueAtDefault(
					fieldApi.state.value,
					field.schema
				);
				const onReset = () => {
					resetSettingsFieldValue(
						form,
						fieldName,
						field.schema,
						field.groupedPath
					);
				};
				const select = (
					<Select
						id={titleId}
						options={selectOptions}
						value={displayValue}
						disabled={controlDisabled}
						aria-label={label}
						onChange={(next) => {
							form.setFieldValue(fieldName, next);
						}}
					/>
				);

				if (stacked) {
					return (
						<FieldStack
							className="modula-settings-panel__select-row modula-settings-panel__select-row--stacked"
							label={label}
							htmlFor={titleId}
							dirty={dirty}
							onReset={onReset}
						>
							{select}
						</FieldStack>
					);
				}

				return (
					<SettingsRow
						className="modula-settings-panel__select-row"
						label={label}
						id={titleId}
						dirty={dirty}
						onReset={onReset}
						end={select}
					/>
				);
			}}
		</form.Field>
	);
}
