/**
 * Image body for the unified gallery item edit modal.
 */
import { useMemo, useState, useLayoutEffect } from '@wordpress/element';
import { resolveProGateLock } from '../../logic/proGateLock';
import { getImageMetadataModalSchema } from '../../data/formSchema';
import { IMAGE_METADATA_SECTIONS } from '../../constants/imageMetadataModalSections';
import ImagePreviewPanel from '../image-metadata-modal/ImagePreviewPanel';
import ImageEditSidebarNav from '../image-metadata-modal/ImageEditSidebarNav';
import ImageEditSectionContent from '../image-metadata-modal/ImageEditSectionContent';
import { useModulaAiDescriptorSettingsQuery } from '../../query/useModulaAiDescriptorSettingsQuery';
import { useImageMetadataAiGeneration } from '../../hooks/useImageMetadataAiGeneration';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import {
	isVideoTemplateRow,
	resolveVideoItemDisplayImageUrl,
} from '../../utils/videoTemplateItems';

const METADATA_VIDEO_KEYS = new Set([
	'video_url',
	'video_thumbnail',
	'autoplay_thumbnail',
	'autoplay_lightbox',
	'loop_video',
]);

/** Per-image fields kept in storage but not shown in the metadata modal. */
const IMAGE_METADATA_MODAL_HIDDEN_FIELD_KEYS = new Set([
	'hide_title',
	'togglelightbox',
]);

/**
 * @param {Object}               field
 * @param {{ allowed: boolean }} filtersGate
 * @param {{ allowed: boolean }} videoGate
 * @param {{ allowed: boolean }} exifGate
 */
function shouldShowMetadataModalField(field, filtersGate, videoGate, exifGate) {
	const k = field.groupedKey;
	if (k === 'filters') {
		return filtersGate.allowed;
	}
	if (METADATA_VIDEO_KEYS.has(k)) {
		return videoGate.allowed;
	}
	if (typeof k === 'string' && k.startsWith('exif_')) {
		return exifGate.allowed;
	}
	return true;
}

/**
 * @param {Object}                                                   props
 * @param {Object}                                                   props.item
 * @param {number}                                                   props.storeIndex
 * @param {number}                                                   props.attachmentId
 * @param {import('@tanstack/react-form').ReactFormExtendedApi<any>} props.form
 * @param {boolean}                                                  props.mediaBusy
 * @param {Object|undefined}                                         props.media
 * @param {() => void}                                               props.onClose
 * @param {() => void}                                               props.focusFirstMetadataField
 */
export default function ImageEditContent(props) {
	const { form: gallerySettingsForm } = useGallerySettingsFormBundle();

	return (
		<gallerySettingsForm.Subscribe
			selector={(state) => Boolean(state.values?.exif?.enableExif)}
		>
			{(enableExif) => (
				<ImageEditContentInner {...props} enableExif={enableExif} />
			)}
		</gallerySettingsForm.Subscribe>
	);
}

