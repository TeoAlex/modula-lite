/**
 * Edit image metadata in settings-editor live preview (modula-images patch; attachment title/alt/description synced in PHP).
 */
import { useMemo } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useMutation } from '@tanstack/react-query';
import { Button, TabPanel } from '@wordpress/components';
import { resolveProGateLock } from '../logic/proGateLock';
import { getImageMetadataModalSchema } from '../data/formSchema';
import ImageMetadataModalFieldRow from './ImageMetadataModalFieldRow';
import { useTakeoverSaveStatus } from '../context/TakeoverSaveStatusContext';
import { galleryPatchImageByIndex } from '../api/galleryUploadApi';
import {
	applyCoreItemsToPreviewStore,
	mergeModulaRowIntoPreviewItem,
} from '../utils/previewItemsCommit';
import {
	modulaImagesRowIndex,
	stripEditorPageBreaks,
	storeIndexToCoreIndex,
} from 'gallery-shared/utils/editorPreviewPageBreaks';
import { useSelector, useStore } from 'react-redux';
import { useImageMetadataForm } from '../form/useImageMetadataForm';
import { useModulaAiDescriptorSettingsQuery } from '../query/useModulaAiDescriptorSettingsQuery';
import { useModulaAiGenerateAltMutation } from '../query/useModulaAiGenerateAltMutation';
import { useModulaSettingsEditorConfig } from '../hooks/useModulaSettingsEditorConfig';
import { captionToPlainString } from '../utils/captionToPlainString';

const METADATA_VIDEO_KEYS = new Set([
	'video_url',
	'video_thumbnail',
	'autoplay_thumbnail',
	'autoplay_lightbox',
	'loop_video',
]);

/**
 * TinyMCE keeps caption HTML in the editor iframe; `change` may not have fired before Save.
 * Read live content so PATCH matches what the user sees.
 *
 * @param {string} editorInstanceKey `${storeIndex}-${attachmentId}` (see WpClassicCaptionEditor).
 * @return {string|undefined} HTML when an editor/textarea exists; otherwise undefined (caller keeps form state).
 */
function snapshotCaptionFromImageMetadataEditor(editorInstanceKey) {
	if (
		typeof window === 'undefined' ||
		typeof editorInstanceKey !== 'string' ||
		!editorInstanceKey
	) {
		return undefined;
	}
	const editorId = `modula-img-meta-caption-${editorInstanceKey}`;
	const ed =
		window.tinymce && typeof window.tinymce.get === 'function'
			? window.tinymce.get(editorId)
			: null;
	if (ed && !ed.removed && typeof ed.getContent === 'function') {
		return ed.getContent();
	}
	if (typeof document === 'undefined') {
		return undefined;
	}
	const ta = document.getElementById(editorId);
	if (ta && typeof ta.value === 'string') {
		return ta.value;
	}
	return undefined;
}

/**
 * Omit Pro / extension-only rows entirely when unavailable (no upsell in this modal).
 *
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
 * @param {Object}                                      props
 * @param {boolean}                                     props.isOpen
 * @param {() => void}                                  props.onClose
 * @param {number}                                      props.galleryId
 * @param {number|null}                                 props.storeIndex
 * @param {(idx: number) => void}                       props.onNavigate
 * @param {import('@tanstack/react-query').QueryClient} props.queryClient
 * @param {import('@tanstack/react-query').QueryKey}    props.bootstrapQueryKey
 */
