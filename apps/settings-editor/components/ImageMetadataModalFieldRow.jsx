/**
 * One schema-driven row in the image metadata modal (TanStack Form field + FieldControl).
 */

import { __, sprintf } from '@wordpress/i18n';
import { Tooltip } from '@wordpress/components';
import {
	Icon,
	info,
	capturePhoto,
	aspectRatio,
	lineDashed,
	seen,
	plusCircle,
	chartBar,
	postDate,
} from '@wordpress/icons';
import { humanizeKey } from '../logic/humanizeKey';
import FieldControl from './field/FieldControl';
import WpClassicCaptionEditor from './WpClassicCaptionEditor';
import ImageMetadataLinkUrlRow from './ImageMetadataLinkUrlRow';
import { gateLockHint, resolveProGateLock } from '../logic/proGateLock';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';

const METADATA_MODAL_ICONS = {
	capturePhoto,
	aspectRatio,
	lineDashed,
	seen,
	plusCircle,
	chartBar,
	postDate,
};

/**
 * @param {string|undefined} name
 */
function modalMetadataIcon(name) {
	if (!name || typeof name !== 'string') {
		return null;
	}
	return METADATA_MODAL_ICONS[name] || null;
}

/**
 * @param {Object}                                                   props
 * @param {Object}                                                   props.field               Form-schema-shaped field (from imageMetadataModal export).
 * @param {import('@tanstack/react-form').ReactFormExtendedApi<any>} props.form
 * @param {string}                                                   props.fieldName           Top-level form key (localStateKey / groupedKey).
 * @param {boolean}                                                  props.disabled
 * @param {boolean}                                                  props.gateAllowed         When false, show a short upsell instead of the control.
 * @param {string}                                                   [props.editorInstanceKey] For wpClassicEditor: `${storeIndex}-${attachmentId}`.
 */
export default function ImageMetadataModalFieldRow({
	field,
	form,
	fieldName,
	disabled,
	gateAllowed,
	editorInstanceKey = '',
}) {
	const editor = useModulaSettingsEditorConfig();
	const label =
		typeof field.editorLabel === 'string' && field.editorLabel !== ''
			? field.editorLabel
			: humanizeKey(field.groupedKey || '');
	const editorDesc =
		typeof field.editorDescription === 'string'
			? field.editorDescription.trim()
			: '';
	const schemaDesc =
		typeof field.schema?.description === 'string'
			? field.schema.description.trim()
			: '';
	const helpText = editorDesc || schemaDesc;
	const path = typeof field.groupedPath === 'string' ? field.groupedPath : '';
	const tooltipText = helpText || path;
	const useWpCaption = field.control?.kind === 'wpClassicEditor';
	const fieldId = `modula-image-metadata-${field.groupedPath || field.flatKey}`;
	const labelForId = useWpCaption
		? `modula-img-meta-caption-${editorInstanceKey}`
		: fieldId;

	let upsellText = '';
	if (!gateAllowed && field.metadataModalGate) {
		let cfg = null;
		if (field.metadataModalGate === 'requiresPro') {
			cfg = { kind: 'requiresPro' };
		} else {
			const m = /^extension:([\w-]+)$/.exec(field.metadataModalGate);
			if (m) {
				cfg = { kind: 'requiresExtension', extensionSlug: m[1] };
			}
		}
		if (cfg) {
			const { reason } = resolveProGateLock(cfg, editor);
			upsellText = gateLockHint(reason) || '';
		}
		if (!upsellText) {
			upsellText = __(
				'This option is not available in your plan.',
				'modula-best-grid-gallery'
			);
		}
	}

	const metadataIcon = modalMetadataIcon(field.editorMetadataIcon);

	const labelCol = (
		<div className="modula-settings-editor__field-label-col">
			<div className="modula-settings-editor__field-label-line">
				<span className="modula-settings-editor__field-label-with-tip">
					{metadataIcon ? (
						<Icon
							icon={metadataIcon}
							size={18}
							className="modula-image-metadata-modal__field-icon"
						/>
					) : null}
					<label
						className="modula-settings-editor__field-label"
						htmlFor={labelForId}
					>
						{label}
					</label>
					{tooltipText ? (
						<Tooltip
							text={tooltipText}
							delay={0}
							hideOnClick={false}
						>
							<button
								type="button"
								className="modula-settings-editor__field-path-tip"
								aria-label={
									helpText
										? helpText
										: sprintf(
												/* translators: %s: field path */
												__(
													'Field path: %s',
													'modula-best-grid-gallery'
												),
												path
											)
								}
								title={tooltipText}
							>
								<Icon icon={info} size={16} />
							</button>
						</Tooltip>
					) : null}
				</span>
			</div>
		</div>
	);

	if (!gateAllowed && field.metadataModalGate) {
		return (
			<div className="modula-settings-editor__field-row modula-image-metadata-modal__field-row">
				{labelCol}
				<div className="modula-settings-editor__field-control-col">
					<p className="modula-image-metadata-modal__locked">
						{upsellText}
					</p>
				</div>
			</div>
		);
	}

	if (field.groupedKey === 'link') {
		return (
			<div className="modula-settings-editor__field-row modula-image-metadata-modal__field-row">
				{labelCol}
				<div className="modula-settings-editor__field-control-col">
					<ImageMetadataLinkUrlRow
						form={form}
						disabled={disabled}
						hideUrlLabel
					/>
				</div>
			</div>
		);
	}

	return (
		<div
			className={`modula-settings-editor__field-row modula-image-metadata-modal__field-row${
				field.control?.kind === 'toggle'
					? ' modula-settings-editor__field-row--toggle'
					: ''
			}${useWpCaption ? ' modula-image-metadata-modal__field-row--wp-caption' : ''}`}
		>
			{labelCol}
			<div className="modula-settings-editor__field-control-col">
				<form.Field name={fieldName}>
					{(fieldApi) =>
						useWpCaption ? (
							<div id={fieldId}>
								<WpClassicCaptionEditor
									editorInstanceKey={editorInstanceKey}
									value={fieldApi.state.value}
									onChange={(v) => fieldApi.handleChange(v)}
									disabled={disabled}
									accessibleLabel={label}
								/>
							</div>
						) : (
							<div id={fieldId}>
								<FieldControl
									field={field}
									value={fieldApi.state.value}
									onChange={(v) => fieldApi.handleChange(v)}
									disabled={disabled}
								/>
							</div>
						)
					}
				</form.Field>
			</div>
		</div>
	);
}