function ImageEditContentInner({
	item,
	storeIndex,
	attachmentId,
	form,
	mediaBusy,
	media,
	onClose,
	focusFirstMetadataField,
	enableExif,
}) {
	const [activeSection, setActiveSection] = useState('content');
	const editor = useModulaSettingsEditorConfig();

	useLayoutEffect(() => {
		setActiveSection('content');
	}, [storeIndex, attachmentId]);

	const aiSettingsQuery = useModulaAiDescriptorSettingsQuery({
		enabled: true,
	});

	const aiConfigured = Boolean(aiSettingsQuery.data);
	const {
		aiBusy,
		aiStatus,
		aiSuggestedFields,
		generateAllMetadata,
		generateField,
		redirectToAiSettings,
	} = useImageMetadataAiGeneration({
		attachmentId,
		aiConfigured,
		form,
		editorConfig: editor,
	});

	const videoGate = resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: 'modula-video' },
		editor
	);
	const exifExtensionGate = resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: 'modula-exif' },
		editor
	);
	const exifGate = useMemo(
		() => ({
			allowed: exifExtensionGate.allowed && enableExif,
		}),
		[exifExtensionGate.allowed, enableExif]
	);
	const filtersGate = resolveProGateLock({ kind: 'requiresPro' }, editor);

	const imageMetadataTabsDef = useMemo(
		() => getImageMetadataModalSchema().tabs || [],
		[]
	);

	const visibleMetadataTabs = useMemo(
		() =>
			imageMetadataTabsDef
				.map((tab) => ({
					...tab,
					fields: (tab.fields || []).filter((field) =>
						shouldShowMetadataModalField(
							field,
							filtersGate,
							videoGate,
							exifGate
						)
					),
				}))
				.filter((tab) => (tab.fields || []).length > 0),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- gate `.allowed` only.
		[
			imageMetadataTabsDef,
			filtersGate.allowed,
			videoGate.allowed,
			exifGate.allowed,
		]
	);

	const fieldsBySection = useMemo(() => {
		/** @type {Record<string, object[]>} */
		const map = {};
		for (const tab of visibleMetadataTabs) {
			map[tab.name] = (tab.fields || []).filter(
				(field) =>
					!IMAGE_METADATA_MODAL_HIDDEN_FIELD_KEYS.has(
						field.groupedKey
					)
			);
		}
		return map;
	}, [visibleMetadataTabs]);

	const navSections = useMemo(
		() =>
			IMAGE_METADATA_SECTIONS.filter(
				(section) => (fieldsBySection[section.name] || []).length > 0
			),
		[fieldsBySection]
	);

	useLayoutEffect(() => {
		if (!navSections.some((section) => section.name === activeSection)) {
			setActiveSection(navSections[0]?.name ?? 'content');
		}
	}, [navSections, activeSection]);

	const activeSectionFields = fieldsBySection[activeSection] || [];

	const contentAi = {
		configured: aiConfigured,
		busy: aiBusy,
		status: aiStatus,
		suggestedFields: aiSuggestedFields,
		onGenerateAll: generateAllMetadata,
		onGenerateField: generateField,
		onConfigure: redirectToAiSettings,
	};

	return (
		<div className="modula-image-metadata-modal__body">
			<ImageEditPreviewPanel
				item={item}
				form={form}
				media={media}
				videoGate={videoGate}
			/>

			<ImageEditSidebarNav
				activeSection={activeSection}
				onSelect={setActiveSection}
				sections={navSections}
			/>

			<div className="modula-image-metadata-modal__content">
				<ImageEditSectionContent
					key={`${storeIndex}-${attachmentId}-${activeSection}`}
					sectionName={activeSection}
					fields={activeSectionFields}
					form={form}
					disabled={mediaBusy}
					editorInstanceKey={`${storeIndex}-${attachmentId}`}
					onEscape={onClose}
					restoreFocusAfterCaptionInit={focusFirstMetadataField}
					contentAi={activeSection === 'content' ? contentAi : null}
				/>
			</div>
		</div>
	);
}

/**
 * @param {{
 *   item: Object,
 *   form: import('@tanstack/react-form').ReactFormExtendedApi<any>,
 *   media: Object|undefined,
 *   videoGate: { allowed: boolean },
 * }} props
 */
function ImageEditPreviewPanel({ item, form, media, videoGate }) {
	const isVideoItem =
		videoGate.allowed &&
		(isVideoTemplateRow(item) || Boolean(item?.video_url));

	if (!isVideoItem) {
		const previewSrc = item?.thumbnail || item?.src || item?.url || '';
		return (
			<ImagePreviewPanel
				previewSrc={previewSrc}
				item={item}
				media={media}
			/>
		);
	}

	return (
		<form.Subscribe
			selector={(state) => ({
				video_thumbnail: state.values.video_thumbnail,
				video_url: state.values.video_url,
			})}
		>
			{(values) => (
				<ImagePreviewPanel
					previewSrc={resolveVideoItemDisplayImageUrl(item, values)}
					item={item}
					media={media}
				/>
			)}
		</form.Subscribe>
	);
}
