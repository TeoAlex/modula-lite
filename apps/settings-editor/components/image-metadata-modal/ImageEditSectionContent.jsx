/**
 * Active section fields for the image metadata modal.
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { IMAGE_METADATA_SECTIONS } from '../../constants/imageMetadataModalSections';
import ImageMetadataModalFieldRow from './ImageMetadataModalFieldRow';
import ImageMetadataAiSparkleIcon from './ImageMetadataAiSparkleIcon';
import { imageMetadataAiFormKey } from '../../hooks/useImageMetadataAiGeneration';

/** @type {Record<string, 'title'|'alt'|'caption'>} */
const CONTENT_AI_FIELD_BY_GROUPED_KEY = {
	title: 'title',
	alt: 'alt',
	caption: 'caption',
};

/** @type {Record<'title'|'alt'|'caption', string>} */
const CONTENT_AI_FIELD_LABELS = {
	title: __('Generate title', 'modula-best-grid-gallery'),
	alt: __('Generate alt text', 'modula-best-grid-gallery'),
	caption: __('Generate caption', 'modula-best-grid-gallery'),
};

/**
 * @param {Object|null|undefined} contentAi
 */
function ContentSectionAiHeader({ contentAi }) {
	if (!contentAi) {
		return null;
	}

	const { configured, busy, status, onGenerateAll, onConfigure } = contentAi;

	const mainLabel = busy
		? __('Generating…', 'modula-best-grid-gallery')
		: configured
			? __('Generate metadata with AI', 'modula-best-grid-gallery')
			: __('Configure Modula AI', 'modula-best-grid-gallery');

	return (
		<>
			<div className="modula-image-metadata-modal__section-header-row">
				<div className="modula-image-metadata-modal__section-header-main">
					<h3 className="modula-image-metadata-modal__section-title">
						{__('Content', 'modula-best-grid-gallery')}
					</h3>
					<p className="modula-image-metadata-modal__section-description">
						{__(
							'Update the text details that describe this image.',
							'modula-best-grid-gallery'
						)}
					</p>
					<p className="modula-image-metadata-modal__section-ai-hint">
						{__(
							'AI can create title, alt text and caption suggestions. You can review them before saving.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
				<Button
					variant="secondary"
					className="modula-image-metadata-modal__ai-section-btn"
					onClick={configured ? onGenerateAll : onConfigure}
					isBusy={busy}
					disabled={busy}
				>
					<ImageMetadataAiSparkleIcon />
					{mainLabel}
				</Button>
			</div>

			{status === 'success' ? (
				<p
					className="modula-image-metadata-modal__ai-notice modula-image-metadata-modal__ai-notice--success"
					role="status"
				>
					{__(
						'AI suggestions added. Review them before saving.',
						'modula-best-grid-gallery'
					)}
				</p>
			) : null}

			{status === 'error' ? (
				<p
					className="modula-image-metadata-modal__ai-notice modula-image-metadata-modal__ai-notice--error"
					role="alert"
				>
					{__(
						'Could not generate metadata. Please try again.',
						'modula-best-grid-gallery'
					)}
				</p>
			) : null}
		</>
	);
}

/**
 * @param {Object}                                                   props
 * @param {string}                                                   props.sectionName
 * @param {Object[]}                                                 props.fields
 * @param {import('@tanstack/react-form').ReactFormExtendedApi<any>} props.form
 * @param {boolean}                                                  props.disabled
 * @param {string}                                                   props.editorInstanceKey
 * @param {() => void}                                               [props.onEscape]
 * @param {() => void}                                               [props.restoreFocusAfterCaptionInit]
 * @param {{
 *   configured: boolean,
 *   busy: boolean,
 *   status: 'idle'|'success'|'error',
 *   suggestedFields: Set<string>,
 *   onGenerateAll: () => void,
 *   onGenerateField: (field: 'title'|'alt'|'caption') => void,
 *   onConfigure: () => void,
 * }|null}                                                        [props.contentAi]
 */
export default function ImageEditSectionContent({
	sectionName,
	fields,
	form,
	disabled,
	editorInstanceKey,
	onEscape,
	restoreFocusAfterCaptionInit,
	contentAi = null,
}) {
	const sectionMeta = IMAGE_METADATA_SECTIONS.find(
		(s) => s.name === sectionName
	);

	const renderField = (field) => {
		const stateKey = field.localStateKey || field.groupedKey;
		const isCaptionField = field.control?.kind === 'wpClassicEditor';
		const aiFieldKey = CONTENT_AI_FIELD_BY_GROUPED_KEY[field.groupedKey];
		const formKey = aiFieldKey
			? imageMetadataAiFormKey(aiFieldKey)
			: stateKey;
		const showAiSuggestion =
			Boolean(contentAi) && contentAi.suggestedFields.has(formKey);

		return (
			<ImageMetadataModalFieldRow
				key={field.groupedPath || field.flatKey}
				field={field}
				form={form}
				fieldName={stateKey}
				disabled={disabled}
				gateAllowed
				layout="stacked"
				editorInstanceKey={editorInstanceKey}
				onEscape={isCaptionField ? onEscape : undefined}
				restoreFocusAfterCaptionInit={
					isCaptionField ? restoreFocusAfterCaptionInit : undefined
				}
				aiGenerateLabel={
					aiFieldKey ? CONTENT_AI_FIELD_LABELS[aiFieldKey] : ''
				}
				onAiGenerate={
					aiFieldKey && contentAi
						? () => {
								if (contentAi.configured) {
									contentAi.onGenerateField(aiFieldKey);
									return;
								}
								contentAi.onConfigure();
							}
						: undefined
				}
				aiGenerateBusy={Boolean(contentAi?.busy)}
				aiGenerateDisabled={disabled || Boolean(contentAi?.busy)}
				showAiSuggestionBadge={showAiSuggestion}
			/>
		);
	};

	const isContentSection = sectionName === 'content';

	return (
		<div className="modula-image-metadata-modal__section">
			{sectionMeta ? (
				<header
					className={`modula-image-metadata-modal__section-header${
						isContentSection && contentAi
							? ' modula-image-metadata-modal__section-header--content-ai'
							: ''
					}`}
				>
					{isContentSection && contentAi ? (
						<ContentSectionAiHeader contentAi={contentAi} />
					) : (
						<>
							<h3 className="modula-image-metadata-modal__section-title">
								{sectionMeta.title}
							</h3>
							{sectionMeta.description ? (
								<p className="modula-image-metadata-modal__section-description">
									{sectionMeta.description}
								</p>
							) : null}
						</>
					)}
				</header>
			) : null}

			<div className="modula-image-metadata-modal__section-fields">
				{fields.map(renderField)}
			</div>
		</div>
	);
}