export default function ImageMetadataModal({
	isOpen,
	onClose,
	galleryId,
	storeIndex,
	onNavigate,
	queryClient,
	bootstrapQueryKey,
}) {
	const store = useStore();
	const { runPersistTask } = useTakeoverSaveStatus();
	const reduxItems = useSelector((s) => s.items.items);

	const editor = useModulaSettingsEditorConfig();

	const item = useMemo(() => {
		if (!isOpen || storeIndex === null || storeIndex === undefined) {
			return null;
		}
		const row = reduxItems[storeIndex];
		if (!row || row.editorPageBreak) {
			return null;
		}
		return row;
	}, [isOpen, storeIndex, reduxItems]);

	const attachmentId = item?.id ? Number(item.id) : 0;

	const { form, mediaQuery } = useImageMetadataForm(
		isOpen,
		storeIndex,
		item,
		attachmentId
	);

	const aiSettingsQuery = useModulaAiDescriptorSettingsQuery({
		enabled: isOpen,
	});

	const aiGenerateMutation = useModulaAiGenerateAltMutation();

	const videoGate = resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: 'modula-video' },
		editor
	);
	const exifGate = resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: 'modula-exif' },
		editor
	);
	const filtersGate = resolveProGateLock({ kind: 'requiresPro' }, editor);

	const saveMutation = useMutation({
		mutationFn: async () => {
			const captionLive = snapshotCaptionFromImageMetadataEditor(
				`${storeIndex}-${attachmentId}`
			);
			const local = {
				...form.state.values,
				...(captionLive !== undefined
					? { description: captionLive }
					: {}),
			};
			if (!galleryId || storeIndex === null || storeIndex < 0 || !item) {
				throw new Error('missing_context');
			}
			const itemsLive = store.getState().items.items;
			const displayCoreIndex = storeIndexToCoreIndex(
				itemsLive,
				storeIndex
			);
			const restRowIndex = modulaImagesRowIndex(itemsLive, storeIndex);
			if (displayCoreIndex < 0 || restRowIndex < 0) {
				throw new Error('invalid_indices');
			}
			const fields = {
				title: local.title,
				alt: local.alt,
				description: local.description,
				link: local.link,
				target: Number(local.target) || 0,
				halign: local.halign,
				valign: local.valign,
				togglelightbox: Number(local.togglelightbox) || 0,
				hide_title: Number(local.hide_title) || 0,
			};
			if (filtersGate.allowed) {
				fields.filters = local.filters;
			}
			if (videoGate.allowed) {
				fields.video_url = local.video_url;
				fields.video_thumbnail = local.video_thumbnail;
				fields.autoplay_thumbnail = local.autoplay_thumbnail;
				fields.autoplay_lightbox = local.autoplay_lightbox;
				fields.loop_video = local.loop_video;
			}
			if (exifGate.allowed) {
				fields.exif_camera = local.exif_camera;
				fields.exif_lens = local.exif_lens;
				fields.exif_focal_length = local.exif_focal_length;
				fields.exif_shutter_speed = local.exif_shutter_speed;
				fields.exif_aperture = local.exif_aperture;
				fields.exif_iso = local.exif_iso;
				fields.exif_date = local.exif_date;
			}
			await runPersistTask(async () => {
				const res = await galleryPatchImageByIndex(
					galleryId,
					restRowIndex,
					fields
				);
				const row = res?.image;
				if (row) {
					const core = stripEditorPageBreaks(
						store.getState().items.items
					);
					core[displayCoreIndex] = mergeModulaRowIntoPreviewItem(
						core[displayCoreIndex],
						row
					);
					applyCoreItemsToPreviewStore(store, core);
				}
			});
		},
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: bootstrapQueryKey,
			});
			onClose();
		},
		onError: (e) => {
			// eslint-disable-next-line no-console
			console.error(e);
		},
	});

	const contentIndices = useMemo(() => {
		if (!Array.isArray(reduxItems)) {
			return [];
		}
		const out = [];
		for (let i = 0; i < reduxItems.length; i++) {
			if (!reduxItems[i]?.editorPageBreak) {
				out.push(i);
			}
		}
		return out;
	}, [reduxItems]);

	const posInList = contentIndices.indexOf(storeIndex);
	const hasPrev = posInList > 0;
	const hasNext = posInList >= 0 && posInList < contentIndices.length - 1;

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
		// eslint-disable-next-line react-hooks/exhaustive-deps -- gate objects are new each render; track `.allowed` only.
		[
			imageMetadataTabsDef,
			filtersGate.allowed,
			videoGate.allowed,
			exifGate.allowed,
		]
	);

	const metadataTabs = useMemo(
		() =>
			visibleMetadataTabs.map((t) => ({
				name: t.name,
				title: t.title,
			})),
		[visibleMetadataTabs]
	);

	if (!isOpen || storeIndex === null || storeIndex === undefined) {
		return null;
	}

	const aiConfigured = Boolean(aiSettingsQuery.data);

	const mediaBusy = Boolean(mediaQuery.isFetching);

	const onSave = () => {
		if (!galleryId || storeIndex === null || storeIndex < 0 || !item) {
			return;
		}
		saveMutation.mutate();
	};

	const onGenerateAi = async () => {
		if (!attachmentId || !aiConfigured) {
			const url =
				window.modulaHelper?.settings_url ||
				editor.extensionsAdminUrl ||
				'/wp-admin/';
			window.location.href = url;
			return;
		}
		try {
			const result = await aiGenerateMutation.mutateAsync(attachmentId);
			const prev = form.state.values;
			form.reset({
				...prev,
				alt: result.altText || prev.alt,
				description:
					captionToPlainString(result.caption) || prev.description,
				title: result.title || prev.title,
			});
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error(e);
		}
	};

	const previewSrc = item?.thumbnail || item?.src || item?.url || '';

	return (
		<div
			className="modula-image-metadata-modal-shell"
			role="dialog"
			aria-modal="true"
			aria-labelledby="modula-image-metadata-modal-title"
		>
			<div
				className="modula-image-metadata-modal-shell__backdrop"
				onClick={onClose}
				aria-hidden="true"
			/>
			<div className="modula-image-metadata-modal-shell__panel">
				<div className="modula-image-metadata-modal__header">
					<h2
						id="modula-image-metadata-modal-title"
						className="modula-image-metadata-modal__title"
					>
						{__('Edit metadata', 'modula-best-grid-gallery')}
					</h2>
					<div className="modula-image-metadata-modal__header-actions">
						<Button
							variant="secondary"
							disabled={!hasPrev}
							onClick={() =>
								onNavigate(contentIndices[posInList - 1])
							}
						>
							‹ {__('Previous', 'modula-best-grid-gallery')}
						</Button>
						<Button
							variant="secondary"
							disabled={!hasNext}
							onClick={() =>
								onNavigate(contentIndices[posInList + 1])
							}
						>
							{__('Next', 'modula-best-grid-gallery')} ›
						</Button>
						<Button
							variant="tertiary"
							onClick={onClose}
							aria-label={__('Close', 'modula-best-grid-gallery')}
						>
							×
						</Button>
					</div>
				</div>
				<div className="modula-image-metadata-modal__grid">
					<div className="modula-image-metadata-modal__media">
						{previewSrc ? (
							<div className="modula-image-metadata-modal__preview-frame">
								<img
									src={previewSrc}
									alt=""
									className="modula-image-metadata-modal__thumb"
								/>
							</div>
						) : null}
					</div>
					<div className="modula-image-metadata-modal__fields">
						<div className="modula-image-metadata-modal__toolbar">
							<Button
								variant="secondary"
								className="modula-image-metadata-modal__ai"
								onClick={onGenerateAi}
								isBusy={aiGenerateMutation.isPending}
								disabled={mediaBusy}
							>
								{aiConfigured
									? __(
											'Generate with Modula AI',
											'modula-best-grid-gallery'
										)
									: __(
											'Configure Modula AI',
											'modula-best-grid-gallery'
										)}
							</Button>
						</div>
						<TabPanel
							key={`${storeIndex}-${attachmentId}`}
							className="modula-image-metadata-modal__tab-panel"
							activeClass="is-active"
							tabs={metadataTabs}
						>
							{(tab) => {
								const def = visibleMetadataTabs.find(
									(x) => x.name === tab.name
								);
								if (!def || !Array.isArray(def.fields)) {
									return null;
								}
								return (
									<div className="modula-image-metadata-modal__tab-body modula-image-metadata-modal__schema">
										{def.fields.map((field) => {
											const stateKey =
												field.localStateKey ||
												field.groupedKey;
											return (
												<ImageMetadataModalFieldRow
													key={
														field.groupedPath ||
														field.flatKey
													}
													field={field}
													form={form}
													fieldName={stateKey}
													disabled={mediaBusy}
													gateAllowed
													editorInstanceKey={`${storeIndex}-${attachmentId}`}
												/>
											);
										})}
									</div>
								);
							}}
						</TabPanel>
						<div className="modula-image-metadata-modal__footer">
							<Button variant="secondary" onClick={onClose}>
								{__('Cancel', 'modula-best-grid-gallery')}
							</Button>
							<Button
								variant="primary"
								onClick={onSave}
								isBusy={saveMutation.isPending}
								disabled={mediaBusy || !item}
							>
								{__('Save', 'modula-best-grid-gallery')}
							</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
