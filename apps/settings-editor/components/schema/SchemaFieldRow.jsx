/**
 * Single schema field bound to TanStack Form via dotted name (group.key).
 */

import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { validateFieldValue } from '../../logic/validateFieldValue';
import { humanizeKey } from '../../logic/humanizeKey';
import { useGalleryTypeChangeConfirm } from '../../hooks/useGalleryTypeChangeConfirm';
import { useGalleryTypeChangeContext } from '../../context/GalleryTypeChangeContext';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import FieldControl from '../field/FieldControl';
import EditorUpsellBlurb from '../upsell/EditorUpsellBlurb';
import SpeedupHelpBlurb from '../upsell/SpeedupHelpBlurb';
import GalleryTypeChangeConfirmModal from '../modals/GalleryTypeChangeConfirmModal';
import FieldHelpInfoTip from './FieldHelpInfoTip';
import SchemaFieldRowToggleGrid from './SchemaFieldRowToggleGrid';
import SchemaFieldRowToggleWithNestedGrid from './SchemaFieldRowToggleWithNestedGrid';
import {
	getLightboxUpsellExtensionSlugs,
	resolveExtensionUpsellBarrier,
	resolveOmitControlInLite,
} from '../../logic/proGateLock';
import { applyCaptionsPlacementSideEffects } from '../../logic/captionsBelowImageDefaults';
import { applyProofingSelectionSideEffects } from '../../logic/proofingSelectionCoupling';
import { coerceSettingsFieldValue } from '../../logic/coerceSettingsFieldValue';

/**
 * @param {Object}             props
 * @param {string}             props.groupKey
 * @param {Object}             props.field
 * @param {boolean}            props.disabled
 * @param {'default'|'inline'} [props.variant]            inline = cell inside a composite row
 * @param {boolean}            [props.hierarchicalIndent] Child field under a collapsible group
 */
export default function SchemaFieldRow({
	groupKey,
	field,
	disabled,
	variant = 'default',
	hierarchicalIndent = false,
}) {
	const { form } = useGallerySettingsFormBundle();
	const sharedGalleryTypeConfirm = useGalleryTypeChangeContext();
	const confirmHookPath =
		sharedGalleryTypeConfirm && field.groupedPath === 'general.type'
			? '__modula_gt_noop__'
			: field.groupedPath;
	const localGalleryTypeConfirm =
		useGalleryTypeChangeConfirm(confirmHookPath);
	const galleryTypeFlow =
		sharedGalleryTypeConfirm && field.groupedPath === 'general.type'
			? sharedGalleryTypeConfirm
			: localGalleryTypeConfirm;
	const { makeOnChange } = galleryTypeFlow;
	const fieldName = `${groupKey}.${field.groupedKey}`;
	const resolveOnChange = (fieldApi) =>
		field.groupedPath === 'general.type'
			? makeOnChange(fieldApi)
			: (v) => {
					const next = coerceSettingsFieldValue(
						form,
						field.groupedPath,
						v
					);
					form.setFieldValue(fieldName, next);
					applyCaptionsPlacementSideEffects(
						form,
						field.groupedPath,
						next
					);
					applyProofingSelectionSideEffects(
						form,
						field.groupedPath,
						next
					);
				};
	const label =
		typeof field.editorLabel === 'string' && field.editorLabel !== ''
			? field.editorLabel
			: humanizeKey(field.groupedKey);

	const indentLegacy = hierarchicalIndent;
	const compactStack = Boolean(field.editorUi?.compactStack);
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
	const isToggleWithNestedRow =
		field.control?.kind === 'toggleWithNested' &&
		field.control?.sidebarNestedPanel &&
		typeof field.control.sidebarNestedPanel.title === 'string' &&
		Array.isArray(field.control.sidebarNestedPanel.groupedPaths) &&
		field.control.sidebarNestedPanel.groupedPaths.length > 0;
	const disabledByLiteSchema =
		!isPro && schemaObj && schemaObj.editorDisabledInLite === true;
	const omitControlInLite = resolveOmitControlInLite(schemaObj, editor);
	/** Whole-group Lite read-only — dims the row (`--locked`). Not used for per-field `editorDisabledInLite`. */
	const rowLocked = disabled;
	const controlDisabled =
		disabled || disabledByLiteSchema || omitControlInLite;

	if (field.control?.kind === 'heading') {
		const compactHeading = Boolean(field.editorUi?.compactHeading);
		return (
			<div
				className={`modula-settings-editor__field-row modula-settings-editor__field-row--section-heading${
					compactHeading
						? ' modula-settings-editor__field-row--compact-heading'
						: ''
				}${rowLocked ? ' modula-settings-editor__field-row--locked' : ''}`}
			>
				<form.Field name={fieldName}>
					{() => (
						<div className="modula-settings-editor__section-heading-inner">
							<span className="modula-settings-editor__section-heading-label">
								{label}
							</span>
							<FieldHelpInfoTip
								field={field}
								path={field.groupedPath}
							/>
						</div>
					)}
				</form.Field>
			</div>
		);
	}

	if (field.control?.kind === 'speedupHelp') {
		return (
			<div className="modula-settings-editor__field-row modula-settings-editor__field-row--help-only">
				<SpeedupHelpBlurb />
			</div>
		);
	}

	if (omitControlInLite && variant === 'default' && !isToggleWithNestedRow) {
		return (
			<div
				className={`modula-settings-editor__field-row modula-settings-editor__field-row--full-width${
					rowLocked
						? ' modula-settings-editor__field-row--locked'
						: ''
				}`}
			>
				<div className="modula-settings-editor__field-control-col modula-settings-editor__field-control-col--span-all">
					<form.Field name={fieldName}>
						{() => <EditorUpsellBlurb field={field} />}
					</form.Field>
				</div>
			</div>
		);
	}

	if (omitControlInLite && variant === 'inline' && !isToggleWithNestedRow) {
		return (
			<div
				className={`modula-settings-editor__inline-field${
					indentLegacy
						? ' modula-settings-editor__inline-field--hierarchy'
						: ''
				}`}
			>
				<div className="modula-settings-editor__inline-field-control">
					<form.Field name={fieldName}>
						{() => <EditorUpsellBlurb field={field} />}
					</form.Field>
				</div>
			</div>
		);
	}

	const isToggleRow = field.control?.kind === 'toggle';

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

	const controlBlock = (
		<form.Field name={fieldName} validators={fieldValidators}>
			{(fieldApi) => (
				<>
					<div id={`modula-field-${field.groupedPath}`}>
						<FieldControl
							field={field}
							value={fieldApi.state.value}
							onChange={resolveOnChange(fieldApi)}
							disabled={controlDisabled}
						/>
					</div>
					<EditorUpsellBlurb field={field} />
					{fieldApi.state.meta.isTouched &&
						fieldApi.state.meta.errors?.length > 0 && (
							<p
								className="modula-settings-editor__field-error"
								role="alert"
							>
								{fieldApi.state.meta.errors[0]}
							</p>
						)}
				</>
			)}
		</form.Field>
	);

	const galleryTypeConfirmModal =
		field.groupedPath === 'general.type' && !sharedGalleryTypeConfirm ? (
			<GalleryTypeChangeConfirmModal
				isOpen={localGalleryTypeConfirm.galleryTypeConfirmOpen}
				isBusy={localGalleryTypeConfirm.galleryTypeConfirmBusy}
				onCancel={
					localGalleryTypeConfirm.handleGalleryTypeConfirmCancel
				}
				onConfirm={localGalleryTypeConfirm.handleGalleryTypeConfirm}
			/>
		) : null;

	if (field.editorHideRowLabel && variant === 'default') {
		return (
			<>
				<div
					className={`modula-settings-editor__field-row modula-settings-editor__field-row--full-width${
						rowLocked
							? ' modula-settings-editor__field-row--locked'
							: ''
					}`}
				>
					<div className="modula-settings-editor__field-control-col modula-settings-editor__field-control-col--span-all">
						{controlBlock}
					</div>
				</div>
				{galleryTypeConfirmModal}
			</>
		);
	}

	if (variant === 'inline') {
		return (
			<>
				<div
					className={`modula-settings-editor__inline-field${
						indentLegacy
							? ' modula-settings-editor__inline-field--hierarchy'
							: ''
					}`}
				>
					<div className="modula-settings-editor__inline-field-label-line">
						<span className="modula-settings-editor__field-label-with-tip">
							<label
								className="modula-settings-editor__inline-field-label"
								htmlFor={`modula-field-${field.groupedPath}`}
							>
								{label}
							</label>
							<FieldHelpInfoTip
								field={field}
								path={field.groupedPath}
							/>
						</span>
					</div>
					<div className="modula-settings-editor__inline-field-control">
						{controlBlock}
					</div>
				</div>
				{galleryTypeConfirmModal}
			</>
		);
	}

	if (variant === 'default' && isToggleWithNestedRow) {
		return (
			<>
				<div
					className={`modula-settings-editor__field-row${
						rowLocked
							? ' modula-settings-editor__field-row--locked'
							: ''
					}${indentLegacy ? ' modula-settings-editor__field-row--hierarchy' : ''}${
						compactStack
							? ' modula-settings-editor__field-row--compact-stack'
							: ''
					} modula-settings-editor__field-row--toggle modula-settings-editor__field-row--toggle-nested`}
				>
					<SchemaFieldRowToggleWithNestedGrid
						label={label}
						form={form}
						fieldName={fieldName}
						field={field}
						fieldValidators={fieldValidators}
						controlDisabled={controlDisabled}
						makeOnChange={resolveOnChange}
						schemaObj={schemaObj}
						isPro={isPro}
						extensionUpsellBarrier={extensionUpsellBarrier}
						sidebarNestedPanel={field.control.sidebarNestedPanel}
					/>
				</div>
				{galleryTypeConfirmModal}
			</>
		);
	}

	return (
		<>
			<div
				className={`modula-settings-editor__field-row${
					rowLocked
						? ' modula-settings-editor__field-row--locked'
						: ''
				}${indentLegacy ? ' modula-settings-editor__field-row--hierarchy' : ''}${
					compactStack
						? ' modula-settings-editor__field-row--compact-stack'
						: ''
				}${isToggleRow ? ' modula-settings-editor__field-row--toggle' : ''}`}
			>
				<div className="modula-settings-editor__field-label-col">
					<div className="modula-settings-editor__field-label-line">
						<span className="modula-settings-editor__field-label-with-tip">
							<label
								className="modula-settings-editor__field-label"
								htmlFor={`modula-field-${field.groupedPath}`}
							>
								{label}
							</label>
							<FieldHelpInfoTip
								field={field}
								path={field.groupedPath}
							/>
						</span>
					</div>
				</div>
				{isToggleRow ? (
					<SchemaFieldRowToggleGrid
						form={form}
						fieldName={fieldName}
						field={field}
						fieldValidators={fieldValidators}
						controlDisabled={controlDisabled}
						makeOnChange={resolveOnChange}
						schemaObj={schemaObj}
						isPro={isPro}
						extensionUpsellBarrier={extensionUpsellBarrier}
					/>
				) : (
					<div className="modula-settings-editor__field-control-col">
						{controlBlock}
					</div>
				)}
			</div>
			{galleryTypeConfirmModal}
		</>
	);
}
